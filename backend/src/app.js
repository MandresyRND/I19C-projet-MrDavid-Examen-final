const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const statsRoutes = require('./routes/statsRoutes');
const clientRoutes = require('./routes/clientRoutes');
const supplierRoutes = require('./routes/supplierRoutes');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/produits', productRoutes);
app.use('/api/commandes', orderRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/fournisseurs', supplierRoutes);

// Route inconnue
app.use((req, res) => {
  res.status(404).json({ error: true, message: 'Route introuvable.' });
});

// Gestionnaire d'erreurs global
//
// Objectif : ne jamais afficher un message d'erreur technique brut à l'utilisateur
// (SQL, stack trace, détails internes), tout en conservant des messages métier
// clairs pour les cas prévus. L'erreur complète reste toujours journalisée
// côté serveur pour le diagnostic (rien n'est masqué pour l'équipe technique,
// seulement pour l'utilisateur final).
app.use((err, req, res, next) => {
  console.error('❌ Erreur:', err);

  // Erreur métier explicitement levée par une procédure stockée (SIGNAL SQLSTATE 45000)
  if (err.sqlState === '45000') {
    return res.status(400).json({ error: true, message: err.sqlMessage });
  }
  // Valeur en double sur une contrainte UNIQUE non interceptée plus haut (ex: email, code-barres)
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: true, message: 'Cette valeur existe déjà.' });
  }
  // Référence à une ligne inexistante (ex: categorie_id ou fournisseur_id invalide)
  if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_NO_REFERENCED_ROW') {
    return res.status(400).json({ error: true, message: 'Référence invalide : la catégorie ou le fournisseur sélectionné n\'existe pas.' });
  }
  // Valeur trop longue pour une colonne
  if (err.code === 'ER_DATA_TOO_LONG') {
    return res.status(400).json({ error: true, message: 'Une des valeurs saisies dépasse la longueur autorisée.' });
  }
  // Corps de requête JSON malformé
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: true, message: 'Requête invalide.' });
  }

  // Pour toute erreur inattendue (bug, connexion base de données perdue, etc.),
  // ne jamais renvoyer err.message tel quel au client : uniquement un message
  // générique et sûr. Les erreurs volontairement levées avec un code 4xx par un
  // contrôleur (ex: `const e = new Error('...'); e.status = 400; throw e;`)
  // conservent leur message, car il a été rédigé pour être lisible par l'utilisateur.
  const status = Number.isInteger(err.status) ? err.status : 500;
  const message = status < 500 && err.message ? err.message : 'Une erreur interne est survenue. Veuillez réessayer.';
  res.status(status).json({ error: true, message });
});

module.exports = app;
