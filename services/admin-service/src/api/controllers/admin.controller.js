const adminService = require('../../business/admin.service');
const { asyncHandler, sendSuccess } = require('@naveen/shared-utils');

const verifyAdmin = asyncHandler(async (req, res) => {
  return sendSuccess(
    res,
    {
      authorized: true,
      user: req.user
    },
    'Admin authorization verified'
  );
});

const getAdminEmail = asyncHandler(async (req, res) => {
  const result = await adminService.getAdminEmail(req.token);
  return sendSuccess(res, result, 'Allowed admin email retrieved');
});

const updateAdminEmail = asyncHandler(async (req, res) => {
  const result = await adminService.updateAdminEmail(req.body, req.token);
  return sendSuccess(res, result, 'Allowed admin email updated');
});

const removeAdminEmail = asyncHandler(async (req, res) => {
  const result = await adminService.removeAdminEmail(req.token);
  return sendSuccess(res, result, 'Allowed admin email removed');
});

const getDashboard = asyncHandler(async (req, res) => {
  const result = await adminService.getDashboardMetrics(req.token);
  return sendSuccess(res, result, 'Dashboard metrics aggregated successfully');
});

// Products
const listProducts = asyncHandler(async (req, res) => {
  const result = await adminService.listProducts(req.query, req.token);
  return sendSuccess(res, result, 'Admin products retrieved');
});

const createProduct = asyncHandler(async (req, res) => {
  const result = await adminService.createProduct(req.body, req.token);
  return sendSuccess(res, result, 'Product created via admin', 201);
});

const updateProduct = asyncHandler(async (req, res) => {
  const result = await adminService.updateProduct(req.params.id, req.body, req.token);
  return sendSuccess(res, result, 'Product updated via admin');
});

const deleteProduct = asyncHandler(async (req, res) => {
  const result = await adminService.deleteProduct(req.params.id, req.token);
  return sendSuccess(res, result, 'Product deleted via admin');
});

const updateStock = asyncHandler(async (req, res) => {
  const result = await adminService.updateStock(req.params.id, req.body, req.token);
  return sendSuccess(res, result, 'Inventory stock updated via admin');
});

// Orders
const listOrders = asyncHandler(async (req, res) => {
  const result = await adminService.listOrders(req.query, req.token);
  return sendSuccess(res, result, 'Admin orders retrieved');
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const rawId = req.params.id || req.body.id || req.body.orderId || req.query.id;
  const cleanId = String(rawId || '').replace(/^#/, '').trim();
  if (!cleanId) {
    return res.status(400).json({ success: false, message: 'Order ID is required' });
  }
  const result = await adminService.updateOrderStatus(cleanId, req.body, req.token);
  return sendSuccess(res, result, 'Order status updated via admin');
});

// Users
const listUsers = asyncHandler(async (req, res) => {
  const result = await adminService.listUsers(req.query, req.token);
  return sendSuccess(res, result, 'Admin user list retrieved');
});

const updateUserRole = asyncHandler(async (req, res) => {
  const result = await adminService.updateUserRole(req.body, req.token);
  return sendSuccess(res, result, 'User role updated via admin');
});

// Payments
const listPayments = asyncHandler(async (req, res) => {
  const result = await adminService.listPayments(req.query, req.token);
  return sendSuccess(res, result, 'Admin payment records retrieved');
});

const refundPayment = asyncHandler(async (req, res) => {
  const result = await adminService.refundPayment(req.body, req.token);
  return sendSuccess(res, result, 'Payment refund processed via admin');
});

module.exports = {
  verifyAdmin,
  getAdminEmail,
  updateAdminEmail,
  removeAdminEmail,
  getDashboard,
  listProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  updateStock,
  listOrders,
  updateOrderStatus,
  listUsers,
  updateUserRole,
  listPayments,
  refundPayment
};
