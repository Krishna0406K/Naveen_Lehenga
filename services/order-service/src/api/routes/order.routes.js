const express = require('express');
const orderController = require('../controllers/order.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');
const {
  createOrderSchema,
  updateOrderStatusSchema,
  orderQuerySchema
} = require('@naveen/shared-validation');

const router = express.Router();

// Customer Endpoints (All require authentication)
router.post('/', authenticate, validate(createOrderSchema), orderController.createOrder);
router.get('/me', authenticate, orderController.getMyOrders);
router.get('/:id', authenticate, orderController.getOrderById);
router.post('/:id/cancel', authenticate, orderController.cancelOrder);

// Admin-Only Endpoints
router.get(
  '/',
  authenticate,
  authorize('admin', 'superadmin'),
  validate(orderQuerySchema, 'query'),
  orderController.listAllOrders
);

router.patch(
  '/:id/status',
  authenticate,
  authorize('admin', 'superadmin'),
  validate(updateOrderStatusSchema),
  orderController.updateOrderStatus
);

router.patch(
  '/:id',
  authenticate,
  authorize('admin', 'superadmin'),
  validate(updateOrderStatusSchema),
  orderController.updateOrderStatus
);

router.patch(
  '/',
  authenticate,
  authorize('admin', 'superadmin'),
  validate(updateOrderStatusSchema),
  orderController.updateOrderStatus
);

router.patch(
  '/:id/payment',
  authenticate,
  authorize('admin', 'superadmin'),
  orderController.updatePaymentStatus
);

module.exports = router;
