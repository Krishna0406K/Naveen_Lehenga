const adminConfigService = require('../../business/adminConfig.service');
const { asyncHandler, sendSuccess } = require('@naveen/shared-utils');

const verifyAdmin = asyncHandler(async (req, res) => {
  const config = await adminConfigService.getConfig();
  return sendSuccess(
    res,
    {
      authorized: true,
      user: {
        id: String(req.user.id || req.user._id || ''),
        name: req.user.name || '',
        email: req.user.email || '',
        phone: req.user.phone || '',
        avatar: req.user.avatar || '',
        role: 'superadmin',
        isAdmin: true
      },
      allowedEmail: config.allowedEmail,
      updatedAt: config.updatedAt
    },
    'Admin authorization verified'
  );
});

const getAdminEmail = asyncHandler(async (req, res) => {
  const config = await adminConfigService.getConfig();
  return sendSuccess(
    res,
    {
      allowedEmail: config.allowedEmail,
      updatedBy: config.updatedBy,
      updatedAt: config.updatedAt
    },
    'Allowed admin email retrieved'
  );
});

const updateAdminEmail = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const result = await adminConfigService.setAllowedEmail(email, req.user.email);
  return sendSuccess(res, result, 'Allowed admin email updated');
});

const removeAdminEmail = asyncHandler(async (req, res) => {
  const result = await adminConfigService.removeAllowedEmail(req.user.email);
  return sendSuccess(res, result, 'Allowed admin email removed; admin panel is now locked');
});

module.exports = {
  verifyAdmin,
  getAdminEmail,
  updateAdminEmail,
  removeAdminEmail
};
