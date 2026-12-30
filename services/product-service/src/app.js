const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const { requestLogger, errorHandler, AppError, ERROR_CODES } = require('@naveen/shared-utils');

const productRoutes = require('./api/routes/product.routes');
const cloudinaryRoutes = require('./api/routes/cloudinary.routes');
const healthRoutes = require('./api/routes/health.routes');

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: env.CORS_ORIGIN.split(',').map(s => s.trim()),
  credentials: true
}));

// Body parsing
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Logging middleware
app.use(requestLogger('product-service'));

// Health & Probe routes
app.use('/', healthRoutes);

// API v1 routes
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/media', cloudinaryRoutes);

// 404 handler
app.use('*', (req, res, next) => {
  next(new AppError(`Route ${req.originalUrl} not found on product-service`, 404, ERROR_CODES.NOT_FOUND));
});

// Centralized error handling
app.use(errorHandler);

module.exports = app;
