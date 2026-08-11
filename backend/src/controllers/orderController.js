const pool = require('../config/db');
const PDFDocument = require('pdfkit');

const TYPES_VENTE_VALIDES = ['WEB', 'POS'];
const MODES_PAIEMENT_VALIDES = ['ESPECES', 'CARTE', 'MOBILE_MONEY'];

/**
 * Valide la structure des articles envoyés (existence des champs, quantité entière > 0).
 * Ne valide JAMAIS le prix : le serveur ne fait jamais confiance au prix envoyé par le
 * client (voir sp_enregistrer_vente, qui relit produits.prix comme source de vérité).
 */
function validateArticles(articles) {
  for (const article of articles) {
    if (!article || (typeof article.id !== 'number' && typeof article.id !== 'string')) {
      return 'Un article du panier est invalide (produit manquant).';
    }
    const qte = Number(article.quantite);
    if (!Number.isInteger(qte) || qte <= 0) {
      return 'La quantité de chaque article doit être un nombre entier positif.';
    }
  }
  return null;
}

exports.createOrder = async (req, res, next) => {
  const { type_vente, client_nom, mode_paiement, articles, idempotency_key } = req.body;

  if (!Array.isArray(articles) || articles.length === 0) {
    return res.status(400).json({ error: true, message: 'Le panier est vide.' });
  }

  const validationError = validateArticles(articles);
  if (validationError) {
    return res.status(400).json({ error: true, message: validationError });
  }

  if (type_vente !== undefined && !TYPES_VENTE_VALIDES.includes(type_vente)) {
    return res.status(400).json({ error: true, message: 'Type de vente invalide.' });
  }
  if (mode_paiement !== undefined && !MODES_PAIEMENT_VALIDES.includes(mode_paiement)) {
    return res.status(400).json({ error: true, message: 'Mode de paiement invalide.' });
  }

  // Les ventes en caisse (POS) exigent un compte caissier ou admin connecté
  if (type_vente === 'POS' && (!req.user || !['admin', 'caissier'].includes(req.user.role))) {
    return res.status(403).json({ error: true, message: 'Seul un caissier connecté peut encaisser une vente en magasin.' });
  }

  // Clé d'idempotence : fournie par le client (recommandé, notamment pour le POS
  // hors-ligne — voir frontend/src/utils/offlineQueue.js) ou générée ici en dernier
  // recours si absente, pour ne pas casser un appel legacy qui n'en enverrait pas.
  const finalIdempotencyKey =
    idempotency_key && String(idempotency_key).trim()
      ? String(idempotency_key).trim().slice(0, 64)
      : null;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // Une vente avec cette clé a-t-elle déjà été traitée (retry offline, requête
    // rejouée, double-clic réseau) ? Si oui : on ne recrée rien, on renvoie le
    // résultat existant tel quel — UNE VENTE = UNE SEULE OPÉRATION MÉTIER.
    if (finalIdempotencyKey) {
      const [[existing]] = await connection.query(
        'SELECT id FROM commandes WHERE idempotency_key = ?',
        [finalIdempotencyKey]
      );
      if (existing) {
        await connection.commit();
        return res.status(200).json({
          success: true,
          commandeId: existing.id,
          alreadyProcessed: true,
          message: 'Cette vente a déjà été enregistrée.',
        });
      }
    }

    await connection.query('SET @commande_id = NULL');

    let commandeId = null;
    const utilisateurId = req.user ? req.user.id : null;

    for (const article of articles) {
      await connection.query(
        'CALL sp_enregistrer_vente(?, ?, ?, ?, ?, ?, ?, ?, @commande_id)',
        [
          type_vente || 'WEB',
          client_nom || 'Client Passage',
          utilisateurId,
          mode_paiement || 'ESPECES',
          article.id,
          article.quantite,
          article.prix, // NON FIABLE : transmis pour compatibilité, ignoré pour le calcul (voir sp_enregistrer_vente)
          finalIdempotencyKey,
        ]
      );
      // Récupère la valeur OUT de la variable de session après le premier appel
      if (commandeId === null) {
        const [[{ '@commande_id': idFromSession }]] = await connection.query('SELECT @commande_id');
        commandeId = idFromSession;
      }
    }

    await connection.commit();
    res.status(201).json({ success: true, commandeId, message: 'Vente enregistrée avec succès' });
  } catch (err) {
    await connection.rollback();

    // Deux requêtes concurrentes avec la même clé peuvent toutes les deux passer la
    // vérification ci-dessus avant que l'une des deux ne commit (fenêtre de course).
    // La contrainte UNIQUE sur idempotency_key est le véritable garant de la
    // protection : elle rejette la seconde insertion, qu'on convertit ici en
    // réponse idempotente au lieu d'une erreur.
    if (err.code === 'ER_DUP_ENTRY' && finalIdempotencyKey) {
      try {
        const [[existing]] = await pool.query(
          'SELECT id FROM commandes WHERE idempotency_key = ?',
          [finalIdempotencyKey]
        );
        if (existing) {
          return res.status(200).json({
            success: true,
            commandeId: existing.id,
            alreadyProcessed: true,
            message: 'Cette vente a déjà été enregistrée.',
          });
        }
      } catch (lookupErr) {
        return next(lookupErr);
      }
    }

    if (err.sqlState === '45000') {
      return res.status(400).json({ error: true, message: err.sqlMessage });
    }
    next(err);
  } finally {
    connection.release();
  }
};

exports.getMyOrders = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.*,
        (SELECT COUNT(*) FROM lignes_commande WHERE commande_id = c.id) AS nb_articles
       FROM commandes c
       WHERE c.utilisateur_id = ?
       ORDER BY c.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
};

exports.getOrders = async (req, res, next) => {
  try {
    const { type_vente } = req.query;
    let sql = `SELECT c.*, u.nom AS caissier_nom
       FROM commandes c
       LEFT JOIN utilisateurs u ON u.id = c.utilisateur_id`;
    const params = [];
    if (type_vente) {
      sql += ' WHERE c.type_vente = ?';
      params.push(type_vente);
    }
    sql += ' ORDER BY c.created_at DESC LIMIT 200';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
};

exports.getOrderDetail = async (req, res, next) => {
  try {
    const [order] = await pool.query('SELECT * FROM commandes WHERE id = ?', [req.params.id]);
    if (!order[0]) return res.status(404).json({ error: true, message: 'Commande non trouvée' });

    const isOwner = order[0].utilisateur_id === req.user.id;
    if (req.user.role !== 'admin' && !isOwner) {
      return res.status(403).json({ error: true, message: 'Accès non autorisé à cette commande.' });
    }

    const [lines] = await pool.query(
      `SELECT lc.*, p.nom AS produit_nom FROM lignes_commande lc
       JOIN produits p ON p.id = lc.produit_id
       WHERE lc.commande_id = ?`,
      [req.params.id]
    );
    res.json({ ...order[0], lignes: lines });
  } catch (err) {
    next(err);
  }
};

exports.getOrderPdf = async (req, res, next) => {
  try {
    const [order] = await pool.query('SELECT * FROM commandes WHERE id = ?', [req.params.id]);
    if (!order[0]) return res.status(404).json({ error: true, message: 'Commande non trouvée' });

    const isOwner = order[0].utilisateur_id === req.user.id;
    if (req.user.role !== 'admin' && !isOwner) {
      return res.status(403).json({ error: true, message: 'Accès non autorisé à cette commande.' });
    }

    const [lines] = await pool.query(
      `SELECT lc.*, p.nom AS produit_nom FROM lignes_commande lc
       JOIN produits p ON p.id = lc.produit_id
       WHERE lc.commande_id = ?`,
      [req.params.id]
    );
    const cmd = order[0];

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=facture-${cmd.id}.pdf`);

    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    doc.pipe(res);

    doc.fontSize(20).fillColor('#0f172a').text('SmartPOS & E-Commerce', { align: 'left' });
    doc.fontSize(10).fillColor('#64748b').text('Facture officielle', { align: 'left' });
    doc.moveDown(1.5);

    doc.fontSize(14).fillColor('#0f172a').text(`Facture #${cmd.id}`);
    doc.fontSize(10).fillColor('#475569');
    doc.text(`Date : ${new Date(cmd.created_at).toLocaleString('fr-FR')}`);
    doc.text(`Type de vente : ${cmd.type_vente}`);
    doc.text(`Client : ${cmd.client_nom}`);
    doc.text(`Mode de paiement : ${cmd.mode_paiement}`);
    doc.moveDown(1);

    // Tableau des lignes
    const tableTop = doc.y;
    doc.fontSize(10).fillColor('#0f172a');
    doc.text('Article', 50, tableTop, { width: 250, continued: false });
    doc.text('Qté', 300, tableTop, { width: 60 });
    doc.text('Prix unit.', 360, tableTop, { width: 80 });
    doc.text('Sous-total', 450, tableTop, { width: 90 });
    doc.moveTo(50, tableTop + 15).lineTo(540, tableTop + 15).strokeColor('#cbd5e1').stroke();

    let y = tableTop + 22;
    doc.fontSize(9).fillColor('#334155');
    lines.forEach((l) => {
      doc.text(l.produit_nom, 50, y, { width: 250 });
      doc.text(String(l.quantite), 300, y, { width: 60 });
      doc.text(`${Number(l.prix_unitaire).toFixed(2)} €`, 360, y, { width: 80 });
      doc.text(`${Number(l.sous_total).toFixed(2)} €`, 450, y, { width: 90 });
      y += 20;
    });

    doc.moveTo(50, y + 5).lineTo(540, y + 5).strokeColor('#cbd5e1').stroke();
    doc.fontSize(13).fillColor('#0f172a').text(`Total : ${Number(cmd.total_ttc).toFixed(2)} €`, 360, y + 15, { width: 180, align: 'right' });

    doc.fontSize(8).fillColor('#94a3b8').text(
      'Document généré automatiquement par SmartPOS & E-Commerce.',
      50, 760, { width: 500, align: 'center' }
    );

    doc.end();
  } catch (err) {
    next(err);
  }
};
