const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth, requireRole('admin'));

router.get('/dashboard', async (req, res, next) => {
  try {
    const [[ventesDuJour]] = await pool.query('SELECT * FROM vue_ventes_du_jour');
    const [ruptureStock] = await pool.query('SELECT * FROM vue_produits_rupture_stock');
    const [caParCategorie] = await pool.query('SELECT * FROM vue_ca_par_categorie');
    const [topProduits] = await pool.query('SELECT * FROM vue_top_produits');
    const [ventes7Jours] = await pool.query('SELECT * FROM vue_ventes_7_jours');
    const [[{ nb_produits }]] = await pool.query('SELECT COUNT(*) AS nb_produits FROM produits WHERE actif = 1');
    const [[{ nb_clients }]] = await pool.query("SELECT COUNT(*) AS nb_clients FROM utilisateurs WHERE role = 'client'");

    res.json({
      ventesDuJour,
      ruptureStock,
      caParCategorie,
      topProduits,
      ventes7Jours,
      nb_produits,
      nb_clients,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
