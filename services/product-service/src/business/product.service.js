const productRepository = require('../data/repositories/product.repository');
const cacheService = require('./cache.service');
const { createLogger, AppError, ERROR_CODES } = require('@naveen/shared-utils');

const logger = createLogger('product-service:business');

const BLOUSE_ELIGIBLE_CATEGORIES = ['sarees', 'lehenga'];

class ProductService {
  validateBusinessRules(data) {
    if (data.category === 'bride-lehenga') {
      data.category = 'wedding';
      data.subcategory = 'bride-lehenga';
    } else if (data.category === 'groom-sherwani') {
      data.category = 'wedding';
      data.subcategory = 'groom-sherwani';
    } else if (data.category === 'fulkaris') {
      data.category = 'fulkari';
    }

    // 1. Wedding Category & Subcategory rule
    if (data.category === 'wedding') {
      if (!data.subcategory || !['groom-sherwani', 'bride-lehenga'].includes(data.subcategory)) {
        throw new AppError(
          "Wedding category requires subcategory to be either 'groom-sherwani' or 'bride-lehenga'",
          400,
          ERROR_CODES.BAD_REQUEST
        );
      }
    }

    // 2. Bride lehenga rule: must not be in regular lehenga category
    if (data.subcategory === 'bride-lehenga' && data.category !== 'wedding') {
      throw new AppError(
        "Bride lehenga must be placed under the 'wedding' category with subcategory 'bride-lehenga'",
        400,
        ERROR_CODES.BAD_REQUEST
      );
    }

    // 3. Blouse eligibility rule:
    // "Remove the blouse option from kurti, suits, fulkaris, sherwani as they don't have blouse"
    const isBlouseEligible = BLOUSE_ELIGIBLE_CATEGORIES.includes(data.category) ||
      (data.category === 'wedding' && data.subcategory === 'bride-lehenga');

    if (data.blouseDetails && data.blouseDetails.included && !isBlouseEligible) {
      throw new AppError(
        `Blouse options are not permitted for category '${data.category}'. They are only allowed for Sarees, Lehenga, and Bride Lehenga.`,
        400,
        ERROR_CODES.BAD_REQUEST
      );
    }

    // If variants specify blouseOption on ineligible category, clear it
    if (!isBlouseEligible && data.variants && Array.isArray(data.variants)) {
      data.variants.forEach(variant => {
        delete variant.blouseOption;
      });
    }

    if (!data.mrp && data.price) {
      data.mrp = data.price;
    }

    // Calculate discount percent if omitted
    if (data.mrp && data.price && data.discountPercent === undefined) {
      if (data.mrp > data.price) {
        data.discountPercent = Math.round(((data.mrp - data.price) / data.mrp) * 100);
      } else {
        data.discountPercent = 0;
      }
    }
  }

  async getProducts(filters, options) {
    // Check cache
    const cached = await cacheService.getCatalog(filters, options);
    if (cached) {
      return cached;
    }

    const result = await productRepository.findWithFilters(filters, options);

    // Save in cache
    await cacheService.setCatalog(filters, options, result, 300);

    return result;
  }

  async getProductById(id) {
    const product = await productRepository.findById(id);
    if (!product || !product.isActive) {
      throw new AppError('Product not found or inactive', 404, ERROR_CODES.NOT_FOUND);
    }
    return product;
  }

  async getFeaturedProducts(limit = 8) {
    const cached = await cacheService.getFeatured();
    if (cached) return cached;

    const products = await productRepository.findFeatured(limit);
    await cacheService.setFeatured(products, 600);
    return products;
  }

  async getRelatedProducts(productId, limit = 4) {
    const product = await this.getProductById(productId);
    return productRepository.findRelated(productId, product.category, limit);
  }

  async createProduct(productData) {
    this.validateBusinessRules(productData);

    const product = await productRepository.create(productData);
    logger.info({ productId: product.id, category: product.category }, 'New product created successfully');

    await cacheService.invalidateProductCache(product.category);
    return product;
  }

  async updateProduct(id, updateData) {
    const existing = await productRepository.findById(id);
    if (!existing) {
      throw new AppError('Product not found', 404, ERROR_CODES.NOT_FOUND);
    }

    const merged = { ...existing.toObject(), ...updateData };
    this.validateBusinessRules(merged);

    const updated = await productRepository.updateById(id, updateData);
    logger.info({ productId: id }, 'Product updated successfully');

    await cacheService.invalidateProductCache(updated.category);
    return updated;
  }

  async deleteProduct(id) {
    const product = await productRepository.findById(id);
    if (!product) {
      throw new AppError('Product not found', 404, ERROR_CODES.NOT_FOUND);
    }

    const deleted = await productRepository.deleteById(id);
    logger.info({ productId: id }, 'Product soft-deleted (deactivated)');

    await cacheService.invalidateProductCache(product.category);
    return deleted;
  }

  async adjustStock(productId, variantId, qty) {
    const updated = await productRepository.adjustStock(productId, variantId, qty);
    if (!updated) {
      throw new AppError('Product or variant not found', 404, ERROR_CODES.NOT_FOUND);
    }
    await cacheService.invalidateProductCache(updated.category);
    return updated;
  }
}

module.exports = new ProductService();
