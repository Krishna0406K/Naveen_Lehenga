const { AppError, ERROR_CODES } = require('@naveen/shared-utils');

const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('User authentication required', 401, ERROR_CODES.UNAUTHORIZED));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403, ERROR_CODES.FORBIDDEN));
    }

    next();
  };
};

module.exports = { authorize };
