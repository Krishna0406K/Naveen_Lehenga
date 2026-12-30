const path = require('path');
require('dotenv').config();
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env'), override: true });

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT, 10) || 5004,
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:3000',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/naveen_payments',
  ORDER_SERVICE_URL: process.env.ORDER_SERVICE_URL || 'http://localhost:5003',
  JWT_SECRET: process.env.JWT_SECRET || 'dev_secret_key_naveen_ecommerce_2026'
};

module.exports = env;
