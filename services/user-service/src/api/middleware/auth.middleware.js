const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const env = require('../../config/env');
const supabase = require('../../config/supabase');
const userRepository = require('../../data/repositories/user.repository');
const adminConfigService = require('../../business/adminConfig.service');
const { AppError, ERROR_CODES } = require('@naveen/shared-utils');

async function reconcileAdminRole(user) {
  const isAllowed = await adminConfigService.isAllowedAdminEmail(user.email);
  if (isAllowed) {
    user.role = 'superadmin';
    user.isAdmin = true;
  } else {
    if (user.role === 'admin' || user.role === 'superadmin') {
      user.role = 'customer';
    }
    user.isAdmin = false;
  }
  return user;
}

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication token missing or invalid', 401, ERROR_CODES.UNAUTHORIZED));
    }

    const token = authHeader.split(' ')[1];

    // Try decoding local JWT first
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET);

      if (mongoose.connection.readyState !== 1 && env.NODE_ENV === 'development') {
        const devUser = {
          id: decoded.id,
          role: 'customer',
          phone: decoded.phone || '',
          email: (decoded.email || '').toLowerCase().trim(),
          name: decoded.name || '',
          isActive: true
        };
        req.user = await reconcileAdminRole(devUser);
        return next();
      }

      const user = await userRepository.findById(decoded.id);
      if (!user || !user.isActive) {
        return next(new AppError('User account not found or disabled', 401, ERROR_CODES.UNAUTHORIZED));
      }

      const userObj = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
      req.user = await reconcileAdminRole(userObj);
      return next();
    } catch (jwtErr) {
      // If local JWT fails and Supabase is configured, verify with Supabase
      if (supabase) {
        const { data: { user: sbUser }, error } = await supabase.auth.getUser(token);
        if (error || !sbUser) {
          return next(new AppError('Invalid or expired authentication token', 401, ERROR_CODES.UNAUTHORIZED));
        }

        const user = await userRepository.findBySupabaseId(sbUser.id);
        if (!user || !user.isActive) {
          return next(new AppError('User profile not found', 401, ERROR_CODES.UNAUTHORIZED));
        }
        const userObj = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
        req.user = await reconcileAdminRole(userObj);
        return next();
      }

      return next(new AppError('Invalid or expired authentication token', 401, ERROR_CODES.UNAUTHORIZED));
    }
  } catch (err) {
    next(err);
  }
};

module.exports = { authenticate };
