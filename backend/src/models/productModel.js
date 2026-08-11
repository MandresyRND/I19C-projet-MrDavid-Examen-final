const db = require('../config/db');

const ProductModel = {
  /**
   * Liste les produits actifs avec filtre/recherche optionnels.
   */
  getAll: async ({ search, categorie_id, prixMin, prixMax, enStock, sort } = {}) => {
    let sql = `SELECT p.*, c.nom AS categorie_nom, f.nom AS fournisseur_nom
               FROM produits p
               LEFT JOIN categories c ON p.categorie_id = c.id
               LEFT JOIN fournisseurs f ON p.fournisseur_id = f.id
               WHERE p.actif = 1`;
    const params = [];

    if (search) {
      sql += ' AND (p.nom LIKE ? OR p.code_barres LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (categorie_id) {
      sql += ' AND p.categorie_id = ?';
      params.push(categorie_id);
    }
    if (prixMin) {
      sql += ' AND p.prix >= ?';
      params.push(Number(prixMin));
    }
    if (prixMax) {
      sql += ' AND p.prix <= ?';
      params.push(Number(prixMax));
    }
    if (enStock === 'true' || enStock === true) {
      sql += ' AND p.stock > 0';
    }

    const sortMap = {
      prix_asc: 'p.prix ASC',
      prix_desc: 'p.prix DESC',
      nom_asc: 'p.nom ASC',
      recent: 'p.id DESC',
    };
    sql += ` ORDER BY ${sortMap[sort] || 'p.id DESC'}`;

    const [rows] = await db.query(sql, params);
    return rows;
  },

  getById: async (id) => {
    const [rows] = await db.query(
      `SELECT p.*, c.nom AS categorie_nom FROM produits p
       LEFT JOIN categories c ON p.categorie_id = c.id
       WHERE p.id = ?`,
      [id]
    );
    return rows[0];
  },

  getByBarcode: async (barcode) => {
    const [rows] = await db.query('SELECT * FROM produits WHERE code_barres = ? AND actif = 1', [barcode]);
    return rows[0];
  },

  create: async (data) => {
    const { nom, description, prix, prix_achat, stock, seuil_alerte, code_barres, categorie_id, fournisseur_id, image_url } = data;
    const [result] = await db.query(
      `INSERT INTO produits
        (nom, description, prix, prix_achat, stock, seuil_alerte, code_barres, categorie_id, fournisseur_id, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [nom, description || null, prix, prix_achat || 0, stock || 0, seuil_alerte || 5, code_barres || null, categorie_id || null, fournisseur_id || null, image_url || null]
    );

    // Trace le stock initial dans l'historique des mouvements
    if (stock && stock > 0) {
      await db.query(
        `INSERT INTO mouvements_stock (produit_id, type_mouvement, quantite, stock_avant, stock_apres, motif)
         VALUES (?, 'ENTREE', ?, 0, ?, 'Stock initial (création produit)')`,
        [result.insertId, stock, stock]
      );
    }
    return result.insertId;
  },

  update: async (id, data) => {
    const { nom, description, prix, prix_achat, seuil_alerte, code_barres, categorie_id, fournisseur_id, image_url } = data;
    await db.query(
      `UPDATE produits SET
         nom = ?, description = ?, prix = ?, prix_achat = ?, seuil_alerte = ?,
         code_barres = ?, categorie_id = ?, fournisseur_id = ?, image_url = ?
       WHERE id = ?`,
      [nom, description || null, prix, prix_achat || 0, seuil_alerte || 5, code_barres || null, categorie_id || null, fournisseur_id || null, image_url || null, id]
    );
  },

  /** Désactivation logique (le trigger SQL empêche de toute façon la suppression physique si le produit a des ventes). */
  deactivate: async (id) => {
    await db.query('UPDATE produits SET actif = 0 WHERE id = ?', [id]);
  },

  /** Ajustement manuel de stock via la procédure stockée sp_ajuster_stock (delta positif ou négatif). */
  adjustStock: async (id, delta, motif) => {
    await db.query('CALL sp_ajuster_stock(?, ?, ?)', [id, delta, motif || 'Ajustement manuel']);
  },

  /** Réception de marchandise fournisseur via sp_reapprovisionner_stock (toujours un ajout). */
  restock: async (id, quantite, motif) => {
    await db.query('CALL sp_reapprovisionner_stock(?, ?, ?)', [id, quantite, motif || 'Réapprovisionnement fournisseur']);
  },

  getMovements: async (id) => {
    const [rows] = await db.query(
      'SELECT * FROM mouvements_stock WHERE produit_id = ? ORDER BY created_at DESC LIMIT 50',
      [id]
    );
    return rows;
  },

  getLowStock: async () => {
    const [rows] = await db.query('SELECT * FROM vue_produits_rupture_stock');
    return rows;
  }
};

module.exports = ProductModel;
