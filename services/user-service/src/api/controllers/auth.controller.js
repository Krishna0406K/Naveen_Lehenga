const authService = require('../../business/auth.service');
const { asyncHandler, sendSuccess } = require('@naveen/shared-utils');

const sendOtp = asyncHandler(async (req, res) => {
  const { phone } = req.body;
  const result = await authService.sendOtp(phone);
  return sendSuccess(res, result, 'OTP sent successfully');
});

const verifyOtp = asyncHandler(async (req, res) => {
  const { phone, token } = req.body;
  const result = await authService.verifyOtp(phone, token);
  return sendSuccess(res, result, 'Authentication successful');
});

const googleAuth = asyncHandler(async (req, res) => {
  const { accessToken, phone, name } = req.body;
  const result = await authService.authenticateWithGoogle({ accessToken, phone, name });
  return sendSuccess(res, result, 'Google authentication successful');
});

const getCurrentUser = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: req.user }, 'Current user retrieved');
});

module.exports = {
  sendOtp,
  verifyOtp,
  googleAuth,
  getCurrentUser
};
