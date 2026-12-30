const express = require('express');
const paymentController = require('../controllers/payment.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');
const {
  createPaymentSessionSchema,
  verifyPaymentSchema,
  refundPaymentSchema
} = require('@naveen/shared-validation');

const router = express.Router();

// Customer payment endpoints
router.post('/create-session', authenticate, validate(createPaymentSessionSchema), paymentController.createSession);
router.post('/verify', authenticate, validate(verifyPaymentSchema), paymentController.verifyPayment);

// Gateway Webhook endpoint
router.post('/webhook', paymentController.handleWebhook);

// Admin-Only endpoints
router.get('/', authenticate, authorize('admin', 'superadmin'), paymentController.listPayments);
router.post('/refund', authenticate, authorize('admin', 'superadmin'), validate(refundPaymentSchema), paymentController.refundPayment);

module.exports = router;
