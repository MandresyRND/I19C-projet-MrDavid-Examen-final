const ProductModel = require('../models/productModel');
const { requireString, optionalString, isNonNegativeDecimal, isNonNegativeInteger, isValidOptionalForeignKey } = require('../utils/validators');

exports.getProducts = async (req, res, next) => {
  try {
    const { search, categorie_id, prixMin, prixMax, enStock, sort } = req.query;
    const products = await ProductModel.getAll({ search, categorie_id, prixMin, prixMax, enStock, sort });
    res.json(products);
  } catch (error) {
    next(error);
  }
};

exports.getProduct = async (req, res, next) => {
  try {
    const product = await ProductModel.getById(req.params.id);
    if (!product) return res.status(404).json({ error: true, message: 'Produit non trouvé' });
    res.json(product);
  } catch (error) {
    next(error);
  }
};

exports.scanBarcode = async (req, res, next) => {
  try {
    const { barcode } = req.params;
    const product = await ProductModel.getByBarcode(barcode);
    if (!product) {
      return res.status(404).json({ error: true, message: 'Produit non trouvé' });
    }
    res.json(product);
  } catch (error) {
    next(error);
  }
};

function validateProductInput(data) {
  const errors = [];

  const nomError = requireString(data.nom, { label: 'Le nom', maxLength: 150 });
  if (nomError) errors.push(nomError);

  // Le prix doit être un nombre valide >= 0 — un texte ("abc") ou une valeur
  // manquante est explicitement rejeté (auparavant Number("abc") < 0 valait
  // `false` et laissait passer une valeur non numérique par erreur).
  if (!isNonNegativeDecimal(data.prix)) {
    errors.push('Le prix doit être un nombre supérieur ou égal à 0.');
  }

  // Le stock est optionnel à la création (valeur par défaut 0 côté modèle),
  // mais s'il est fourni, il doit être un entier >= 0.
  if (data.stock !== undefined && data.stock !== null && data.stock !== '' && !isNonNegativeInteger(data.stock)) {
    errors.push('Le stock doit être un nombre entier supérieur ou égal à 0.');
  }

  if (data.seuil_alerte !== undefined && data.seuil_alerte !== null && data.seuil_alerte !== '' && !isNonNegativeInteger(data.seuil_alerte)) {
    errors.push('Le seuil d\'alerte doit être un nombre entier supérieur ou égal à 0.');
  }

  const barcodeError = optionalString(data.code_barres, { label: 'Le code-barres', maxLength: 50 });
  if (barcodeError) errors.push(barcodeError);

  const descriptionError = optionalString(data.description, { label: 'La description', maxLength: 2000 });
  if (descriptionError) errors.push(descriptionError);

  if (!isValidOptionalForeignKey(data.categorie_id)) errors.push('La catégorie sélectionnée est invalide.');
  if (!isValidOptionalForeignKey(data.fournisseur_id)) errors.push('Le fournisseur sélectionné est invalide.');

  return errors;
}

exports.createProduct = async (req, res, next) => {
  try {
    const errors = validateProductInput(req.body);
    if (errors.length) return res.status(400).json({ error: true, message: errors.join(' ') });

    const insertId = await ProductModel.create(req.body);
    const product = await ProductModel.getById(insertId);
    res.status(201).json(product);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: true, message: 'Ce code-barres existe déjà.' });
    }
    next(error);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    const errors = validateProductInput(req.body);
    if (errors.length) return res.status(400).json({ error: true, message: errors.join(' ') });

    const existing = await ProductModel.getById(req.params.id);
    if (!existing) return res.status(404).json({ error: true, message: 'Produit non trouvé' });

    await ProductModel.update(req.params.id, req.body);
    const updated = await ProductModel.getById(req.params.id);
    res.json(updated);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: true, message: 'Ce code-barres existe déjà.' });
    }
    next(error);
  }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    const existing = await ProductModel.getById(req.params.id);
    if (!existing) return res.status(404).json({ error: true, message: 'Produit non trouvé' });

    await ProductModel.deactivate(req.params.id);
    res.json({ success: true, message: 'Produit désactivé avec succès.' });
  } catch (error) {
    next(error);
  }
};

exports.adjustStock = async (req, res, next) => {
  try {
    const { delta, motif } = req.body;
    if (!delta || Number.isNaN(Number(delta))) {
      return res.status(400).json({ error: true, message: 'La quantité (delta) est requise.' });
    }

    await ProductModel.adjustStock(req.params.id, Number(delta), motif);
    const updated = await ProductModel.getById(req.params.id);
    res.json(updated);
  } catch (error) {
    if (error.sqlState === '45000') {
      return res.status(400).json({ error: true, message: error.sqlMessage });
    }
    next(error);
  }
};

exports.restockProduct = async (req, res, next) => {
  try {
    const { quantite, motif } = req.body;
    const qte = Number(quantite);
    if (!Number.isFinite(qte) || qte <= 0) {
      return res.status(400).json({ error: true, message: 'La quantité réceptionnée doit être un nombre positif.' });
    }

    await ProductModel.restock(req.params.id, qte, motif);
    const updated = await ProductModel.getById(req.params.id);
    res.json(updated);
  } catch (error) {
    if (error.sqlState === '45000') {
      return res.status(400).json({ error: true, message: error.sqlMessage });
    }
    next(error);
  }
};

exports.getMovements = async (req, res, next) => {
  try {
    const movements = await ProductModel.getMovements(req.params.id);
    res.json(movements);
  } catch (error) {
    next(error);
  }
};

exports.getLowStock = async (req, res, next) => {
  try {
    const products = await ProductModel.getLowStock();
    res.json(products);
  } catch (error) {
    next(error);
  }
};
