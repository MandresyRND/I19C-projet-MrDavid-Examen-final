const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { optionalAuth, requireAuth, requireRole } = require('../middleware/auth');

router.post('/', optionalAuth, orderController.createOrder);
router.get('/mine', requireAuth, orderController.getMyOrders);
router.get('/', requireAuth, requireRole('admin'), orderController.getOrders);
router.get('/:id', requireAuth, orderController.getOrderDetail);
router.get('/:id/pdf', requireAuth, orderController.getOrderPdf);

module.exports = router;
