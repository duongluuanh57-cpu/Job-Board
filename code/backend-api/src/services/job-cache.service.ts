/**
 * Job Cache Service
 * Implements caching strategies for Job operations
 * Simplified version - demonstrates caching patterns
 */

import { cacheService, CacheKeys } from './cache.service.js';
import { logger } from '../utils/logger.js';

export class JobCacheService {
  private cacheTTL = {
    job: 300, // 5 minutes
    list: 60, // 1 minute
    published: 120, // 2 minutes
  };

  /**
   * Get job by ID with caching (Cache-Aside pattern)
   * Example usage - integrate with your JobRepository
   */
  async getById<T>(id: number, fetchFn: () => Promise<T>): Promise<T | null> {
    const cacheKey = CacheKeys.job(id);

    return cacheService.getOrSet(
      cacheKey,
      async () => {
        logger.debug(`Fetching job ${id} from database`);
        return fetchFn();
      },
      this.cacheTTL.job
    );
  }

  /**
   * Get list with caching
   */
  async getList<T>(
    cacheKey: string,
    fetchFn: () => Promise<T>,
    ttl?: number
  ): Promise<T> {
    return cacheService.getOrSet(
      cacheKey,
      async () => {
        logger.debug(`Fetching list from database: ${cacheKey}`);
        return fetchFn();
      },
      ttl || this.cacheTTL.list
    );
  }

  /**
   * Invalidate job cache (Write-Through pattern)
   */
  async invalidateJob(id: number): Promise<void> {
    const cacheKey = CacheKeys.job(id);
    await cacheService.del(cacheKey);
    logger.debug(`Invalidated cache for job ${id}`);
  }

  /**
   * Invalidate list caches
   */
  async invalidateListCaches(): Promise<void> {
    await cacheService.delPattern('job:list:*');
    await cacheService.delPattern('job:published:*');
    logger.debug('Invalidated job list caches');
  }

  /**
   * Increment view count with caching
   */
  async incrementViews(id: number): Promise<number> {
    const counterKey = `job:views:${id}`;
    
    // Increment counter in cache
    const views = await cacheService.incr(counterKey, 3600); // 1 hour TTL
    
    logger.debug(`View count for job ${id}: ${views}`);
    return views;
  }

  /**
   * Warm cache for popular jobs
   */
  async warmCache<T>(jobIds: number[], fetchFn: (id: number) => Promise<T>): Promise<void> {
    logger.info(`Warming cache for ${jobIds.length} jobs`);
    
    const promises = jobIds.map(async (id) => {
      try {
        await this.getById(id, () => fetchFn(id));
      } catch (error) {
        logger.error(`Failed to warm cache for job ${id}:`, error);
      }
    });

    await Promise.all(promises);
    logger.info('Cache warming complete');
  }

  /**
   * Get cache statistics
   */
  async getCacheStats(): Promise<{
    type: string;
    available: boolean;
    l1Size: number;
    l2Available: boolean;
  }> {
    return cacheService.getStats();
  }

  /**
   * Clear all job caches
   */
  async clearAll(): Promise<void> {
    await cacheService.delPattern('job:*');
    logger.info('Cleared all job caches');
  }
}

// Export singleton instance
export const jobCacheService = new JobCacheService();
