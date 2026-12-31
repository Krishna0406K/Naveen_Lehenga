const jwt = require('jsonwebtoken');
const env = require('../../config/env');
const { AppError, ERROR_CODES } = require('@naveen/shared-utils');

const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication token missing or invalid', 401, ERROR_CODES.UNAUTHORIZED));
  }

  const token = authHeader.split(' ')[1];
  try {
    jwt.verify(token, env.JWT_SECRET);
  } catch (err) {
    return next(new AppError('Invalid or expired authentication token', 401, ERROR_CODES.UNAUTHORIZED));
  }

  // Strictly verify live against user-service that this token belongs to the
  // single currently authorized admin email (fails closed if user-service is unreachable
  // or if no admin email is configured / email was changed or removed).
  try {
    const verifyRes = await fetch(`${env.USER_SERVICE_URL}/api/v1/admin-config/verify`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const data = await verifyRes.json().catch(() => null);

    if (!verifyRes.ok || !data?.success || !data?.data?.authorized) {
      const status = verifyRes.status === 401 ? 401 : 403;
      const code = status === 401 ? ERROR_CODES.UNAUTHORIZED : ERROR_CODES.FORBIDDEN;
      const msg =
        data?.error?.message ||
        'Access denied: only the single authorized admin email can access the admin panel.';
      return next(new AppError(msg, status, code));
    }

    req.user = {
      ...data.data.user,
      allowedEmail: data.data.allowedEmail
    };
    req.token = token;
    return next();
  } catch (err) {
    return next(
      new AppError(
        'Unable to verify admin authorization with user-service',
        503,
        ERROR_CODES.SERVICE_UNAVAILABLE || ERROR_CODES.INTERNAL_ERROR
      )
    );
  }
};

module.exports = { authenticate };
