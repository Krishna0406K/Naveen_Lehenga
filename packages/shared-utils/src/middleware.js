const crypto = require('crypto');
const { createLogger } = require('./logger');
const { AppError, ERROR_CODES } = require('./errors');
const { sendError } = require('./response');

const requestLogger = (serviceName = 'service') => {
  const logger = createLogger(serviceName);

  return (req, res, next) => {
    const requestId = req.headers['x-request-id'] || crypto.randomUUID();
    const correlationId = req.headers['x-correlation-id'] || requestId;

    req.id = requestId;
    req.correlationId = correlationId;
    res.setHeader('x-request-id', requestId);
    res.setHeader('x-correlation-id', correlationId);

    const startTime = Date.now();

    res.on('finish', () => {
      const duration = Date.now() - startTime;
      const logData = {
        requestId,
        correlationId,
        method: req.method,
        url: req.originalUrl || req.url,
        status: res.statusCode,
        duration: `${duration}ms`,
        ip: req.ip || req.connection.remoteAddress
      };

      if (res.statusCode >= 500) {
        logger.error(logData, 'Request error');
      } else if (res.statusCode >= 400) {
        logger.warn(logData, 'Request client error');
      } else {
        logger.info(logData, 'Request completed');
      }
    });

    next();
  };
};

const errorHandler = (err, req, res, next) => {
  const isDev = process.env.NODE_ENV !== 'production';
  const statusCode = err.statusCode || 500;
  const code = err.code || (statusCode >= 500 ? ERROR_CODES.INTERNAL_ERROR : ERROR_CODES.BAD_REQUEST);
  const message = err.message || 'An unexpected error occurred';
  const details = err.details || null;

  const errorResponse = {
    message,
    statusCode,
    code,
    details
  };

  if (isDev && err.stack) {
    errorResponse.stack = err.stack;
  }

  return sendError(res, message, statusCode, code, details);
};

module.exports = {
  requestLogger,
  errorHandler
};
