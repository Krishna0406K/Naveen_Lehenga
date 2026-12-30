const mongoose = require('mongoose');
const Payment = require('../models/payment.model');

class PaymentRepository {
  constructor() {
    this.memoryPayments = [];
  }

  isDbConnected() {
    return mongoose.connection.readyState === 1;
  }

  async create(data) {
    if (this.isDbConnected()) {
      const payment = new Payment({
        ...data,
        statusHistory: [{ status: data.status || 'created', note: 'Payment initiated' }]
      });
      return payment.save();
    }

    const id = `pay_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const payment = {
      ...data,
      _id: id,
      id,
      status: data.status || 'created',
      statusHistory: [{ status: data.status || 'created', timestamp: new Date(), note: 'Payment initiated' }],
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.memoryPayments.push(payment);
    return payment;
  }

  async findById(id) {
    if (this.isDbConnected()) {
      return Payment.findById(id);
    }
    return this.memoryPayments.find(p => p.id === id || p._id === id) || null;
  }

  async findByOrderId(orderId) {
    if (this.isDbConnected()) {
      return Payment.findOne({ orderId });
    }
    return this.memoryPayments.find(p => p.orderId === orderId) || null;
  }

  async findByGatewayOrderId(gatewayOrderId) {
    if (this.isDbConnected()) {
      return Payment.findOne({ gatewayOrderId });
    }
    return this.memoryPayments.find(p => p.gatewayOrderId === gatewayOrderId) || null;
  }

  async updateStatus(id, newStatus, details = {}) {
    if (this.isDbConnected()) {
      return Payment.findByIdAndUpdate(
        id,
        {
          $set: {
            status: newStatus,
            ...(details.gatewayPaymentId && { gatewayPaymentId: details.gatewayPaymentId }),
            ...(details.gatewayOrderId && { gatewayOrderId: details.gatewayOrderId })
          },
          $push: {
            statusHistory: {
              status: newStatus,
              timestamp: new Date(),
              note: details.note || `Status changed to ${newStatus}`
            }
          }
        },
        { new: true }
      );
    }

    const payment = this.memoryPayments.find(p => p.id === id || p._id === id);
    if (!payment) return null;

    payment.status = newStatus;
    if (details.gatewayPaymentId) payment.gatewayPaymentId = details.gatewayPaymentId;
    if (details.gatewayOrderId) payment.gatewayOrderId = details.gatewayOrderId;

    payment.statusHistory.push({
      status: newStatus,
      timestamp: new Date(),
      note: details.note || `Status changed to ${newStatus}`
    });
    payment.updatedAt = new Date();
    return payment;
  }

  async recordRefund(id, refundData) {
    if (this.isDbConnected()) {
      return Payment.findByIdAndUpdate(
        id,
        {
          $set: {
            status: 'refunded',
            refundDetails: refundData
          },
          $push: {
            statusHistory: {
              status: 'refunded',
              timestamp: new Date(),
              note: `Refund processed: ${refundData.refundId}`
            }
          }
        },
        { new: true }
      );
    }

    const payment = this.memoryPayments.find(p => p.id === id || p._id === id);
    if (!payment) return null;

    payment.status = 'refunded';
    payment.refundDetails = refundData;
    payment.statusHistory.push({
      status: 'refunded',
      timestamp: new Date(),
      note: `Refund processed: ${refundData.refundId}`
    });
    payment.updatedAt = new Date();
    return payment;
  }

  async findAll(filters = {}, options = {}) {
    const { page = 1, limit = 20 } = options;

    if (this.isDbConnected()) {
      const query = {};
      if (filters.status) query.status = filters.status;
      if (filters.orderId) query.orderId = filters.orderId;

      const skip = (page - 1) * limit;
      const [payments, total] = await Promise.all([
        Payment.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
        Payment.countDocuments(query)
      ]);

      return {
        payments,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    }

    let filtered = this.memoryPayments;
    if (filters.status) filtered = filtered.filter(p => p.status === filters.status);
    if (filters.orderId) filtered = filtered.filter(p => p.orderId === filters.orderId);

    const total = filtered.length;
    const startIndex = (page - 1) * limit;
    const paginated = filtered.slice(startIndex, startIndex + limit);

    return {
      payments: paginated,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1
      }
    };
  }
}

module.exports = new PaymentRepository();
