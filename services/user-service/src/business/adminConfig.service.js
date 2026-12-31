const mongoose = require('mongoose');
const AdminConfig = require('../data/models/adminConfig.model');
const User = require('../data/models/user.model');
const env = require('../config/env');
const { createLogger, AppError, ERROR_CODES } = require('@naveen/shared-utils');

const logger = createLogger('user-service:admin-config');
const CONFIG_KEY = 'admin_access';

function normalizeEmail(email) {
  if (typeof email !== 'string') return null;
  const cleaned = email.trim().toLowerCase();
  return cleaned || null;
}

class AdminConfigService {
  constructor() {
    const seed = normalizeEmail(env.ADMIN_ALLOWED_EMAIL);
    this.memoryConfig = {
      allowedEmail: seed,
      lastSeededEnvEmail: seed || '',
      updatedBy: '',
      updatedAt: new Date()
    };
  }

  _syncMemoryFromEnv() {
    const envEmail = normalizeEmail(env.ADMIN_ALLOWED_EMAIL);
    if (
      this.memoryConfig.allowedEmail === null &&
      envEmail &&
      envEmail !== this.memoryConfig.lastSeededEnvEmail
    ) {
      this.memoryConfig.allowedEmail = envEmail;
      this.memoryConfig.lastSeededEnvEmail = envEmail;
      this.memoryConfig.updatedAt = new Date();
    }
    return this.memoryConfig;
  }

  async getConfig() {
    const envEmail = normalizeEmail(env.ADMIN_ALLOWED_EMAIL);

    if (mongoose.connection.readyState !== 1) {
      return this._syncMemoryFromEnv();
    }

    let doc = await AdminConfig.findOne({ key: CONFIG_KEY });

    if (!doc) {
      doc = await AdminConfig.create({
        key: CONFIG_KEY,
        allowedEmail: envEmail,
        lastSeededEnvEmail: envEmail || '',
        updatedBy: envEmail ? 'env-seed' : ''
      });
      if (envEmail) {
        logger.info({ allowedEmail: envEmail }, 'Initialized single allowed admin email from ADMIN_ALLOWED_EMAIL');
      } else {
        logger.warn('No ADMIN_ALLOWED_EMAIL configured; admin panel is locked until set');
      }
      return {
        allowedEmail: doc.allowedEmail || null,
        lastSeededEnvEmail: doc.lastSeededEnvEmail || '',
        updatedBy: doc.updatedBy || '',
        updatedAt: doc.updatedAt
      };
    }

    // Recovery/initial-setup rule:
    // If admin access is currently locked (allowedEmail === null) AND ADMIN_ALLOWED_EMAIL
    // has been set to a NEW email different from lastSeededEnvEmail, seed it into DB.
    // An OLD env email will NEVER re-enable access after the admin removes it.
    if (!doc.allowedEmail && envEmail && envEmail !== doc.lastSeededEnvEmail) {
      doc.allowedEmail = envEmail;
      doc.lastSeededEnvEmail = envEmail;
      doc.updatedBy = 'env-seed';
      await doc.save();
      logger.info({ allowedEmail: envEmail }, 'Seeded new allowed admin email from ADMIN_ALLOWED_EMAIL');
    }

    return {
      allowedEmail: normalizeEmail(doc.allowedEmail),
      lastSeededEnvEmail: doc.lastSeededEnvEmail || '',
      updatedBy: doc.updatedBy || '',
      updatedAt: doc.updatedAt
    };
  }

  async getAllowedEmail() {
    const config = await this.getConfig();
    return config.allowedEmail;
  }

  async isAllowedAdminEmail(email) {
    const normalized = normalizeEmail(email);
    if (!normalized) return false;
    const allowed = await this.getAllowedEmail();
    if (!allowed) return false;
    return normalized === allowed;
  }

  async syncUserRolesForAllowedEmail(allowedEmail) {
    if (mongoose.connection.readyState !== 1) return;

    if (!allowedEmail) {
      await User.updateMany(
        { role: { $in: ['admin', 'superadmin'] } },
        { $set: { role: 'customer' } }
      );
      return;
    }

    await User.updateMany(
      { role: { $in: ['admin', 'superadmin'] }, email: { $ne: allowedEmail } },
      { $set: { role: 'customer' } }
    );

    await User.updateOne(
      { email: allowedEmail },
      { $set: { role: 'superadmin' } }
    );
  }

  async setAllowedEmail(newEmail, actorEmail = '') {
    const normalized = normalizeEmail(newEmail);
    if (!normalized) {
      throw new AppError('A valid email address is required', 400, ERROR_CODES.VALIDATION_ERROR);
    }

    const current = await this.getConfig();
    const previousEmail = current.allowedEmail;
    const actor = normalizeEmail(actorEmail) || '';

    if (mongoose.connection.readyState !== 1) {
      this.memoryConfig = {
        ...this.memoryConfig,
        allowedEmail: normalized,
        updatedBy: actor,
        updatedAt: new Date()
      };
      return {
        allowedEmail: normalized,
        previousEmail,
        updatedAt: this.memoryConfig.updatedAt,
        selfChanged: Boolean(actor && actor !== normalized)
      };
    }

    const doc = await AdminConfig.findOneAndUpdate(
      { key: CONFIG_KEY },
      {
        $set: {
          allowedEmail: normalized,
          updatedBy: actor
        }
      },
      { new: true, upsert: true }
    );

    await this.syncUserRolesForAllowedEmail(normalized);
    logger.info({ previousEmail, newEmail: normalized, actor }, 'Single allowed admin email updated');

    return {
      allowedEmail: doc.allowedEmail,
      previousEmail,
      updatedAt: doc.updatedAt,
      selfChanged: Boolean(actor && actor !== normalized)
    };
  }

  async removeAllowedEmail(actorEmail = '') {
    const current = await this.getConfig();
    const previousEmail = current.allowedEmail;
    const actor = normalizeEmail(actorEmail) || '';

    if (mongoose.connection.readyState !== 1) {
      this.memoryConfig = {
        ...this.memoryConfig,
        allowedEmail: null,
        updatedBy: actor,
        updatedAt: new Date()
      };
      return {
        allowedEmail: null,
        previousEmail,
        updatedAt: this.memoryConfig.updatedAt
      };
    }

    const doc = await AdminConfig.findOneAndUpdate(
      { key: CONFIG_KEY },
      {
        $set: {
          allowedEmail: null,
          updatedBy: actor
        }
      },
      { new: true, upsert: true }
    );

    await this.syncUserRolesForAllowedEmail(null);
    logger.warn({ previousEmail, actor }, 'Allowed admin email removed — admin panel is now locked');

    return {
      allowedEmail: null,
      previousEmail,
      updatedAt: doc.updatedAt
    };
  }
}

module.exports = new AdminConfigService();
