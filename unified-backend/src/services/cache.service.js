const NodeCache = require('node-cache');

/**
 * KRISHI 2.0 Distributed Caching Service
 * Accelerates performance by reducing database load
 */
class CacheService {
  constructor(ttlSeconds = 300) { // Default 5 minutes
    this.cache = new NodeCache({ 
      stdTTL: ttlSeconds, 
      checkperiod: ttlSeconds * 0.2,
      useClones: false 
    });
    console.log('[Cache] Service initialized with TTL:', ttlSeconds, 's');
  }

  /**
   * Get value from cache
   */
  get(key) {
    const value = this.cache.get(key);
    if (value) {
      console.log(`[Cache] HIT for key: ${key}`);
      return value;
    }
    console.log(`[Cache] MISS for key: ${key}`);
    return null;
  }

  /**
   * Set value in cache
   */
  set(key, value, ttl) {
    console.log(`[Cache] SETting key: ${key}`);
    return this.cache.set(key, value, ttl);
  }

  /**
   * Delete specific key
   */
  del(key) {
    return this.cache.del(key);
  }

  /**
   * Clear cache for a specific pattern (e.g., 'listings:*')
   */
  flush() {
    console.log('[Cache] Flushing entire cache');
    return this.cache.flushAll();
  }
}

// Global singleton
module.exports = new CacheService();
