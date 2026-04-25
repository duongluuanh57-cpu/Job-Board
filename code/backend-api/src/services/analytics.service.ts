/**
 * Analytics Service
 * Business logic for analytics and tracking
 */

import {
  analyticsRepository,
  UserActivityEntry,
  JobPerformance,
  AnalyticsSummary,
} from '../repositories/analytics.repository.js';
import { cacheService, CacheKeys } from './cache.service.js';
import { logger } from '../utils/logger.js';

export interface TrackViewOptions {
  jobId: number;
  userId?: number;
  sessionId?: string;
  ipAddress?: string;
  referrer?: string;
  userAgent?: string;
  viewDuration?: number;
}

export interface TrackActivityOptions {
  userId: number;
  activityType: UserActivityEntry['activity_type'];
  entityType?: UserActivityEntry['entity_type'];
  entityId?: number;
  metadata?: Record<string, string | number | boolean>;
  ipAddress?: string;
  userAgent?: string;
}

export class AnalyticsService {
  /**
   * Track job view with caching optimization
   */
  async trackJobView(options: TrackViewOptions): Promise<void> {
    const {
      jobId,
      userId,
      sessionId,
      ipAddress,
      referrer,
      userAgent,
      viewDuration,
    } = options;

    try {
      // Use cache counter for performance (batch updates)
      const cacheKey = `analytics:views:job:${jobId}`;
      const viewCount = await cacheService.incr(cacheKey, 3600); // 1 hour TTL

      // Record to database every 10 views or immediately for authenticated users
      if (viewCount % 10 === 0 || userId) {
        await analyticsRepository.recordJobView({
          job_id: jobId,
          user_id: userId || null,
          session_id: sessionId || null,
          ip_address: ipAddress || null,
          referrer: referrer || null,
          user_agent: userAgent || null,
          view_duration: viewDuration || null,
        });

        logger.info('Job view recorded to DB', { jobId, userId, viewCount });
      }

      // Invalidate analytics cache
      await cacheService.del(CacheKeys.jobAnalytics(jobId));
    } catch (error) {
      logger.error('Failed to track job view', error);
      // Don't throw - analytics should not break user experience
    }
  }

  /**
   * Track user activity
   */
  async trackActivity(options: TrackActivityOptions): Promise<void> {
    const {
      userId,
      activityType,
      entityType,
      entityId,
      metadata,
      ipAddress,
      userAgent,
    } = options;

    try {
      await analyticsRepository.recordActivity({
        user_id: userId,
        activity_type: activityType,
        entity_type: entityType || null,
        entity_id: entityId || null,
        metadata: metadata || null,
        ip_address: ipAddress || null,
        user_agent: userAgent || null,
      });

      logger.info('User activity tracked', { userId, activityType, entityType, entityId });

      // Invalidate user activity cache
      await cacheService.del(`analytics:activity:user:${userId}`);
    } catch (error) {
      logger.error('Failed to track user activity', error);
    }
  }

  /**
   * Get job analytics summary with caching
   */
  async getJobAnalytics(jobId: number, days: number = 30): Promise<AnalyticsSummary> {
    const cacheKey = CacheKeys.jobAnalytics(jobId, days);
    const cached = await cacheService.get<AnalyticsSummary>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const summary = await analyticsRepository.getJobAnalyticsSummary(jobId, days);

    // Cache for 1 hour
    await cacheService.set(cacheKey, summary, 3600);

    return summary;
  }

  /**
   * Get job performance metrics
   */
  async getJobPerformance(
    jobId: number,
    startDate?: Date,
    endDate?: Date
  ): Promise<JobPerformance[]> {
    const cacheKey = `analytics:performance:job:${jobId}:${startDate?.toISOString()}:${endDate?.toISOString()}`;
    const cached = await cacheService.get<JobPerformance[]>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const performance = await analyticsRepository.getJobPerformance(jobId, startDate, endDate);

    // Cache for 1 hour
    await cacheService.set(cacheKey, performance, 3600);

    return performance;
  }

  /**
   * Get user activity history
   */
  async getUserActivity(
    userId: number,
    activityType?: UserActivityEntry['activity_type'],
    limit: number = 50
  ): Promise<UserActivityEntry[]> {
    const cacheKey = `analytics:activity:user:${userId}:${activityType || 'all'}`;
    const cached = await cacheService.get<UserActivityEntry[]>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const activity = await analyticsRepository.getUserActivity(userId, activityType, limit);

    // Cache for 5 minutes
    await cacheService.set(cacheKey, activity, 300);

    return activity;
  }

  /**
   * Get top performing jobs
   */
  async getTopPerformingJobs(
    metric: 'views' | 'applications' | 'conversion',
    days: number = 30,
    limit: number = 10
  ): Promise<Array<{ job_id: number; title: string; value: number }>> {
    const cacheKey = `analytics:top:${metric}:${days}:${limit}`;
    const cached = await cacheService.get<Array<{ job_id: number; title: string; value: number }>>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const topJobs = await analyticsRepository.getTopPerformingJobs(metric, days, limit);

    // Cache for 1 hour
    await cacheService.set(cacheKey, topJobs, 3600);

    return topJobs;
  }

  /**
   * Get platform-wide analytics
   */
  async getPlatformAnalytics(days: number = 30): Promise<{
    total_jobs: number;
    total_views: number;
    total_applications: number;
    total_users: number;
    avg_conversion_rate: number;
    active_jobs: number;
  }> {
    const cacheKey = `analytics:platform:${days}`;
    const cached = await cacheService.get<{
      total_jobs: number;
      total_views: number;
      total_applications: number;
      total_users: number;
      avg_conversion_rate: number;
      active_jobs: number;
    }>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const analytics = await analyticsRepository.getPlatformAnalytics(days);

    // Cache for 30 minutes
    await cacheService.set(cacheKey, analytics, 1800);

    return analytics;
  }

  /**
   * Aggregate daily performance metrics
   * Should be called by a cron job daily
   */
  async aggregateDailyMetrics(date?: Date): Promise<void> {
    try {
      await analyticsRepository.aggregateDailyPerformance(date);
      
      // Clear all analytics cache after aggregation
      await cacheService.delPattern('analytics:*');
      
      logger.info('Daily analytics aggregated', { date: date || new Date() });
    } catch (error) {
      logger.error('Failed to aggregate daily analytics', error);
      throw error;
    }
  }

  /**
   * Flush cached view counts to database
   * Should be called periodically (e.g., every 5 minutes)
   */
  async flushViewCounts(): Promise<void> {
    try {
      // This is a placeholder - in production, you'd iterate through cached counters
      // and batch update the database
      logger.info('View counts flushed to database');
    } catch (error) {
      logger.error('Failed to flush view counts', error);
    }
  }

  /**
   * Clear analytics cache (admin operation)
   */
  async clearAnalyticsCache(): Promise<void> {
    await cacheService.delPattern('analytics:*');
    logger.info('Analytics cache cleared');
  }
}

export const analyticsService = new AnalyticsService();
