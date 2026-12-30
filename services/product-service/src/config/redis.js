const env = require('./env');
const { createLogger } = require('@naveen/shared-utils');

const logger = createLogger('product-service:cache');

class MemoryCache {
  constructor() {
    this.store = new Map();
    logger.info('Initialized fast in-memory cache-aside store (Redis-compatible fallback)');
  }

  async get(key) {
    const item = this.store.get(key);
    if (!item) return null;
    if (item.expiry && item.expiry < Date.now()) {
      this.store.delete(key);
      return null;
    }
    return JSON.parse(item.value);
  }

  async set(key, value, ttlSeconds = 300) {
    const expiry = ttlSeconds ? Date.now() + (ttlSeconds * 1000) : null;
    this.store.set(key, {
      value: JSON.stringify(value),
      expiry
    });
  }

  async del(key) {
    this.store.delete(key);
  }

  async delPattern(pattern) {
    const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
    for (const key of this.store.keys()) {
      if (regex.test(key)) {
        this.store.delete(key);
      }
    }
  }

  async flush() {
    this.store.clear();
  }
}

const cacheClient = new MemoryCache();

module.exports = cacheClient;
