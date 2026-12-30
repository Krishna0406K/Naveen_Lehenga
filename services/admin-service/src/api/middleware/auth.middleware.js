const jwt = require('jsonwebtoken');
const env = require('../../config/env');
const { AppError, ERROR_CODES } = require('@naveen/shared-utils');

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    if (env.NODE_ENV === 'development') {
      req.user = { id: 'admin_dev', role: 'admin', phone: '918005719979' };
      req.token = jwt.sign(req.user, env.JWT_SECRET, { expiresIn: '1d' });
      return next();
    }
    return next(new AppError('Authentication token missing or invalid', 401, ERROR_CODES.UNAUTHORIZED));
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    req.user = decoded;
    req.token = token;
    next();
  } catch (err) {
    if (env.NODE_ENV === 'development') {
      req.user = { id: 'admin_dev', role: 'admin', phone: '918005719979' };
      req.token = jwt.sign(req.user, env.JWT_SECRET, { expiresIn: '1d' });
      return next();
    }
    next(new AppError('Invalid or expired authentication token', 401, ERROR_CODES.UNAUTHORIZED));
  }
};

module.exports = { authenticate };
