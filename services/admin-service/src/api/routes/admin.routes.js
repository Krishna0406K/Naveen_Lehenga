const express = require('express');
const adminController = require('../controllers/admin.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

const router = express.Router();

// Enforce admin privileges across all admin routes
router.use(authenticate);
router.use(authorize('admin', 'superadmin'));

// Dashboard Overview
router.get('/dashboard', adminController.getDashboard);

// Product Catalog & Inventory Management
router.get('/products', adminController.listProducts);
router.post('/products', adminController.createProduct);
router.put('/products/:id', adminController.updateProduct);
router.delete('/products/:id', adminController.deleteProduct);
router.patch('/products/:id/stock', adminController.updateStock);

// Order Fulfillment Management
router.get('/orders', adminController.listOrders);
router.patch('/orders/:id/status', adminController.updateOrderStatus);
router.patch('/orders/:id', adminController.updateOrderStatus);
router.patch('/orders', adminController.updateOrderStatus);

// Customer & Role Management
router.get('/users', adminController.listUsers);
router.patch('/users/role', authorize('superadmin'), adminController.updateUserRole);

// Payment Visibility & Refunds
router.get('/payments', adminController.listPayments);
router.post('/payments/refund', adminController.refundPayment);

module.exports = router;
