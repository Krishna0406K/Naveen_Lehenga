const paymentService = require('../../business/payment.service');
const { asyncHandler, sendSuccess } = require('@naveen/shared-utils');

const createSession = asyncHandler(async (req, res) => {
  const result = await paymentService.createPaymentSession(req.user.id, req.body);
  return sendSuccess(res, result, 'Payment session created successfully', 201);
});

const verifyPayment = asyncHandler(async (req, res) => {
  const result = await paymentService.verifyPayment(req.body);
  return sendSuccess(res, result, 'Payment verified successfully');
});

const handleWebhook = asyncHandler(async (req, res) => {
  const result = await paymentService.handleWebhook(req.body);
  return sendSuccess(res, result, 'Webhook received');
});

const refundPayment = asyncHandler(async (req, res) => {
  const { paymentId, amount, reason } = req.body;
  const result = await paymentService.processRefund(paymentId, amount, reason);
  return sendSuccess(res, { payment: result }, 'Payment refund processed successfully');
});

const listPayments = asyncHandler(async (req, res) => {
  const { page, limit, status, orderId } = req.query;
  const result = await paymentService.listPayments(
    { status, orderId },
    { page: parseInt(page, 10) || 1, limit: parseInt(limit, 10) || 20 }
  );
  return sendSuccess(res, result, 'Payments retrieved successfully');
});

module.exports = {
  createSession,
  verifyPayment,
  handleWebhook,
  refundPayment,
  listPayments
};
