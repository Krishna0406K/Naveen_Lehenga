const productService = require('../../business/product.service');
const { asyncHandler, sendSuccess } = require('@naveen/shared-utils');

const getProducts = asyncHandler(async (req, res) => {
  const {
    category,
    subcategory,
    search,
    minPrice,
    maxPrice,
    fabric,
    isFeatured,
    page,
    limit,
    sortBy,
    sortOrder
  } = req.query;

  const filters = {
    category,
    subcategory,
    search,
    minPrice: minPrice !== undefined ? parseFloat(minPrice) : undefined,
    maxPrice: maxPrice !== undefined ? parseFloat(maxPrice) : undefined,
    fabric,
    isFeatured: isFeatured !== undefined ? isFeatured === 'true' : undefined
  };

  const options = {
    page: parseInt(page) || 1,
    limit: parseInt(limit) || 12,
    sortBy: sortBy || 'createdAt',
    sortOrder: sortOrder || 'desc'
  };

  const result = await productService.getProducts(filters, options);
  return sendSuccess(res, result, 'Products retrieved successfully');
});

const getProductById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const product = await productService.getProductById(id);
  return sendSuccess(res, { product }, 'Product details retrieved successfully');
});

const getFeaturedProducts = asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit) || 8;
  const products = await productService.getFeaturedProducts(limit);
  return sendSuccess(res, { products }, 'Featured products retrieved successfully');
});

const getRelatedProducts = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const limit = parseInt(req.query.limit) || 4;
  const products = await productService.getRelatedProducts(id, limit);
  return sendSuccess(res, { products }, 'Related products retrieved successfully');
});

// Admin Controllers
const createProduct = asyncHandler(async (req, res) => {
  const product = await productService.createProduct(req.body);
  return sendSuccess(res, { product }, 'Product created successfully', 201);
});

const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const product = await productService.updateProduct(id, req.body);
  return sendSuccess(res, { product }, 'Product updated successfully');
});

const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const product = await productService.deleteProduct(id);
  return sendSuccess(res, { product }, 'Product deleted successfully');
});

const adjustStock = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { variantId, quantityChange } = req.body;
  const product = await productService.adjustStock(id, variantId, parseInt(quantityChange, 10));
  return sendSuccess(res, { product }, 'Product inventory updated successfully');
});

module.exports = {
  getProducts,
  getProductById,
  getFeaturedProducts,
  getRelatedProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  adjustStock
};
