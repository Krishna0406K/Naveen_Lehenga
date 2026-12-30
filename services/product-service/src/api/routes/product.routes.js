const express = require('express');
const productController = require('../controllers/product.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');
const {
  createProductSchema,
  updateProductSchema,
  productQuerySchema
} = require('@naveen/shared-validation');

const router = express.Router();

// Public routes
router.get('/', validate(productQuerySchema, 'query'), productController.getProducts);
router.get('/featured', productController.getFeaturedProducts);
router.get('/:id', productController.getProductById);
router.get('/:id/related', productController.getRelatedProducts);

// Admin-only mutation routes
router.post(
  '/',
  authenticate,
  authorize('admin', 'superadmin'),
  validate(createProductSchema),
  productController.createProduct
);

router.put(
  '/:id',
  authenticate,
  authorize('admin', 'superadmin'),
  validate(updateProductSchema),
  productController.updateProduct
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin', 'superadmin'),
  productController.deleteProduct
);

router.patch(
  '/:id/stock',
  authenticate,
  authorize('admin', 'superadmin'),
  productController.adjustStock
);

module.exports = router;
