import { JobService } from './job.service.js';
import { cacheService } from './cache.service.js';
import { logger } from '../utils/logger.js';

export class CacheWarmingService {
  private jobService: JobService;

  constructor() {
    this.jobService = new JobService();
  }

  /**
   * Warm up cache with trending and published jobs
   */
  async warmJobs(): Promise<void> {
    try {
      logger.info('Starting Cache Warming: Jobs');
      
      // 1. Warm Trending Jobs
      const trending = await this.jobService.getTrendingJobs(20);
      for (const job of trending) {
        await cacheService.set(`job:${job.id}`, job, 3600);
        if (job.slug) {
          await cacheService.set(`job:slug:${job.slug}`, job, 3600);
        }
      }
      logger.info(`Warmed ${trending.length} trending jobs`);

      // 2. Warm Published Jobs (Recent)
      const recent = await this.jobService.getPublishedJobs(50);
      for (const job of recent) {
        await cacheService.set(`job:${job.id}`, job, 3600);
        if (job.slug) {
          await cacheService.set(`job:slug:${job.slug}`, job, 3600);
        }
      }
      logger.info(`Warmed ${recent.length} recent published jobs`);

      logger.info('Cache Warming: Jobs Completed');
    } catch (error) {
      logger.error('Cache Warming failed:', error);
    }
  }

  /**
   * Schedule warming jobs (can be called from index.ts)
   */
  startSchedules(): void {
    // Run every 30 minutes
    setInterval(() => {
      this.warmJobs();
    }, 30 * 60 * 1000);
    
    // Initial run
    this.warmJobs();
  }
}

export const cacheWarmingService = new CacheWarmingService();
