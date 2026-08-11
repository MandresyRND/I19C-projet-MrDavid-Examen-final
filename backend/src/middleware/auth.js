const jwt = require('jsonwebtoken');
require('dotenv').config();

/**
 * Vérifie le token JWT présent dans l'en-tête Authorization: Bearer <token>
 * et attache l'utilisateur décodé à req.user.
 */
function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: true, code: 'UNAUTHORIZED', message: 'Authentification requise.' });
  }

  const token = header.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, nom, email, role }
    next();
  } catch (err) {
    return res.status(401).json({ error: true, code: 'SESSION_EXPIRED', message: 'Session invalide ou expirée.' });
  }
}

/**
 * Autorise uniquement les rôles listés. À utiliser après requireAuth.
 * Exemple : requireRole('admin', 'caissier')
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: true, code: 'FORBIDDEN_ROLE', message: "Accès refusé pour votre rôle." });
    }
    next();
  };
}

/**
 * Décode le token s'il est présent, sans jamais rejeter la requête.
 * Utile pour les routes accessibles aux visiteurs anonymes ET aux comptes connectés.
 */
function optionalAuth(req, res, next) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    } catch (err) {
      req.user = null;
    }
  }
  next();
}

module.exports = { requireAuth, requireRole, optionalAuth };
