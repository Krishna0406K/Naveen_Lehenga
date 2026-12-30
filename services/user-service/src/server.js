const app = require('./app');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { createLogger } = require('@naveen/shared-utils');

const logger = createLogger('user-service:server');

let server;

const startServer = async () => {
  try {
    // Connect to database
    await connectDB();

    server = app.listen(env.PORT, () => {
      logger.info({
        service: 'user-service',
        port: env.PORT,
        nodeEnv: env.NODE_ENV,
        nodeVersion: process.version
      }, `🚀 User Service running on port ${env.PORT}`);
    });
  } catch (error) {
    logger.fatal({ err: error.message }, 'Failed to start User Service');
    process.exit(1);
  }
};

const gracefulShutdown = async (signal) => {
  logger.info({ signal }, 'Received termination signal, initiating graceful shutdown');

  if (server) {
    server.close(async () => {
      logger.info('HTTP server closed');
      await disconnectDB();
      logger.info('Shutdown complete');
      process.exit(0);
    });

    // Force exit after 10 seconds if graceful close hangs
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
