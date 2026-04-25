/**
 * Job Stats Service Tests - Phase 3, Task 3.3
 * Tests for optimized aggregation patterns
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { JobStatsService } from '../../../src/services/job-stats.service.js';

describe('JobStatsService', () => {
  let jobStatsService: JobStatsService;
  let mockPool: any;

  beforeEach(async () => {
    // Create mock pool
    mockPool = {
      execute: vi.fn(),
    };
    
    jobStatsService = new JobStatsService(mockPool);
    console.log('✅ Mock database initialized');
  });

  afterEach(async () => {
    vi.clearAllMocks();
    console.log('✅ Test environment cleaned up');
  });

  describe('getJobStats', () => {
    it('should get job statistics with single query', async () => {
      const mockStats = {
        total_jobs: 100,
        published_jobs: 80,
        draft_jobs: 15,
        closed_jobs: 3,
        expired_jobs: 2,
        total_views: 5000,
        total_applications: 250,
        avg_views_per_job: 50.0,
        avg_applications_per_job: 2.5,
      };

      mockPool.execute.mockResolvedValueOnce([[mockStats]]);

      const result = await jobStatsService.getJobStats();

      expect(result).toEqual(mockStats);
      expect(mockPool.execute).toHaveBeenCalledTimes(1);
      
      // Verify it uses conditional aggregation in single query
      const query = mockPool.execute.mock.calls[0][0];
      expect(query).toContain('SUM(CASE WHEN status = \'published\' THEN 1 ELSE 0 END)');
      expect(query).toContain('SUM(CASE WHEN status = \'draft\' THEN 1 ELSE 0 END)');
      expect(query).toContain('SUM(views_count)');
      expect(query).toContain('AVG(views_count)');
    });
  });

  describe('getJobStatsInefficient', () => {
    it('should demonstrate N+1 pattern with multiple queries', async () => {
      // Mock multiple query responses
      mockPool.execute
        .mockResolvedValueOnce([[{ count: 100 }]]) // total
        .mockResolvedValueOnce([[{ count: 80 }]])  // published
        .mockResolvedValueOnce([[{ count: 15 }]])  // draft
        .mockResolvedValueOnce([[{ count: 3 }]])   // closed
        .mockResolvedValueOnce([[{ count: 2 }]])   // expired
        .mockResolvedValueOnce([[{ total: 5000 }]]) // views
        .mockResolvedValueOnce([[{ total: 250 }]]); // applications

      const result = await jobStatsService.getJobStatsInefficient();

      expect(result.total_jobs).toBe(100);
      expect(result.published_jobs).toBe(80);
      expect(result.draft_jobs).toBe(15);
      
      // Should have made 7 separate queries (inefficient!)
      expect(mockPool.execute).toHaveBeenCalledTimes(7);
    });
  });

  describe('getCompanyJobStats', () => {
    it('should get company statistics with JOINs and aggregation', async () => {
      const mockCompanyStats = [
        {
          company_id: 1,
          company_name: 'Tech Corp',
          total_jobs: 25,
          published_jobs: 20,
          draft_jobs: 3,
          closed_jobs: 2,
          total_views: 1500,
          total_applications: 75,
          conversion_rate: 5.0,
        },
        {
          company_id: 2,
          company_name: 'StartupXYZ',
          total_jobs: 10,
          published_jobs: 8,
          draft_jobs: 2,
          closed_jobs: 0,
          total_views: 800,
          total_applications: 40,
          conversion_rate: 5.0,
        },
      ];

      mockPool.execute.mockResolvedValueOnce([mockCompanyStats]);

      const result = await jobStatsService.getCompanyJobStats(20);

      expect(result).toEqual(mockCompanyStats);
      expect(mockPool.execute).toHaveBeenCalledTimes(1);
      
      // Verify it uses JOINs and GROUP BY
      const query = mockPool.execute.mock.calls[0][0];
      expect(query).toContain('LEFT JOIN jobs j ON c.id = j.company_id');
      expect(query).toContain('GROUP BY c.id, c.name');
      expect(query).toContain('SUM(CASE WHEN j.status = \'published\' THEN 1 ELSE 0 END)');
    });
  });

  describe('getUserApplicationStats', () => {
    it('should get user application statistics with conditional aggregation', async () => {
      const mockUserStats = {
        user_id: 123,
        total_applications: 15,
        pending_applications: 5,
        accepted_applications: 3,
        rejected_applications: 6,
        withdrawn_applications: 1,
        success_rate: 20.0,
      };

      mockPool.execute.mockResolvedValueOnce([[mockUserStats]]);

      const result = await jobStatsService.getUserApplicationStats(123);

      expect(result).toEqual(mockUserStats);
      expect(mockPool.execute).toHaveBeenCalledTimes(1);
      
      // Verify conditional aggregation
      const query = mockPool.execute.mock.calls[0][0];
      expect(query).toContain('SUM(CASE WHEN status = \'pending\' THEN 1 ELSE 0 END)');
      expect(query).toContain('SUM(CASE WHEN status = \'accepted\' THEN 1 ELSE 0 END)');
    });
  });

  describe('batchLoadJobStats', () => {
    it('should load stats for multiple jobs in single query', async () => {
      const mockJobStats = [
        { id: 1, views: 100, applications: 5 },
        { id: 2, views: 200, applications: 10 },
        { id: 3, views: 150, applications: 7 },
      ];

      mockPool.execute.mockResolvedValueOnce([mockJobStats]);

      const result = await jobStatsService.batchLoadJobStats([1, 2, 3]);

      expect(result.size).toBe(3);
      expect(result.get(1)).toEqual({ views: 100, applications: 5 });
      expect(result.get(2)).toEqual({ views: 200, applications: 10 });
      expect(result.get(3)).toEqual({ views: 150, applications: 7 });
      
      // Should use single query with IN clause
      expect(mockPool.execute).toHaveBeenCalledTimes(1);
      const query = mockPool.execute.mock.calls[0][0];
      expect(query).toContain('WHERE id IN (?,?,?)');
    });

    it('should return empty map for empty job IDs', async () => {
      const result = await jobStatsService.batchLoadJobStats([]);
      
      expect(result.size).toBe(0);
      expect(mockPool.execute).not.toHaveBeenCalled();
    });
  });

  describe('loadJobStatsOneByOne', () => {
    it('should demonstrate N+1 pattern by loading stats individually', async () => {
      // Mock individual responses
      mockPool.execute
        .mockResolvedValueOnce([[{ views: 100, applications: 5 }]])
        .mockResolvedValueOnce([[{ views: 200, applications: 10 }]])
        .mockResolvedValueOnce([[{ views: 150, applications: 7 }]]);

      const result = await jobStatsService.loadJobStatsOneByOne([1, 2, 3]);

      expect(result.size).toBe(3);
      expect(result.get(1)).toEqual({ views: 100, applications: 5 });
      
      // Should have made 3 separate queries (N+1 pattern!)
      expect(mockPool.execute).toHaveBeenCalledTimes(3);
    });
  });

  describe('getTrendingJobsWithStats', () => {
    it('should get trending jobs with complex aggregation', async () => {
      const mockTrendingJobs = [
        {
          job_id: 1,
          title: 'Senior Developer',
          company_name: 'Tech Corp',
          recent_views: 50,
          recent_applications: 8,
          total_views: 500,
          total_applications: 25,
          trend_score: 33,
        },
      ];

      mockPool.execute.mockResolvedValueOnce([mockTrendingJobs]);

      const result = await jobStatsService.getTrendingJobsWithStats(7, 10);

      expect(result).toEqual(mockTrendingJobs);
      expect(mockPool.execute).toHaveBeenCalledTimes(1);
      
      // Verify complex query with subqueries and JOINs
      const query = mockPool.execute.mock.calls[0][0];
      expect(query).toContain('LEFT JOIN companies c ON j.company_id = c.id');
      expect(query).toContain('LEFT JOIN (');
      expect(query).toContain('GROUP BY jv.job_id');
      expect(query).toContain('ORDER BY trend_score DESC');
    });
  });
});