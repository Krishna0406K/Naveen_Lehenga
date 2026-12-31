const path = require('path');
require('dotenv').config();
require('dotenv').config({ path: path.resolve(__dirname, '../../../../.env') });

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT, 10) || 5001,
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:3000',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/naveen_users',
  SUPABASE_URL: process.env.SUPABASE_URL || '',
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || '',
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  BYPASS_AUTH: process.env.BYPASS_AUTH === 'true',
  BYPASS_OTP: process.env.BYPASS_OTP || '123456',
  JWT_SECRET: process.env.JWT_SECRET || 'dev_secret_key_naveen_ecommerce_2026',
  ADMIN_ALLOWED_EMAIL: (process.env.ADMIN_ALLOWED_EMAIL || '').trim().toLowerCase()
};

module.exports = env;
