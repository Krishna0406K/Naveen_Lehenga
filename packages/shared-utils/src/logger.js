const pino = require('pino');

function createLogger(serviceName = 'service') {
  const isDev = process.env.NODE_ENV !== 'production';

  return pino({
    name: serviceName,
    level: process.env.LOG_LEVEL || (isDev ? 'debug' : 'info'),
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        'req.headers["set-cookie"]',
        'req.headers["x-api-key"]',
        'password',
        'otp',
        'pin',
        'cardNumber',
        'cvv',
        '*.password',
        '*.otp',
        '*.pin',
        '*.cardNumber'
      ],
      remove: false,
      censor: '[REDACTED]'
    },
    transport: isDev
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname'
          }
        }
      : undefined
  });
}

module.exports = { createLogger };
