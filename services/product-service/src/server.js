const app = require('./app');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { createLogger } = require('@naveen/shared-utils');

const logger = createLogger('product-service:server');

let server;

const startServer = async () => {
  try {
    await connectDB();

    server = app.listen(env.PORT, () => {
      logger.info({
        service: 'product-service',
        port: env.PORT,
        nodeEnv: env.NODE_ENV,
        nodeVersion: process.version
      }, `🚀 Product Service running on port ${env.PORT}`);
    });
  } catch (error) {
    logger.fatal({ err: error.message }, 'Failed to start Product Service');
    process.exit(1);
  }
};

const gracefulShutdown = async (signal) => {
  logger.info({ signal }, 'Received termination signal, initiating graceful shutdown');

  if (server) {
    server.close(async () => {
      logger.info('HTTP server closed');
      await disconnectDB();
      logger.info('Product Service shutdown complete');
      process.exit(0);
    });

    setTimeout(() => {
      logger.error('Graceful shutdown timed out, force terminating');
      process.exit(1);
    }, 10000);
  } else {
    process.exit(0);
  }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'Unhandled Promise Rejection');
});

process.on('uncaughtException', (error) => {
  logger.fatal({ err: error }, 'Uncaught Exception');
  process.exit(1);
});

startServer();
