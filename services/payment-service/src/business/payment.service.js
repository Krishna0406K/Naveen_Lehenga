const crypto = require('crypto');
const env = require('../config/env');
const paymentRepository = require('../data/repositories/payment.repository');
const { createLogger, AppError, ERROR_CODES } = require('@naveen/shared-utils');

const logger = createLogger('payment-service:business');

class PaymentService {
  async createPaymentSession(userId, sessionData) {
    const { orderId, amount, currency = 'INR', method = 'cod' } = sessionData;

    if (env.NODE_ENV === 'production' && method === 'online') {
      throw new AppError('Online payments are confirmed by the store after UPI payment', 409, ERROR_CODES.BAD_REQUEST);
    }

    // Check if an existing payment already exists for this order
    const existing = await paymentRepository.findByOrderId(orderId);
    if (existing && existing.status === 'captured') {
      throw new AppError('Payment for this order has already been captured', 400, ERROR_CODES.BAD_REQUEST);
    }

    if (method === 'cod') {
      const payment = await paymentRepository.create({
        orderId,
        userId,
        amount,
        currency,
        method: 'cod',
        status: 'pending'
      });
      return {
        paymentId: payment.id,
        orderId,
        method: 'cod',
        status: 'pending',
        message: 'Cash on Delivery payment registered'
      };
    }

    // Generic online payment session (no external gateway configured)
    const gatewayOrderId = `pay_ord_${crypto.randomBytes(8).toString('hex')}`;
    const payment = await paymentRepository.create({
      orderId,
      userId,
      amount,
      currency,
      method: 'online',
      gatewayOrderId,
      status: 'created'
    });

    logger.info({ orderId, gatewayOrderId }, 'Online payment session created');

    return {
      paymentId: payment.id,
      gatewayOrderId,
      amount,
      currency,
      method: 'online',
      status: 'created',
      orderId
    };
  }

  async verifyPayment(verificationData) {
    if (env.NODE_ENV === 'production') {
      throw new AppError('Online payments are confirmed by the store after UPI payment', 409, ERROR_CODES.BAD_REQUEST);
    }

    const { orderId, gatewayOrderId, gatewayPaymentId } = verificationData;

    // Check existing payment record
    const payment = await paymentRepository.findByOrderId(orderId);
    if (!payment) {
      throw new AppError('No payment record found for this order', 404, ERROR_CODES.NOT_FOUND);
    }

    // Idempotency check: if already captured, return immediately
    if (payment.status === 'captured') {
      logger.info({ orderId }, 'Payment already verified and captured (idempotent request)');
      return { payment, verified: true };
    }

    // Update status to captured
    const updated = await paymentRepository.updateStatus(payment.id, 'captured', {
      gatewayPaymentId: gatewayPaymentId || `pay_${crypto.randomBytes(8).toString('hex')}`,
      gatewayOrderId: gatewayOrderId || payment.gatewayOrderId,
      note: 'Payment confirmed and captured'
    });

    logger.info({ orderId, paymentId: updated.id }, 'Payment marked as captured');

    // Reconcile status with Order Service
    this.notifyOrderService(orderId, 'paid').catch(err => {
      logger.error({ err: err.message, orderId }, 'Order service notification failed');
    });

    return { payment: updated, verified: true };
  }

  async handleWebhook(payload) {
    logger.info({ event: payload?.event }, 'Payment webhook received (no external gateway configured)');
    return { received: true };
  }

  async processRefund(paymentId, amount, reason = 'Customer request') {
    const payment = await paymentRepository.findById(paymentId);
    if (!payment) {
      throw new AppError('Payment record not found', 404, ERROR_CODES.NOT_FOUND);
    }

    if (payment.status !== 'captured') {
      throw new AppError(
        `Cannot refund payment in '${payment.status}' status. Only captured payments can be refunded.`,
        400,
        ERROR_CODES.BAD_REQUEST
      );
    }

    const refundAmount = amount || payment.amount;
    const refundId = `rfnd_${crypto.randomBytes(8).toString('hex')}`;

    const updated = await paymentRepository.recordRefund(payment.id, {
      refundId,
      amount: refundAmount,
      reason,
      createdAt: new Date()
    });

    logger.info({ paymentId, refundId, amount: refundAmount }, 'Refund recorded successfully');

    await this.notifyOrderService(payment.orderId, 'refunded').catch(err => {
      logger.error({ err: err.message }, 'Failed to notify order service of refund');
    });

    return updated;
  }

  async notifyOrderService(orderId, paymentStatus) {
    if (!env.ORDER_SERVICE_URL) return;

    try {
      await fetch(`${env.ORDER_SERVICE_URL}/api/v1/orders/${orderId}/payment`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentStatus })
      });
    } catch (err) {
      logger.warn({ err: err.message, orderId }, 'Could not notify order service of payment change');
    }
  }

  async listPayments(filters, options) {
    return paymentRepository.findAll(filters, options);
  }
}

module.exports = new PaymentService();
