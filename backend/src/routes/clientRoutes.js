const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth, requireRole('admin'));

// Liste des clients avec nombre de commandes et total dépensé
router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT
         u.id, u.nom, u.email, u.actif, u.created_at,
         COUNT(c.id) AS nb_commandes,
         COALESCE(SUM(c.total_ttc), 0) AS total_depense,
         MAX(c.created_at) AS derniere_commande
       FROM utilisateurs u
       LEFT JOIN commandes c ON c.utilisateur_id = u.id AND c.status = 'COMPLETED'
       WHERE u.role = 'client'
       GROUP BY u.id, u.nom, u.email, u.actif, u.created_at
       ORDER BY total_depense DESC`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// Détail des commandes d'un client précis
router.get('/:id/commandes', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT * FROM commandes WHERE utilisateur_id = ? ORDER BY created_at DESC`,
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
