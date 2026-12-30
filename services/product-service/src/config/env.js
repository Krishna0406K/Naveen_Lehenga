const path = require('path');
require('dotenv').config();
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env'), override: true });

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT, 10) || 5002,
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:3000',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/naveen_products',
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '',
  REDIS_URL: process.env.REDIS_URL || '',
  JWT_SECRET: process.env.JWT_SECRET || 'dev_secret_key_naveen_ecommerce_2026',
  HEALTH_CHECK_TOKEN: process.env.HEALTH_CHECK_TOKEN || '',
  DB_HEALTH_TIMEOUT_MS: parseInt(process.env.DB_HEALTH_TIMEOUT_MS, 10) || 5000,
  DB_HEALTH_MAX_RETRIES: Math.min(Math.max(parseInt(process.env.DB_HEALTH_MAX_RETRIES, 10) || 1, 0), 3)
};

module.exports = env;
