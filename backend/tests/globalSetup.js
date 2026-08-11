const { execSync } = require('child_process');
const path = require('path');

module.exports = async function globalSetup() {
  const sqlDir = path.join(__dirname, '..', 'sql');
  console.log('\n🔄 Rechargement de la base de test (schema.sql + seed.sql)...');
  try {
    execSync(`mysql -u root < "${path.join(sqlDir, 'schema.sql')}"`, { stdio: 'inherit' });
    execSync(`mysql -u root < "${path.join(sqlDir, 'seed.sql')}"`, { stdio: 'inherit' });
    console.log('✅ Base de test prête.\n');
  } catch (err) {
    console.error('❌ Échec du rechargement de la base de test. Vérifiez que MySQL/MariaDB tourne et que la commande `mysql` est accessible en ligne de commande.');
    throw err;
  }
};
