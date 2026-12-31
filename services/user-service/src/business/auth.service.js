const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const env = require('../config/env');
const supabase = require('../config/supabase');
const userRepository = require('../data/repositories/user.repository');
const adminConfigService = require('./adminConfig.service');
const { createLogger, AppError, ERROR_CODES } = require('@naveen/shared-utils');

const logger = createLogger('user-service:auth');

class AuthService {
  normalizePhone(phone) {
    const cleaned = phone.replace(/[\s\-]/g, '');
    if (!cleaned.startsWith('+')) {
      return cleaned.startsWith('91') ? `+${cleaned}` : `+91${cleaned}`;
    }
    return cleaned;
  }

  generateAppToken(user) {
    return jwt.sign(
      {
        id: String(user.id),
        phone: user.phone || '',
        email: user.email || '',
        role: user.role || 'customer'
      },
      env.JWT_SECRET,
      { expiresIn: '30d' }
    );
  }

  generateDevToken(user) {
    return this.generateAppToken(user);
  }

  async authenticateWithGoogle({ accessToken, phone: phoneInput, name: nameInput }) {
    if (!supabase) {
      throw new AppError(
        'Supabase authentication is not configured on the server',
        503,
        ERROR_CODES.INTERNAL_ERROR
      );
    }

    // 1. Verify the Supabase access token server-side
    const { data, error } = await supabase.auth.getUser(accessToken);
    if (error || !data?.user) {
      logger.warn({ err: error?.message }, 'Supabase Google access token verification failed');
      throw new AppError('Invalid or expired Google session token', 401, ERROR_CODES.UNAUTHORIZED);
    }

    const sbUser = data.user;
    const email = (sbUser.email || '').toLowerCase().trim();
    const googleName = sbUser.user_metadata?.full_name || sbUser.user_metadata?.name || '';
    const avatar = sbUser.user_metadata?.avatar_url || sbUser.user_metadata?.picture || '';
    const metadataPhone = sbUser.user_metadata?.phone || sbUser.phone || '';
    const normalizedPhone = phoneInput
      ? this.normalizePhone(phoneInput)
      : (metadataPhone ? this.normalizePhone(metadataPhone) : '');
    const displayName = (nameInput && nameInput.trim()) || googleName || '';

    // 2. Sync phone & name into Supabase user metadata (non-blocking if only anon key is set)
    if (env.SUPABASE_SERVICE_ROLE_KEY && !env.SUPABASE_SERVICE_ROLE_KEY.includes('placeholder')) {
      try {
        const metaUpdates = {};
        if (normalizedPhone) metaUpdates.phone = normalizedPhone;
        if (displayName) metaUpdates.full_name = displayName;
        if (Object.keys(metaUpdates).length > 0) {
          await supabase.auth.admin.updateUserById(sbUser.id, {
            user_metadata: {
              ...(sbUser.user_metadata || {}),
              ...metaUpdates
            }
          });
        }
      } catch (metaErr) {
        logger.warn({ err: metaErr.message }, 'Could not sync phone/name to Supabase user metadata');
      }
    }

    // 3. Determine whether this verified Google email is the single authorized admin email
    const isAdmin = await adminConfigService.isAllowedAdminEmail(email);
    const desiredRole = isAdmin ? 'superadmin' : 'customer';

    // 4. Persist or retrieve profile in MongoDB (with dev-mode fallback if MongoDB is offline)
    let user = null;
    let isNewUser = false;

    if (mongoose.connection.readyState === 1) {
      user = await userRepository.findBySupabaseId(sbUser.id);
      if (!user && email) {
        user = await userRepository.findByEmail(email);
      }
      if (!user && normalizedPhone) {
        user = await userRepository.findByPhone(normalizedPhone);
      }

      if (!user) {
        const newUserData = {
          supabaseId: sbUser.id,
          email,
          name: displayName,
          avatar,
          role: desiredRole
        };
        if (normalizedPhone) newUserData.phone = normalizedPhone;
        user = await userRepository.create(newUserData);
        isNewUser = true;
        logger.info({ userId: user.id, supabaseId: sbUser.id, role: desiredRole }, 'New user created via Supabase Google Auth');
      } else {
        const updates = {};
        if (!user.supabaseId) updates.supabaseId = sbUser.id;
        if (email && !user.email) updates.email = email;
        if (avatar && user.avatar !== avatar) updates.avatar = avatar;
        if (displayName && (!user.name || nameInput?.trim())) updates.name = displayName;
        if (isAdmin && user.role !== 'superadmin') {
          updates.role = 'superadmin';
        } else if (!isAdmin && (user.role === 'admin' || user.role === 'superadmin')) {
          updates.role = 'customer';
        }
        if (normalizedPhone && user.phone !== normalizedPhone) {
          const phoneOwner = await userRepository.findByPhone(normalizedPhone);
          if (phoneOwner && String(phoneOwner.id) !== String(user.id)) {
            throw new AppError(
              'This phone number is already linked to another account',
              409,
              ERROR_CODES.CONFLICT || ERROR_CODES.BAD_REQUEST
            );
          }
          updates.phone = normalizedPhone;
        }
        if (Object.keys(updates).length > 0) {
          user = await userRepository.updateById(user.id, updates);
        }
      }
    } else if (env.NODE_ENV === 'development') {
      logger.warn('MongoDB offline in development; returning verified Supabase Google profile');
      user = {
        id: `sb_${sbUser.id}`,
        supabaseId: sbUser.id,
        email,
        name: displayName,
        phone: normalizedPhone,
        avatar,
        role: desiredRole,
        isActive: true
      };
    } else {
      throw new AppError('Database unavailable', 503, ERROR_CODES.INTERNAL_ERROR);
    }

    const token = this.generateAppToken(user);
    const needsPhone = !user.phone;

    return {
      user,
      token,
      isNewUser,
      needsPhone,
      isAdmin
    };
  }

  async sendOtp(phoneInput) {
    const phone = this.normalizePhone(phoneInput);
    logger.info({ phone: phone.replace(/\d(?=\d{4})/g, '*') }, 'Processing send OTP request');

    if (env.BYPASS_AUTH || !supabase) {
      logger.info({ phone: phone.replace(/\d(?=\d{4})/g, '*') }, 'DEV MODE: OTP requested. Bypass code: %s', env.BYPASS_OTP);
      return {
        success: true,
        message: 'OTP sent successfully. (Dev bypass active)',
        devOtp: env.NODE_ENV === 'development' ? env.BYPASS_OTP : undefined
      };
    }

    try {
      const { data, error } = await supabase.auth.signInWithOtp({
        phone
      });

      if (error) {
        logger.error({ err: error.message }, 'Supabase signInWithOtp failed');
        throw new AppError(error.message, 400, ERROR_CODES.BAD_REQUEST);
      }

      return {
        success: true,
        message: 'OTP sent to registered phone number'
      };
    } catch (err) {
      if (err instanceof AppError) throw err;
      logger.error({ err: err.message }, 'Unexpected error during OTP sending');
      throw new AppError('Unable to send OTP at this time', 500, ERROR_CODES.INTERNAL_ERROR);
    }
  }

  async verifyOtp(phoneInput, token) {
    const phone = this.normalizePhone(phoneInput);
    logger.info({ phone: phone.replace(/\d(?=\d{4})/g, '*') }, 'Processing verify OTP request');

    // Development bypass branch
    if (env.BYPASS_AUTH || !supabase) {
      if (token !== env.BYPASS_OTP) {
        throw new AppError('Invalid or expired OTP', 400, ERROR_CODES.BAD_REQUEST);
      }

      let user = await userRepository.findByPhone(phone);
      let isNewUser = false;

      if (!user) {
        user = await userRepository.create({
          phone,
          role: 'customer'
        });
        isNewUser = true;
        logger.info({ userId: user.id }, 'New user profile created via dev bypass');
      }

      const authToken = this.generateDevToken(user);

      return {
        user,
        token: authToken,
        isNewUser
      };
    }

    // Supabase Auth verification branch
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        phone,
        token,
        type: 'sms'
      });

      if (error) {
        logger.warn({ err: error.message }, 'Supabase OTP verification failed');
        throw new AppError(error.message, 401, ERROR_CODES.UNAUTHORIZED);
      }

      const supabaseUser = data.user;
      let user = await userRepository.findByPhone(phone);
      let isNewUser = false;

      if (!user) {
        user = await userRepository.create({
          supabaseId: supabaseUser.id,
          phone,
          role: 'customer'
        });
        isNewUser = true;
        logger.info({ userId: user.id, supabaseId: supabaseUser.id }, 'New user profile created in MongoDB');
      } else if (!user.supabaseId) {
        user = await userRepository.updateById(user.id, { supabaseId: supabaseUser.id });
      }

      const sessionToken = data.session ? data.session.access_token : this.generateDevToken(user);

      return {
        user,
        token: sessionToken,
        isNewUser
      };
    } catch (err) {
      if (err instanceof AppError) throw err;
      logger.error({ err: err.message }, 'Unexpected error in verifyOtp');
      throw new AppError('Authentication failed', 401, ERROR_CODES.UNAUTHORIZED);
    }
  }

  verifyToken(token) {
    try {
      return jwt.verify(token, env.JWT_SECRET);
    } catch (err) {
      throw new AppError('Invalid or expired token', 401, ERROR_CODES.UNAUTHORIZED);
    }
  }
}

module.exports = new AuthService();
