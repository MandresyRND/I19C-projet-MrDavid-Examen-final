const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

/**
 * Découpe un fichier .sql en instructions individuelles, en respectant les
 * commandes `DELIMITER` (nécessaires pour les procédures stockées, qui
 * contiennent elles-mêmes des points-virgules). C'est exactement ce que fait
 * le client `mysql` en ligne de commande — on le réimplémente ici en pur
 * Node/JS pour ne dépendre d'aucun outil externe (le binaire `mysql` n'est
 * pas forcément sur le PATH d'une installation WAMP Windows).
 */
function splitSqlStatements(sql) {
  const statements = [];
  let delimiter = ';';
  let buffer = '';

  for (const rawLine of sql.split(/\r?\n/)) {
    const line = rawLine.trim();

    // Ignore les lignes de commentaire pur et les lignes vides
    if (line === '' || line.startsWith('--')) continue;

    const delimiterMatch = line.match(/^DELIMITER\s+(\S+)$/i);

    if (delimiterMatch) {
      delimiter = delimiterMatch[1];
      continue;
    }

    buffer += rawLine + '\n';

    const trimmed = buffer.trimEnd();

    if (trimmed.endsWith(delimiter)) {
      const statement = trimmed
        .slice(0, -delimiter.length)
        .trim();

      if (statement) {
        statements.push(statement);
      }

      buffer = '';
    }
  }

  const remaining = buffer.trim();

  if (remaining) {
    statements.push(remaining);
  }

  return statements;
}

/**
 * Initialise automatiquement la base de données au démarrage du serveur
 * si elle n'est pas encore initialisée.
 *
 * Aucun import manuel n'est nécessaire dans phpMyAdmin :
 * `npm start` suffit, à condition que WAMP soit lancé et que MySQL soit actif.
 *
 * Comportement :
 *
 * - Base déjà initialisée (table `produits` présente) :
 *   → ne touche à rien ;
 *   → ne réimporte jamais les données de démonstration par-dessus
 *     les données déjà modifiées.
 *
 * - Base absente ou non initialisée :
 *   → exécute `schema.sql` ;
 *   → puis `seed.sql`.
 */
async function ensureDatabase() {
  const host = process.env.DB_HOST || 'localhost';
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASS || '';
  const dbName = process.env.DB_NAME || 'ecommerce_pos_db';

  // Connexion sans base sélectionnée : fonctionne même si `ecommerce_pos_db`
  // n'existe pas encore, contrairement à une connexion qui la spécifierait.
  const conn = await mysql.createConnection({
    host,
    user,
    password,
    multipleStatements: false
  });

  try {
    const [rows] = await conn.query(
      `SELECT COUNT(*) AS nb
       FROM information_schema.tables
       WHERE table_schema = ?
         AND table_name = 'produits'`,
      [dbName]
    );

    const alreadyInitialized = rows[0].nb > 0;

    if (alreadyInitialized) {
      console.log(
        `ℹ️  Base "${dbName}" déjà initialisée ` +
        `(table "produits" présente) — ` +
        `démarrage sans réimport, les données existantes sont conservées.`
      );

      return;
    }

    console.log(
      `⏳ Base "${dbName}" absente ou non initialisée — ` +
      `création automatique en cours...`
    );

    const sqlDir = path.join(__dirname, '..', '..', 'sql');

    const schemaSql = fs.readFileSync(
      path.join(sqlDir, 'schema.sql'),
      'utf8'
    );

    const seedSql = fs.readFileSync(
      path.join(sqlDir, 'seed.sql'),
      'utf8'
    );

    // schema.sql contient CREATE DATABASE IF NOT EXISTS + CREATE TABLE + USE,
    // donc la même connexion (sans base sélectionnée au départ) suffit
    // pour tout créer.
    for (const statement of splitSqlStatements(schemaSql)) {
      await conn.query(statement);
    }

    console.log(
      '   ✔ Schéma créé (tables, contraintes, procédures stockées).'
    );

    for (const statement of splitSqlStatements(seedSql)) {
      await conn.query(statement);
    }

    console.log(
      '   ✔ Comptes de démonstration et données d\'exemple insérés.'
    );

    console.log(
      `✅ Base "${dbName}" prête — aucun import manuel dans phpMyAdmin nécessaire.`
    );
  } finally {
    await conn.end();
  }
}

module.exports = {
  ensureDatabase,
  splitSqlStatements
};