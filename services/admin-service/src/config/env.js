const path = require('path');
require('dotenv').config();
require('dotenv').config({ path: path.resolve(__dirname, '../../../../.env') });

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT, 10) || 5005,
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:3000',
  USER_SERVICE_URL: process.env.USER_SERVICE_URL || 'http://localhost:5001',
  PRODUCT_SERVICE_URL: process.env.PRODUCT_SERVICE_URL || 'http://localhost:5002',
  ORDER_SERVICE_URL: process.env.ORDER_SERVICE_URL || 'http://localhost:5003',
  PAYMENT_SERVICE_URL: process.env.PAYMENT_SERVICE_URL || 'http://localhost:5004',
  JWT_SECRET: process.env.JWT_SECRET || 'dev_secret_key_naveen_ecommerce_2026'
};

module.exports = env;
