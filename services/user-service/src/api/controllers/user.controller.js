const userService = require('../../business/user.service');
const { asyncHandler, sendSuccess } = require('@naveen/shared-utils');

const getProfile = asyncHandler(async (req, res) => {
  const profile = await userService.getProfile(req.user.id);
  return sendSuccess(res, { profile }, 'Profile retrieved successfully');
});

const updateProfile = asyncHandler(async (req, res) => {
  const updatedUser = await userService.updateProfile(req.user.id, req.body);
  return sendSuccess(res, { user: updatedUser }, 'Profile updated successfully');
});

const addAddress = asyncHandler(async (req, res) => {
  const addresses = await userService.addAddress(req.user.id, req.body);
  return sendSuccess(res, { addresses }, 'Address added successfully', 201);
});

const updateAddress = asyncHandler(async (req, res) => {
  const { addressId } = req.params;
  const addresses = await userService.updateAddress(req.user.id, addressId, req.body);
  return sendSuccess(res, { addresses }, 'Address updated successfully');
});

const removeAddress = asyncHandler(async (req, res) => {
  const { addressId } = req.params;
  const addresses = await userService.removeAddress(req.user.id, addressId);
  return sendSuccess(res, { addresses }, 'Address removed successfully');
});

// Admin Controllers
const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, role } = req.query;
  const result = await userService.listUsers({ page: parseInt(page) || 1, limit: parseInt(limit) || 20, role });
  return sendSuccess(res, result, 'Users list retrieved successfully');
});

const getAdminCustomers = asyncHandler(async (req, res) => {
  const users = await userService.listAdminCustomers();
  const { id, name, email, phone, avatar, role, isAdmin } = req.user;
  return sendSuccess(res, {
    authorized: true,
    user: { id, name, email, phone, avatar, role, isAdmin },
    users
  }, 'Admin customers retrieved successfully');
});

const updateUserRole = asyncHandler(async (req, res) => {
  const { userId, role } = req.body;
  const updatedUser = await userService.updateUserRole(userId, role);
  return sendSuccess(res, { user: updatedUser }, `User role updated to ${role}`);
});

module.exports = {
  getProfile,
  updateProfile,
  addAddress,
  updateAddress,
  removeAddress,
  listUsers,
  getAdminCustomers,
  updateUserRole
};
