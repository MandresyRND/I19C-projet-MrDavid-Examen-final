const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { requireString, optionalString, isValidEmail } = require('../utils/validators');

router.use(requireAuth, requireRole('admin'));

function validateSupplierInput({ nom, telephone, email, adresse }) {
  const nomError = requireString(nom, { label: 'Le nom du fournisseur', maxLength: 150 });
  if (nomError) return nomError;
  const telError = optionalString(telephone, { label: 'Le téléphone', maxLength: 30 });
  if (telError) return telError;
  const adresseError = optionalString(adresse, { label: 'L\'adresse', maxLength: 255 });
  if (adresseError) return adresseError;
  if (email && !isValidEmail(email)) return 'Adresse email du fournisseur invalide.';
  return null;
}

router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT f.*, COUNT(p.id) AS nb_produits
       FROM fournisseurs f
       LEFT JOIN produits p ON p.fournisseur_id = f.id AND p.actif = 1
       GROUP BY f.id ORDER BY f.nom ASC`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { nom, telephone, email, adresse } = req.body;
    const validationError = validateSupplierInput(req.body);
    if (validationError) return res.status(400).json({ error: true, message: validationError });

    const [result] = await pool.query(
      'INSERT INTO fournisseurs (nom, telephone, email, adresse) VALUES (?, ?, ?, ?)',
      [nom, telephone || null, email || null, adresse || null]
    );
    res.status(201).json({ id: result.insertId, nom, telephone, email, adresse, nb_produits: 0 });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { nom, telephone, email, adresse } = req.body;
    const validationError = validateSupplierInput(req.body);
    if (validationError) return res.status(400).json({ error: true, message: validationError });

    await pool.query(
      'UPDATE fournisseurs SET nom = ?, telephone = ?, email = ?, adresse = ? WHERE id = ?',
      [nom, telephone || null, email || null, adresse || null, req.params.id]
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const [[{ nb }]] = await pool.query(
      'SELECT COUNT(*) AS nb FROM produits WHERE fournisseur_id = ? AND actif = 1',
      [req.params.id]
    );
    if (nb > 0) {
      return res.status(409).json({
        error: true,
        message: `Impossible de supprimer : ${nb} produit(s) sont liés à ce fournisseur.`,
      });
    }
    await pool.query('DELETE FROM fournisseurs WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
