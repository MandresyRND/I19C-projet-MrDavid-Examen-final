const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { requireAuth, requireRole } = require('../middleware/auth');

// Lecture : accessible à tous (boutique publique + caisse)
router.get('/', productController.getProducts);
router.get('/low-stock', requireAuth, requireRole('admin'), productController.getLowStock);
router.get('/scan/:barcode', productController.scanBarcode);
router.get('/:id', productController.getProduct);
router.get('/:id/movements', requireAuth, requireRole('admin'), productController.getMovements);

// Écriture : réservée à l'admin
router.post('/', requireAuth, requireRole('admin'), productController.createProduct);
router.put('/:id', requireAuth, requireRole('admin'), productController.updateProduct);
router.delete('/:id', requireAuth, requireRole('admin'), productController.deleteProduct);
router.post('/:id/stock', requireAuth, requireRole('admin'), productController.adjustStock);
router.post('/:id/restock', requireAuth, requireRole('admin'), productController.restockProduct);

module.exports = router;
