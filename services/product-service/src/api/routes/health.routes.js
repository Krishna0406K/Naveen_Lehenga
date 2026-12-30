const express = require('express');
const { isConnected } = require('../../config/db');
const env = require('../../config/env');

const router = express.Router();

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

module.exports = router;
