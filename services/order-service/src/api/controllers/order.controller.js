const orderService = require('../../business/order.service');
const { asyncHandler, sendSuccess } = require('@naveen/shared-utils');

const createOrder = asyncHandler(async (req, res) => {
  const order = await orderService.createOrder(req.user.id, req.user, req.body);
  return sendSuccess(res, { order }, 'Order placed successfully', 201);
});

const getMyOrders = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const result = await orderService.getUserOrders(req.user.id, {
    page: parseInt(page, 10) || 1,
    limit: parseInt(limit, 10) || 10
  });
  return sendSuccess(res, result, 'Order history retrieved');
});

const getOrderById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const order = await orderService.getOrderById(id, req.user);
  return sendSuccess(res, { order }, 'Order details retrieved');
});

const cancelOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const order = await orderService.cancelOrder(id, req.user);
  return sendSuccess(res, { order }, 'Order cancelled successfully');
});

// Admin Controllers
const listAllOrders = asyncHandler(async (req, res) => {
  const { page, limit, status } = req.query;
  const result = await orderService.listAllOrders(
    { status },
    { page: parseInt(page, 10) || 1, limit: parseInt(limit, 10) || 20 }
  );
  return sendSuccess(res, result, 'All orders retrieved for admin');
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const rawId = req.params.id || req.body.id || req.body.orderId;
  const cleanId = String(rawId || '').replace(/^#/, '').trim();
  const { status, trackingNumber, trackingUrl } = req.body;
  const order = await orderService.updateOrderStatus(cleanId, status, { trackingNumber, trackingUrl });
  return sendSuccess(res, { order }, `Order status updated to ${status}`);
});

const updatePaymentStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { paymentStatus } = req.body;
  const order = await orderService.updatePaymentStatus(id, paymentStatus);
  return sendSuccess(res, { order }, `Order payment status updated to ${paymentStatus}`);
});

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  listAllOrders,
  updateOrderStatus,
  updatePaymentStatus
};
