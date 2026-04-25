/**
 * Cache Service
 * Provides multi-level caching functionality (L1 Memory + L2 Redis)
 * Implements Cache-Aside, Write-Through, and advanced patterns (SingleFlight, XFetch)
 */

import { getRedisClient, isRedisAvailable } from '../config/redis.js';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { cacheMetricsService } from './cache-metrics.service.js';
import { performance } from 'perf_hooks';
import { ExtendedRequest } from '../types/fastify.js';

// Single-Flight Lock for Cache Stampede prevention
class CacheLock {
  private locks = new Map<string, Promise<unknown>>();

  async getOrCompute<T>(key: string, compute: () => Promise<T>): Promise<T> {
    const existingLock = this.locks.get(key) as Promise<T> | undefined;
    if (existingLock) {
      return existingLock;
    }

    const computePromise = compute().finally(() => {
      this.locks.delete(key);
    });

    this.locks.set(key, computePromise);
    return computePromise;
  }
}

const cacheLock = new CacheLock();

// In-memory cache (L1)
class InMemoryCache {
  private cache: Map<string, { value: string; expiry: number }> = new Map();
  private maxSize = 2000; // Increased for L1 usage

  set(key: string, value: string, ttl: number): void {
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey) this.cache.delete(firstKey);
    }
    const expiry = Date.now() + ttl * 1000;
    this.cache.set(key, { value, expiry });
  }

  get(key: string): string | null {
    const item = this.cache.get(key);
    if (!item) return null;
    if (Date.now() > item.expiry) {
      this.cache.delete(key);
      return null;
    }
    return item.value;
  }

  del(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  keys(pattern: string): string[] {
    const regex = new RegExp(pattern.replace('*', '.*'));
    return Array.from(this.cache.keys()).filter(key => regex.test(key));
  }

  size(): number {
    return this.cache.size;
  }
}

const memoryCache = new InMemoryCache();

export class CacheService {
  private defaultTTL: number;
  private l1TTL = 60; // Default 60 seconds for L1

  constructor(defaultTTL?: number) {
    this.defaultTTL = defaultTTL || env.REDIS_TTL;
  }

  /**
   * Get value from Multi-level cache (L1 -> L2)
   */
  async get<T>(key: string, request?: ExtendedRequest): Promise<T | null> {
    const start = performance.now();
    try {
      // 1. Check L1 (Memory)
      const l1Value = memoryCache.get(key);
      if (l1Value) {
        cacheMetricsService.recordHit('L1', key);
        return JSON.parse(l1Value) as T;
      }

      // 2. Check L2 (Redis)
      if (isRedisAvailable()) {
        const redis = getRedisClient();
        const l2Value = await redis!.get(key);
        
        if (l2Value) {
          cacheMetricsService.recordHit('L2', key);
          
          // Populate L1 for subsequent requests
          // We use a shorter TTL for L1 to ensure eventual consistency
          memoryCache.set(key, l2Value, this.l1TTL);
          
          return JSON.parse(l2Value) as T;
        }
      }

      cacheMetricsService.recordMiss(key);
      return null;
    } catch (error) {
      cacheMetricsService.recordError('get', key);
      logger.error(`Cache get error for key ${key}:`, error);
      return null;
    } finally {
      cacheMetricsService.recordLatency('get', key, (performance.now() - start) / 1000, request);
    }
  }

  /**
   * Set value in Multi-level cache (L1 & L2)
   */
  async set(key: string, value: unknown, ttl?: number, request?: ExtendedRequest): Promise<void> {
    const start = performance.now();
    try {
      const serialized = JSON.stringify(value);
      const cacheTTL = ttl || this.defaultTTL;

      // Update L1
      memoryCache.set(key, serialized, Math.min(cacheTTL, this.l1TTL));

      // Update L2 (Redis)
      if (isRedisAvailable()) {
        const redis = getRedisClient();
        await redis!.setEx(key, cacheTTL, serialized);
      }
      
      cacheMetricsService.recordOperation('set', key);
    } catch (error) {
      cacheMetricsService.recordError('set', key);
      logger.error(`Cache set error for key ${key}:`, error);
    } finally {
      cacheMetricsService.recordLatency('set', key, (performance.now() - start) / 1000, request);
    }
  }

  /**
   * Delete from all cache levels
   */
  async del(key: string, request?: ExtendedRequest): Promise<void> {
    const start = performance.now();
    try {
      // Delete L1
      memoryCache.del(key);

      // Delete L2
      if (isRedisAvailable()) {
        const redis = getRedisClient();
        await redis!.del(key);
      }
      
      cacheMetricsService.recordOperation('del', key);
    } catch (error) {
      cacheMetricsService.recordError('del', key);
      logger.error(`Cache delete error for key ${key}:`, error);
    } finally {
      cacheMetricsService.recordLatency('del', key, (performance.now() - start) / 1000, request);
    }
  }

  async delPattern(pattern: string): Promise<number> {
    try {
      // Clear L1 matches
      const l1Keys = memoryCache.keys(pattern);
      l1Keys.forEach(k => memoryCache.del(k));

      // Clear L2 matches
      if (isRedisAvailable()) {
        const redis = getRedisClient();
        const l2Keys = await redis!.keys(pattern);
        if (l2Keys.length > 0) {
          await redis!.del(l2Keys);
          return l2Keys.length;
        }
      }
      return l1Keys.length;
    } catch (error) {
      logger.error(`Cache delete pattern error for ${pattern}:`, error);
      return 0;
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      // Check L1
      if (memoryCache.get(key) !== null) return true;
      
      // Check L2
      if (isRedisAvailable()) {
        const redis = getRedisClient();
        const result = await redis!.exists(key);
        return result === 1;
      }
      return false;
    } catch (error) {
      logger.error(`Cache exists error for key ${key}:`, error);
      return false;
    }
  }

  /**
   * Get or set with Cache Stampede prevention (Single-Flight)
   */
  async getOrSet<T>(
    key: string,
    fetchFn: () => Promise<T>,
    ttl?: number,
    request?: ExtendedRequest
  ): Promise<T> {
    const cached = await this.get<T>(key, request);
    if (cached !== null) return cached;

    return cacheLock.getOrCompute(key, async () => {
      // Double-check after acquiring lock
      const doubleCheck = await this.get<T>(key, request);
      if (doubleCheck !== null) return doubleCheck;

      const value = await fetchFn();
      await this.set(key, value, ttl, request);
      return value;
    });
  }

  /**
   * Get or set with Probabilistic Early Expiration (XFetch)
   */
  async getOrSetX<T>(
    key: string,
    fetchFn: () => Promise<T>,
    ttl?: number,
    beta: number = 1.0
  ): Promise<T> {
    const cacheTTL = ttl || this.defaultTTL;
    const cached = await this.get<T>(key);
    
    if (!isRedisAvailable()) {
      return this.getOrSet(key, fetchFn, ttl);
    }

    const redis = getRedisClient();
    const ttlLeft = await redis!.ttl(key);

    const delta = 50; 
    const isEarlyExpiring = cached && ttlLeft > 0 && 
      (Date.now() - (delta * beta * Math.log(Math.random()))) > (Date.now() + ttlLeft * 1000);

    if (cached && !isEarlyExpiring) {
      return cached;
    }

    return this.getOrSet(key, async () => {
      const data = await fetchFn();
      logger.debug(`XFetch: Refreshed key ${key} (Early: ${!!isEarlyExpiring})`);
      return data;
    }, cacheTTL);
  }

  async incr(key: string, ttl?: number): Promise<number> {
    try {
      if (isRedisAvailable()) {
        const redis = getRedisClient();
        const value = await redis!.incr(key);
        if (value === 1 && ttl) {
          await redis!.expire(key, ttl);
        }
        // Invalidate L1 because value changed
        memoryCache.del(key);
        return value;
      } else {
        const current = memoryCache.get(key);
        const value = current ? parseInt(current) + 1 : 1;
        memoryCache.set(key, value.toString(), ttl || this.defaultTTL);
        return value;
      }
    } catch (error) {
      logger.error(`Cache incr error for key ${key}:`, error);
      return 0;
    }
  }

  async ttl(key: string): Promise<number> {
    try {
      if (isRedisAvailable()) {
        const redis = getRedisClient();
        return await redis!.ttl(key);
      }
      return -1;
    } catch (error) {
      logger.error(`Cache TTL error for key ${key}:`, error);
      return -1;
    }
  }

  async clear(): Promise<void> {
    try {
      memoryCache.clear();
      if (isRedisAvailable()) {
        const redis = getRedisClient();
        await redis!.flushDb();
      }
    } catch (error) {
      logger.error('Cache clear error:', error);
    }
  }

  async getStats(): Promise<{
    type: string;
    available: boolean;
    l1Size: number;
    l2Available: boolean;
  }> {
    return {
      type: 'multi-level',
      available: true,
      l1Size: memoryCache.size(),
      l2Available: isRedisAvailable(),
    };
  }
}

export const cacheService = new CacheService();

export const CacheKeys = {
  job: (id: number) => `job:${id}`,
  jobList: (filters: string) => `job:list:${filters}`,
  jobPublished: (cursor?: string) => `job:published:${cursor || 'first'}`,
  user: (id: number) => `user:${id}`,
  userByEmail: (email: string) => `user:email:${email}`,
  notification: (id: number) => `notification:${id}`,
  notificationList: (userId: number) => `notification:list:${userId}`,
  notificationUnread: (userId: number) => `notification:unread:${userId}`,
  searchResults: (query: string, filters: Record<string, unknown>, page: number, limit: number) => 
    `search:results:${query}:${JSON.stringify(filters)}:${page}:${limit}`,
  searchSuggestions: (query: string) => `search:suggestions:${query}`,
  jobAnalytics: (jobId: number, days?: number) => 
    `analytics:job:${jobId}:${days || 30}`,
};
