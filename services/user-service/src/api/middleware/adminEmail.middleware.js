const adminConfigService = require('../../business/adminConfig.service');
const { AppError, ERROR_CODES } = require('@naveen/shared-utils');

const requireAllowedAdminEmail = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, ERROR_CODES.UNAUTHORIZED));
    }

    const allowedEmail = await adminConfigService.getAllowedEmail();
    if (!allowedEmail) {
      return next(
        new AppError(
          'Admin panel is locked: no authorized admin email is configured.',
          403,
          ERROR_CODES.FORBIDDEN
        )
      );
    }

    const userEmail = (req.user.email || '').trim().toLowerCase();
    if (!userEmail || userEmail !== allowedEmail) {
      return next(
        new AppError(
          'Access denied: only the single authorized admin email can access the admin panel.',
          403,
          ERROR_CODES.FORBIDDEN
        )
      );
    }

    req.user.role = 'superadmin';
    req.user.isAdmin = true;
    req.allowedAdminEmail = allowedEmail;
    return next();
  } catch (err) {
    return next(err);
  }
};

module.exports = { requireAllowedAdminEmail };
