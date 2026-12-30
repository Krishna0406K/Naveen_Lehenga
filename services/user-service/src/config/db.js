const dns = require('dns');
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

const mongoose = require('mongoose');
const env = require('./env');
const { createLogger } = require('@naveen/shared-utils');

const logger = createLogger('user-service:db');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(env.MONGODB_URI, {
      dbName: 'naveen_users',
      serverSelectionTimeoutMS: 8000,
      autoIndex: true
    });

    logger.info({ host: conn.connection.host, name: conn.connection.name }, 'MongoDB connected successfully');

    mongoose.connection.on('error', (err) => {
      logger.error({ err }, 'MongoDB connection error encountered');
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB reconnected');
    });

    return conn;
  } catch (error) {
    logger.error({ err: error.message }, 'MongoDB connection failed');
    // In dev mode with BYPASS_AUTH, allow memory/degraded mode if MongoDB is not running locally
    if (env.NODE_ENV === 'development') {
      logger.warn('Running in development mode without MongoDB. Note: Persistent DB operations may fail.');
    } else {
      throw error;
    }
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.connection.close();
    logger.info('MongoDB connection closed gracefully');
  } catch (error) {
    logger.error({ err: error.message }, 'Error closing MongoDB connection');
  }
};

module.exports = {
  connectDB,
  disconnectDB,
  isConnected: () => mongoose.connection.readyState === 1
};
