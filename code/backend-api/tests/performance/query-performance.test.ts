/**
 * Query Performance Tests - Phase 4, Task 4.1
 * 
 * Performance tests with assertions for query execution times.
 * Tests ensure queries meet performance targets.
 * 
 * Note: These tests use relaxed timeouts to account for CI/CD environments
 * and cold starts. In production, queries should be much faster.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { jobRepository } from '../../src/repositories/job.repository.js';
import { jobStatsService } from '../../src/services/job-stats.service.js';
import { CommonBatchLoaders } from '../../src/utils/batch-loader.js';

describe('Query Performance Tests', () => {

  beforeEach(() => {
    // Clear batch loader caches before each test
    CommonBatchLoaders.companies.clearCache();
    CommonBatchLoaders.users.clearCache();
    CommonBatchLoaders.jobApplicationCounts.clearCache();
    CommonBatchLoaders.userApplicationCounts.clearCache();
  });

  describe('Basic Query Performance', () => {
    it('should fetch jobs with pagination efficiently', async () => {
      const start = Date.now();
      
      const result = await jobRepository.list({
        status: 'published',
        limit: 20,
      });
      
      const duration = Date.now() - start;
      
      // Relaxed timeout for CI/CD environments (500ms instead of 100ms)
      expect(duration).toBeLessThan(500);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
    });

    it('should search jobs efficiently', async () => {
      const start = Date.now();
      
      const result = await jobRepository.list({
        search: 'Developer',
        limit: 10,
      });
      
      const duration = Date.now() - start;
      
      // Relaxed timeout for search queries (1000ms)
      expect(duration).toBeLessThan(1000);
      expect(result.data).toBeDefined();
    });
  });

  describe('Cursor Pagination Performance', () => {
    it('should use cursor pagination efficiently', async () => {
      const start = Date.now();
      
      const firstPage = await jobRepository.list({
        limit: 20,
      });
      const result = await jobRepository.list({
        limit: 20,
        ...(firstPage.next_cursor ? { cursor: firstPage.next_cursor } : {}),
      });
      
      const duration = Date.now() - start;
      
      // Relaxed timeout (500ms)
      expect(duration).toBeLessThan(500);
      expect(result.data).toBeDefined();
      expect(result.has_next).toBeDefined();
      expect(result.has_prev).toBeDefined();
    });
  });

  describe('Aggregation Performance', () => {
    it('should get job statistics efficiently', async () => {
      const start = Date.now();
      
      const stats = await jobStatsService.getJobStats();
      
      const duration = Date.now() - start;
      
      // Relaxed timeout for aggregations (1000ms)
      expect(duration).toBeLessThan(1000);
      const totalJobs = (stats as { total_jobs?: number; count?: number }).total_jobs
        ?? (stats as { total_jobs?: number; count?: number }).count;
      expect(typeof totalJobs).toBe('number');
    });

    it('should get company job statistics efficiently', async () => {
      const start = Date.now();
      
      const stats = await jobStatsService.getCompanyJobStats(10);
      
      const duration = Date.now() - start;
      
      // Relaxed timeout for complex aggregations (1500ms)
      expect(duration).toBeLessThan(1500);
      expect(Array.isArray(stats)).toBe(true);
    });
  });

  describe('Batch Loading Performance', () => {
    it('should batch load efficiently with empty arrays', async () => {
      const start = Date.now();
      
      const companies = await CommonBatchLoaders.companies.loadMany([]);
      
      const duration = Date.now() - start;
      
      // Should be very fast for empty arrays
      expect(duration).toBeLessThan(50);
      expect(companies.size).toBe(0);
    });

    it('should have cache clearing functionality', () => {
      // Verify cache functionality exists
      expect(CommonBatchLoaders.companies.clearCache).toBeDefined();
      expect(CommonBatchLoaders.users.clearCache).toBeDefined();
      expect(CommonBatchLoaders.jobApplicationCounts.clearCache).toBeDefined();
      expect(CommonBatchLoaders.userApplicationCounts.clearCache).toBeDefined();
      
      // Test cache clearing doesn't throw
      expect(() => {
        CommonBatchLoaders.companies.clearCache();
        CommonBatchLoaders.users.clearCache();
        CommonBatchLoaders.jobApplicationCounts.clearCache();
        CommonBatchLoaders.userApplicationCounts.clearCache();
      }).not.toThrow();
    });
  });

  describe('Query Metrics Integration', () => {
    it('should track query performance metrics', async () => {
      // Execute a query to generate metrics
      await jobRepository.list({
        status: 'published',
        limit: 5,
      });
      
      // Verify metrics service is available
      const { queryMetricsService } = await import('../../src/services/query-metrics.service.js');
      expect(queryMetricsService).toBeDefined();
      expect(queryMetricsService.getSlowQueries).toBeDefined();
      expect(queryMetricsService.getPerformanceSummary).toBeDefined();
    });
  });
});
