const crypto = require('crypto');
const env = require('../config/env');
const orderRepository = require('../data/repositories/order.repository');
const { createLogger, AppError, ERROR_CODES } = require('@naveen/shared-utils');

const logger = createLogger('order-service:business');

class OrderService {
  generateOrderNumber() {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(1000 + Math.random() * 9000);
    return `ORD-${timestamp}-${random}`;
  }

  async createOrder(userId, userDetails, orderData) {
    const { items, shippingAddress, paymentMethod, customerNotes } = orderData;

    if (!items || items.length === 0) {
      throw new AppError('Order must contain at least one item', 400, ERROR_CODES.BAD_REQUEST);
    }

    // Server-side calculation of pricing (never trust client total)
    let subtotal = 0;
    const itemsSnapshot = items.map((item, index) => {
      const itemPrice = parseFloat(item.price);
      const qty = parseInt(item.quantity, 10);
      const itemSubtotal = itemPrice * qty;
      subtotal += itemSubtotal;

      return {
        id: `item_${Date.now()}_${index}`,
        product_id: item.productId,
        title: item.title,
        variant_id: item.variantId || null,
        size: item.size || null,
        blouse_option: item.blouseOption || null,
        price: itemPrice,
        quantity: qty,
        image_url: item.image,
        subtotal: itemSubtotal
      };
    });

    // Match the checkout quote for UPI orders before the customer scans the QR.
    const freeShipping = paymentMethod === 'online' ? subtotal > 9999 : subtotal >= 999;
    const shippingFee = freeShipping ? 0 : 99;
    const discountAmount = 0;
    const totalAmount = subtotal + shippingFee - discountAmount;

    const orderId = `ord_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const orderNumber = this.generateOrderNumber();

    const orderRecord = {
      id: orderId,
      order_number: orderNumber,
      user_id: userId,
      customer_name: shippingAddress.name || userDetails.name || 'Valued Customer',
      customer_phone: shippingAddress.phone || userDetails.phone,
      customer_email: userDetails.email || null,
      shipping_address: shippingAddress,
      payment_method: paymentMethod || 'cod',
      payment_status: paymentMethod === 'cod' ? 'pending' : 'awaiting_payment',
      status: 'pending',
      subtotal,
      shipping_fee: shippingFee,
      discount_amount: discountAmount,
      total_amount: totalAmount,
      customer_notes: customerNotes || null
    };

    const createdOrder = await orderRepository.createOrderWithItems(orderRecord, itemsSnapshot);
    logger.info({ orderId, orderNumber, totalAmount, userId }, 'Order created successfully');

    // Asynchronously notify product service to decrement stock
    this.adjustProductStock(itemsSnapshot, -1).catch(err => {
      logger.error({ err: err.message, orderId }, 'Failed to adjust product stock');
    });

    return createdOrder;
  }

  async adjustProductStock(items, multiplier) {
    if (!env.PRODUCT_SERVICE_URL) return;

    for (const item of items) {
      try {
        await fetch(`${env.PRODUCT_SERVICE_URL}/api/v1/products/${item.product_id}/stock`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            variantId: item.variant_id,
            quantityChange: item.quantity * multiplier
          })
        });
      } catch (err) {
        logger.warn({ err: err.message, productId: item.product_id }, 'Could not notify product-service of stock adjustment');
      }
    }
  }

  async getOrderById(orderId, requestingUser) {
    const order = await orderRepository.findById(orderId);
    if (!order) {
      throw new AppError('Order not found', 404, ERROR_CODES.NOT_FOUND);
    }

    // Role check: Customer can only view their own orders
    if (requestingUser.role === 'customer' && order.user_id !== requestingUser.id) {
      throw new AppError('Access denied to this order', 403, ERROR_CODES.FORBIDDEN);
    }

    return order;
  }

  async getUserOrders(userId, options) {
    return orderRepository.findByUserId(userId, options);
  }

  async cancelOrder(orderId, requestingUser) {
    const order = await this.getOrderById(orderId, requestingUser);

    // Business rule: orders can only be cancelled in 'pending' or 'confirmed' status
    if (!['pending', 'confirmed'].includes(order.status)) {
      throw new AppError(
        `Order cannot be cancelled in '${order.status}' status. Only pending or confirmed orders can be cancelled.`,
        400,
        ERROR_CODES.BAD_REQUEST
      );
    }

    const updated = await orderRepository.updateStatus(orderId, 'cancelled');
    logger.info({ orderId, userId: requestingUser.id }, 'Order cancelled by customer');

    // Restore reserved stock
    if (order.items) {
      this.adjustProductStock(order.items, 1).catch(err => {
        logger.error({ err: err.message, orderId }, 'Failed to restore stock on cancellation');
      });
    }

    return updated;
  }

  // Admin Operations
  async listAllOrders(filters, options) {
    return orderRepository.findAll(filters, options);
  }

  async updateOrderStatus(orderId, status, trackingData = {}) {
    const existing = await orderRepository.findById(orderId);
    if (!existing) {
      throw new AppError('Order not found', 404, ERROR_CODES.NOT_FOUND);
    }

    const updated = await orderRepository.updateStatus(orderId, status, trackingData);
    logger.info({ orderId, status }, 'Order fulfillment status updated by admin');
    return updated;
  }

  async updatePaymentStatus(orderId, paymentStatus) {
    const existing = await orderRepository.findById(orderId);
    if (!existing) {
      throw new AppError('Order not found', 404, ERROR_CODES.NOT_FOUND);
    }

    const updated = await orderRepository.updatePaymentStatus(orderId, paymentStatus);
    logger.info({ orderId, paymentStatus }, 'Order payment status updated');
    return updated;
  }
}

module.exports = new OrderService();
