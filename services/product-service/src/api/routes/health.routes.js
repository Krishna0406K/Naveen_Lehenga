const crypto = require('crypto');
const express = require('express');
const { createLogger } = require('@naveen/shared-utils');
const { isConnected } = require('../../config/db');
const env = require('../../config/env');
const Product = require('../../data/models/product.model');

const router = express.Router();
const logger = createLogger('product-service:health-db');

const RETRY_DELAY_MS = 300;
let inFlightDbCheck = null;

function extractHealthToken(req) {
  const headerToken = req.headers['x-health-token'];
  if (typeof headerToken === 'string' && headerToken.trim()) {
    return headerToken.trim();
  }

  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  return '';
}

function isTokenValid(providedToken, expectedToken) {
  if (!providedToken || !expectedToken) return false;
  const providedBuf = Buffer.from(providedToken, 'utf8');
  const expectedBuf = Buffer.from(expectedToken, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function runWithTimeout(promise, timeoutMs) {
  let timer = null;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error('Database health check timed out');
      err.code = 'DB_HEALTH_TIMEOUT';
      reject(err);
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

async function performMinimalDbRead() {
  const timeoutMs = env.DB_HEALTH_TIMEOUT_MS;
  const maxRetries = env.DB_HEALTH_MAX_RETRIES;
  const startedAt = Date.now();

  if (!isConnected()) {
    const durationMs = Date.now() - startedAt;
    logger.warn({ durationMs, attempts: 0, reason: 'db_disconnected' }, 'MongoDB health check failed: connection not ready');
    return {
      ok: false,
      statusCode: 503,
      payload: {
        status: 'unhealthy',
        service: 'product-service',
        database: 'unavailable',
        reason: 'Database connection is not active',
        durationMs,
        attempts: 0,
        timestamp: new Date().toISOString()
      }
    };
  }

  let lastReason = 'Database read failed';
  let attempts = 0;

  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    attempts = attempt;
    try {
      // Minimal read-only probe reusing the existing Mongoose connection pool.
      // Fetches at most one document with only its _id field (no writes, no hydration).
      const doc = await runWithTimeout(
        Product.findOne({}, { _id: 1 }).lean().maxTimeMS(timeoutMs).exec(),
        timeoutMs
      );

      const durationMs = Date.now() - startedAt;
      const documentFound = Boolean(doc);

      logger.info(
        { durationMs, attempts, documentFound },
        'MongoDB health check succeeded'
      );

      return {
        ok: true,
        statusCode: 200,
        payload: {
          status: 'healthy',
          service: 'product-service',
          database: 'connected',
          documentFound,
          durationMs,
          attempts,
          timestamp: new Date().toISOString()
        }
      };
    } catch (err) {
      const isTimeout = err?.code === 'DB_HEALTH_TIMEOUT' || err?.name === 'MongooseServerSelectionError' || err?.code === 50;
      lastReason = isTimeout ? 'Database query timed out' : 'Database read failed';

      logger.warn(
        { attempt, maxAttempts: maxRetries + 1, reason: lastReason },
        'MongoDB health check attempt failed'
      );

      if (attempt <= maxRetries && isConnected()) {
        await sleep(RETRY_DELAY_MS);
      } else {
        break;
      }
    }
  }

  const durationMs = Date.now() - startedAt;
  logger.error(
    { durationMs, attempts, reason: lastReason },
    'MongoDB health check exhausted retries'
  );

  return {
    ok: false,
    statusCode: 503,
    payload: {
      status: 'unhealthy',
      service: 'product-service',
      database: 'unavailable',
      reason: lastReason,
      durationMs,
      attempts,
      timestamp: new Date().toISOString()
    }
  };
}

router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'product-service',
    timestamp: new Date().toISOString()
  });
});

router.get('/ready', (req, res) => {
  const dbStatus = isConnected();
  if (dbStatus || env.NODE_ENV === 'development') {
    return res.status(200).json({
      status: 'ready',
      service: 'product-service',
      dbConnected: dbStatus,
      timestamp: new Date().toISOString()
    });
  }

  return res.status(503).json({
    status: 'unready',
    service: 'product-service',
    dbConnected: false,
    timestamp: new Date().toISOString()
  });
});

router.get('/health/db', async (req, res) => {
  const expectedToken = env.HEALTH_CHECK_TOKEN;

  // Fail closed when the secret token is not configured
  if (!expectedToken) {
    logger.error('HEALTH_CHECK_TOKEN is not configured; refusing /health/db request');
    return res.status(503).json({
      status: 'unhealthy',
      service: 'product-service',
      reason: 'Health check is not configured',
      timestamp: new Date().toISOString()
    });
  }

  const providedToken = extractHealthToken(req);
  if (!isTokenValid(providedToken, expectedToken)) {
    logger.warn('Rejected unauthorized /health/db request');
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid or missing health check token'
      }
    });
  }

  // Deduplicate concurrent health checks hitting this instance simultaneously
  if (!inFlightDbCheck) {
    inFlightDbCheck = performMinimalDbRead().finally(() => {
      inFlightDbCheck = null;
    });
  }

  const result = await inFlightDbCheck;
  return res.status(result.statusCode).json(result.payload);
});

module.exports = router;
