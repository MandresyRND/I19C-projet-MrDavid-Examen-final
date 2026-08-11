/**
 * Validateurs manuels partagés — conforme au style déjà utilisé dans le projet
 * (pas de Joi/Zod/express-validator : le projet n'en avait pas besoin jusqu'ici,
 * inutile d'ajouter une dépendance pour ce périmètre).
 *
 * Chaque fonction renvoie une chaîne d'erreur (message humain, prêt à afficher)
 * ou `null` si la valeur est valide.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(email) {
  return typeof email === 'string' && email.length <= 150 && EMAIL_REGEX.test(email);
}

/**
 * Chaîne obligatoire, non vide après trim, avec une longueur maximale.
 * `label` sert uniquement à construire un message d'erreur clair.
 */
function requireString(value, { label, maxLength = 255 }) {
  if (typeof value !== 'string' || !value.trim()) {
    return `${label} est requis.`;
  }
  if (value.trim().length > maxLength) {
    return `${label} ne peut pas dépasser ${maxLength} caractères.`;
  }
  return null;
}

/** Chaîne facultative, mais si fournie : longueur maximale respectée. */
function optionalString(value, { label, maxLength = 255 }) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') return `${label} doit être du texte.`;
  if (value.length > maxLength) return `${label} ne peut pas dépasser ${maxLength} caractères.`;
  return null;
}

/** Nombre décimal >= 0 (ex. prix). Rejette explicitement les valeurs non numériques. */
function isNonNegativeDecimal(value) {
  if (value === undefined || value === null || value === '') return false;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0;
}

/** Entier >= 0 (ex. stock). */
function isNonNegativeInteger(value) {
  if (value === undefined || value === null || value === '') return false;
  const n = Number(value);
  return Number.isInteger(n) && n >= 0;
}

/** Entier positif (ex. clé étrangère categorie_id / fournisseur_id) si fourni. */
function isValidOptionalForeignKey(value) {
  if (value === undefined || value === null || value === '') return true;
  const n = Number(value);
  return Number.isInteger(n) && n > 0;
}

module.exports = {
  isValidEmail,
  requireString,
  optionalString,
  isNonNegativeDecimal,
  isNonNegativeInteger,
  isValidOptionalForeignKey,
};
