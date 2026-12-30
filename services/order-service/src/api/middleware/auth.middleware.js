const jwt = require('jsonwebtoken');
const env = require('../../config/env');
const { AppError, ERROR_CODES } = require('@naveen/shared-utils');

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    // Allow guest order creation
    if (req.method === 'POST' && !req.path.includes('cancel')) {
      const guestPhone = req.body?.shippingAddress?.phone || '919876543210';
      const guestName = req.body?.shippingAddress?.name || 'Customer';
      req.user = { id: `usr_guest_${Date.now()}`, role: 'customer', phone: guestPhone, name: guestName, isGuest: true };
      return next();
    }
    if (env.NODE_ENV === 'development') {
      req.user = { id: 'admin_dev', role: 'admin', phone: '918005719979' };
      return next();
    }
    return next(new AppError('Authentication token missing or invalid', 401, ERROR_CODES.UNAUTHORIZED));
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    if (req.method === 'POST' && !req.path.includes('cancel')) {
      const guestPhone = req.body?.shippingAddress?.phone || '919876543210';
      const guestName = req.body?.shippingAddress?.name || 'Customer';
      req.user = { id: `usr_guest_${Date.now()}`, role: 'customer', phone: guestPhone, name: guestName, isGuest: true };
      return next();
    }
    if (env.NODE_ENV === 'development') {
      req.user = { id: 'admin_dev', role: 'admin', phone: '918005719979' };
      return next();
    }
    next(new AppError('Invalid or expired authentication token', 401, ERROR_CODES.UNAUTHORIZED));
  }
};

module.exports = { authenticate };
