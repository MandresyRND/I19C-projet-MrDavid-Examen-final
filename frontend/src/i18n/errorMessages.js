// Le backend renvoie toujours ses messages d'erreur en français (c'est la langue de la base
// de données / des procédures stockées SQL). Cette table traduit les phrases connues à la volée
// côté client, pour que l'interface reste cohérente même quand l'utilisateur est en anglais.
const ERROR_MAP = {
  'Authentification requise.': 'Authentication required.',
  'Session invalide ou expirée.': 'Invalid or expired session.',
  'Accès refusé pour votre rôle.': 'Access denied for your role.',
  'Identifiants incorrects.': 'Incorrect credentials.',
  'Email et mot de passe requis.': 'Email and password are required.',
  'Nom, email et mot de passe sont requis.': 'Name, email and password are required.',
  'Le mot de passe doit contenir au moins 6 caractères.': 'Password must be at least 6 characters long.',
  'Un compte existe déjà avec cet email.': 'An account already exists with this email.',
  'Produit non trouvé': 'Product not found',
  'Produit introuvable.': 'Product not found.',
  'Le nom est requis.': 'Name is required.',
  'Le prix doit être positif.': 'Price must be positive.',
  'Le stock ne peut pas être négatif.': 'Stock cannot be negative.',
  'Ce code-barres existe déjà.': 'This barcode already exists.',
  'La quantité (delta) est requise.': 'Quantity (delta) is required.',
  'La quantité réceptionnée doit être positive.': 'Received quantity must be positive.',
  'Stock insuffisant pour ce produit.': 'Insufficient stock for this product.',
  'Stock insuffisant pour cet ajustement.': 'Insufficient stock for this adjustment.',
  'Impossible de supprimer un produit ayant déjà été vendu. Désactivez-le à la place.':
    'Cannot delete a product that has already been sold. Deactivate it instead.',
  'Le nom de la catégorie est requis.': 'Category name is required.',
  'Le nom du fournisseur est requis.': 'Supplier name is required.',
  'Le panier est vide.': 'Your cart is empty.',
  'Seul un caissier connecté peut encaisser une vente en magasin.': 'Only a signed-in cashier can process an in-store sale.',
  'Commande non trouvée': 'Order not found',
  'Accès non autorisé à cette commande.': 'Unauthorized access to this order.',
  'Route introuvable.': 'Route not found.',
  'Produit désactivé avec succès.': 'Product successfully deactivated.',
  'Vente enregistrée avec succès': 'Sale successfully recorded',
  'Cette vente a déjà été enregistrée.': 'This sale has already been recorded.',
  'Un article du panier est invalide (produit manquant).': 'An item in the cart is invalid (missing product).',
  'La quantité de chaque article doit être un nombre entier positif.': 'The quantity of each item must be a positive whole number.',
  'Ce produit n\'est plus disponible.': 'This product is no longer available.',
  'Quantité invalide.': 'Invalid quantity.',
  'Erreur interne du serveur.': 'Internal server error.',
  'Adresse email invalide.': 'Invalid email address.',
  'Adresse email du fournisseur invalide.': 'Invalid supplier email address.',
  'Le prix doit être un nombre supérieur ou égal à 0.': 'Price must be a number greater than or equal to 0.',
  'Le stock doit être un nombre entier supérieur ou égal à 0.': 'Stock must be a whole number greater than or equal to 0.',
  "Le seuil d'alerte doit être un nombre entier supérieur ou égal à 0.": 'The alert threshold must be a whole number greater than or equal to 0.',
  'La catégorie sélectionnée est invalide.': 'The selected category is invalid.',
  'Le fournisseur sélectionné est invalide.': 'The selected supplier is invalid.',
  'Type de vente invalide.': 'Invalid sale type.',
  'Mode de paiement invalide.': 'Invalid payment method.',
  "Référence invalide : la catégorie ou le fournisseur sélectionné n'existe pas.":
    'Invalid reference: the selected category or supplier does not exist.',
  'Cette valeur existe déjà.': 'This value already exists.',
  'Une des valeurs saisies dépasse la longueur autorisée.': 'One of the entered values exceeds the allowed length.',
  'Requête invalide.': 'Invalid request.',
  'Une erreur interne est survenue. Veuillez réessayer.': 'An internal error occurred. Please try again.',
  'La quantité réceptionnée doit être un nombre positif.': 'Received quantity must be a positive number.',
};

// Motifs dynamiques (contiennent un nombre variable) — traités séparément via regex
const DYNAMIC_PATTERNS = [
  {
    fr: /^Impossible de supprimer : (\d+) produit\(s\) utilisent encore cette catégorie\.$/,
    en: (n) => `Cannot delete: ${n} product(s) still use this category.`,
  },
  {
    fr: /^Impossible de supprimer : (\d+) produit\(s\) sont liés à ce fournisseur\.$/,
    en: (n) => `Cannot delete: ${n} product(s) are linked to this supplier.`,
  },
  // Messages de validation génériques produits par utils/validators.js (requireString /
  // optionalString), où seul le label du champ varie (ex: "Le nom", "L'adresse"...).
  {
    fr: /^(.+?) est requis\.$/,
    en: (label) => `${label} is required.`,
  },
  {
    fr: /^(.+?) ne peut pas dépasser (\d+) caractères\.$/,
    en: (label, max) => `${label} cannot exceed ${max} characters.`,
  },
  {
    fr: /^(.+?) doit être du texte\.$/,
    en: (label) => `${label} must be text.`,
  },
];

/**
 * Traduit un message d'erreur renvoyé par l'API si l'utilisateur est en anglais.
 * @param {string} message - le message brut renvoyé par le backend (toujours en FR)
 * @param {'fr'|'en'} lang - la langue active de l'interface
 */
export function translateApiError(message, lang) {
  if (!message || lang === 'fr') return message;

  // Priorité aux traductions statiques exactes (plus naturelles), puis motifs dynamiques.
  if (ERROR_MAP[message]) return ERROR_MAP[message];

  for (const { fr, en } of DYNAMIC_PATTERNS) {
    const match = message.match(fr);
    if (match) return en(...match.slice(1));
  }

  // Message combiné (plusieurs erreurs de validation jointes par un espace) :
  // on remplace chaque phrase connue trouvée à l'intérieur.
  let translated = message;
  for (const [frText, enText] of Object.entries(ERROR_MAP)) {
    if (translated.includes(frText)) {
      translated = translated.split(frText).join(enText);
    }
  }
  return translated;
}
