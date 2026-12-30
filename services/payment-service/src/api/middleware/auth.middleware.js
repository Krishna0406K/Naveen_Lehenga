const jwt = require('jsonwebtoken');
const env = require('../../config/env');
const { AppError, ERROR_CODES } = require('@naveen/shared-utils');

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication token missing or invalid', 401, ERROR_CODES.UNAUTHORIZED));
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    next(new AppError('Invalid or expired authentication token', 401, ERROR_CODES.UNAUTHORIZED));
  }
};

module.exports = { authenticate };
