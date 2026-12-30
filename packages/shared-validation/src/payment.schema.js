const { z } = require('zod');

const PAYMENT_METHODS = ['online', 'cod'];
const PAYMENT_STATUSES = ['created', 'pending', 'authorized', 'captured', 'failed', 'refunded'];

const createPaymentSessionSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required'),
  amount: z.number().positive('Payment amount must be positive'),
  currency: z.literal('INR').default('INR'),
  method: z.enum(PAYMENT_METHODS).default('cod'),
  customer: z.object({
    name: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().email().optional()
  }).optional()
});

const verifyPaymentSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required'),
  gatewayOrderId: z.string().min(1, 'Payment order ID is required'),
  gatewayPaymentId: z.string().min(1, 'Payment ID is required'),
  signature: z.string().optional()
});

const refundPaymentSchema = z.object({
  paymentId: z.string().min(1, 'Payment ID is required'),
  amount: z.number().positive('Refund amount must be positive').optional(),
  reason: z.string().max(255).optional()
});

module.exports = {
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  createPaymentSessionSchema,
  verifyPaymentSchema,
  refundPaymentSchema
};
