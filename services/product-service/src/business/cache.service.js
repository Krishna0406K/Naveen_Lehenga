const cacheClient = require('../config/redis');
const { createLogger } = require('@naveen/shared-utils');

const logger = createLogger('product-service:cache-mgr');

class CacheService {
  buildCatalogKey(filters, options) {
    const parts = [
      'catalog',
      filters.category || 'all',
      filters.subcategory || 'all',
      options.page || 1,
      options.limit || 12,
      options.sortBy || 'createdAt',
      options.sortOrder || 'desc',
      filters.search || 'none',
      filters.minPrice || 0,
      filters.maxPrice || 'max'
    ];
    return parts.join(':');
  }

  async getCatalog(filters, options) {
    try {
      const key = this.buildCatalogKey(filters, options);
      return await cacheClient.get(key);
    } catch (err) {
      logger.warn({ err: err.message }, 'Cache read failure, proceeding to DB query');
      return null;
    }
  }

  async setCatalog(filters, options, data, ttlSeconds = 300) {
    try {
      const key = this.buildCatalogKey(filters, options);
      await cacheClient.set(key, data, ttlSeconds);
    } catch (err) {
      logger.warn({ err: err.message }, 'Cache write failure');
    }
  }

  async getFeatured() {
    try {
      return await cacheClient.get('catalog:featured');
    } catch (err) {
      return null;
    }
  }

  async setFeatured(data, ttlSeconds = 600) {
    try {
      await cacheClient.set('catalog:featured', data, ttlSeconds);
    } catch (err) {
      logger.warn({ err: err.message }, 'Cache write failure for featured');
    }
  }

  async invalidateProductCache(category) {
    try {
      logger.info({ category }, 'Invalidating product catalog cache');
      await cacheClient.del('catalog:featured');
      if (category) {
        await cacheClient.delPattern(`catalog:${category}:*`);
      }
      await cacheClient.delPattern('catalog:all:*');
    } catch (err) {
      logger.warn({ err: err.message }, 'Cache invalidation failure');
    }
  }
}

module.exports = new CacheService();
