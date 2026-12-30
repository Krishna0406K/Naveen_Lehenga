const express = require('express');

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'admin-service',
    timestamp: new Date().toISOString()
  });
});

router.get('/ready', (req, res) => {
  res.status(200).json({
    status: 'ready',
    service: 'admin-service',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
