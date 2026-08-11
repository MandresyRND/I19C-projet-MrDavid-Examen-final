const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { requireString, optionalString } = require('../utils/validators');

router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM categories ORDER BY nom ASC');
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const { nom, icon } = req.body;
    const nomError = requireString(nom, { label: 'Le nom de la catégorie', maxLength: 100 });
    if (nomError) return res.status(400).json({ error: true, message: nomError });
    const iconError = optionalString(icon, { label: 'L\'icône', maxLength: 50 });
    if (iconError) return res.status(400).json({ error: true, message: iconError });

    const [result] = await pool.query('INSERT INTO categories (nom, icon) VALUES (?, ?)', [nom, icon || 'Tag']);
    res.status(201).json({ id: result.insertId, nom, icon: icon || 'Tag' });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const { nom, icon } = req.body;
    const nomError = requireString(nom, { label: 'Le nom de la catégorie', maxLength: 100 });
    if (nomError) return res.status(400).json({ error: true, message: nomError });
    const iconError = optionalString(icon, { label: 'L\'icône', maxLength: 50 });
    if (iconError) return res.status(400).json({ error: true, message: iconError });

    await pool.query('UPDATE categories SET nom = ?, icon = ? WHERE id = ?', [nom, icon || 'Tag', req.params.id]);
    res.json({ id: Number(req.params.id), nom, icon: icon || 'Tag' });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const [[{ nb }]] = await pool.query(
      'SELECT COUNT(*) AS nb FROM produits WHERE categorie_id = ? AND actif = 1',
      [req.params.id]
    );
    if (nb > 0) {
      return res.status(409).json({
        error: true,
        message: `Impossible de supprimer : ${nb} produit(s) utilisent encore cette catégorie.`,
      });
    }
    await pool.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
