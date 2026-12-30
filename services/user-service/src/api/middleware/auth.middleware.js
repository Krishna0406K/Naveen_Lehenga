const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const env = require('../../config/env');
const supabase = require('../../config/supabase');
const userRepository = require('../../data/repositories/user.repository');
const { AppError, ERROR_CODES } = require('@naveen/shared-utils');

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
      if (decoded.role === 'admin' || decoded.role === 'superadmin') {
        req.user = { id: decoded.id, role: decoded.role, isActive: true, phone: decoded.phone || '918005719979' };
        return next();
      }
      if (mongoose.connection.readyState !== 1 && env.NODE_ENV === 'development') {
        req.user = {
          id: decoded.id,
          role: decoded.role || 'customer',
          phone: decoded.phone || '',
          email: decoded.email || '',
          isActive: true
        };
        return next();
      }
      const user = await userRepository.findById(decoded.id);
      if (!user || !user.isActive) {
        return next(new AppError('User account not found or disabled', 401, ERROR_CODES.UNAUTHORIZED));
      }
      req.user = user;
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
        req.user = user;
        return next();
      }

      return next(new AppError('Invalid or expired authentication token', 401, ERROR_CODES.UNAUTHORIZED));
    }
  } catch (err) {
    next(err);
  }
};

module.exports = { authenticate };
