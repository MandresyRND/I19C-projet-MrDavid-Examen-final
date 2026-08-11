require('dotenv').config();
const app = require('./src/app');
const pool = require('./src/config/db');
const { ensureDatabase } = require('./src/config/initDb');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // Crée automatiquement la base (schéma + données de démonstration) si elle
    // n'existe pas encore — pour que `npm start` suffise, sans rien importer
    // manuellement dans phpMyAdmin, tant que WAMP/MySQL est démarré.
    await ensureDatabase();

    const connection = await pool.getConnection();
    console.log('✅ Connexion MySQL (WAMP) établie avec succès !');
    connection.release();

    app.listen(PORT, () => {
      console.log(`🚀 Serveur Backend exécuté sur : http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Erreur critique lors du démarrage du serveur :', error.message);
    console.error('   Vérifiez que WAMP est démarré (icône verte) et que MySQL est actif.');
    process.exit(1);
  }
}

startServer();
