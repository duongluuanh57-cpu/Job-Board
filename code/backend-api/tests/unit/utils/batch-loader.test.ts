/**
 * Batch Loader Tests - Phase 3, Task 3.1
 * Tests for N+1 query elimination patterns
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Mock database before importing BatchLoader
const mockExecute = vi.hoisted(() => vi.fn());
vi.mock('../../../src/config/database.js', () => ({
  getReader: () => ({
    execute: mockExecute,
  }),
}));

// Import after mocking
import { BatchLoader, CommonBatchLoaders, BatchLoaderExamples } from '../../../src/utils/batch-loader.js';

describe('BatchLoader', () => {
  beforeEach(async () => {
    console.log('✅ Mock database initialized');
  });

  afterEach(async () => {
    mockExecute.mockClear();
    console.log('✅ Test environment cleaned up');
  });

  describe('Basic BatchLoader functionality', () => {
    it('should batch load multiple values in single query', async () => {
      const mockUsers = [
        { id: 1, name: 'John Doe', email: 'john@example.com' },
        { id: 2, name: 'Jane Smith', email: 'jane@example.com' },
        { id: 3, name: 'Bob Johnson', email: 'bob@example.com' },
      ];

      const batchLoader = new BatchLoader({
        batchLoadFn: async (userIds: number[]) => {
          // Simulate database query
          return mockUsers.filter(user => userIds.includes(user.id));
        },
        keyFn: (user) => user.id,
      });

      const result = await batchLoader.loadMany([1, 2, 3]);

      expect(result.size).toBe(3);
      expect(result.get(1)).toEqual(mockUsers[0]);
      expect(result.get(2)).toEqual(mockUsers[1]);
      expect(result.get(3)).toEqual(mockUsers[2]);
    });

    it('should load single value', async () => {
      const mockUsers = [
        { id: 1, name: 'John Doe', email: 'john@example.com' },
      ];

      const batchLoader = new BatchLoader({
        batchLoadFn: async (userIds: number[]) => {
          return mockUsers.filter(user => userIds.includes(user.id));
        },
        keyFn: (user) => user.id,
      });

      const result = await batchLoader.load(1);

      expect(result).toEqual(mockUsers[0]);
    });

    it('should return null for non-existent key', async () => {
      const batchLoader = new BatchLoader({
        batchLoadFn: async () => [],
        keyFn: (user: any) => user.id,
      });

      const result = await batchLoader.load(999);

      expect(result).toBeNull();
    });

    it('should handle empty keys array', async () => {
      const batchLoader = new BatchLoader({
        batchLoadFn: async () => [],
        keyFn: (user: any) => user.id,
      });

      const result = await batchLoader.loadMany([]);

      expect(result.size).toBe(0);
    });

    it('should respect max batch size', async () => {
      const batchLoadFn = vi.fn().mockResolvedValue([]);
      
      const batchLoader = new BatchLoader({
        batchLoadFn,
        keyFn: (item: any) => item.id,
        maxBatchSize: 2,
      });

      await batchLoader.loadMany([1, 2, 3, 4, 5]);

      // Should split into 3 batches: [1,2], [3,4], [5]
      expect(batchLoadFn).toHaveBeenCalledTimes(3);
      expect(batchLoadFn).toHaveBeenNthCalledWith(1, [1, 2], undefined);
      expect(batchLoadFn).toHaveBeenNthCalledWith(2, [3, 4], undefined);
      expect(batchLoadFn).toHaveBeenNthCalledWith(3, [5], undefined);
    });

    it('should cache results when cacheTtl is set', async () => {
      const batchLoadFn = vi.fn().mockResolvedValue([
        { id: 1, name: 'John Doe' },
      ]);

      const batchLoader = new BatchLoader({
        batchLoadFn,
        keyFn: (user) => user.id,
        cacheTtl: 1000, // 1 second
      });

      // First load
      await batchLoader.load(1);
      expect(batchLoadFn).toHaveBeenCalledTimes(1);

      // Second load should use cache
      await batchLoader.load(1);
      expect(batchLoadFn).toHaveBeenCalledTimes(1);

      // Clear cache and load again
      batchLoader.clearCache();
      await batchLoader.load(1);
      expect(batchLoadFn).toHaveBeenCalledTimes(2);
    });

    it('should deduplicate concurrent requests for same batch', async () => {
      const batchLoadFn = vi.fn().mockResolvedValue([
        { id: 1, name: 'John Doe' },
      ]);

      const batchLoader = new BatchLoader({
        batchLoadFn,
        keyFn: (user) => user.id,
      });

      // Make concurrent requests for same key
      const promises = [
        batchLoader.load(1),
        batchLoader.load(1),
        batchLoader.load(1),
      ];

      await Promise.all(promises);

      // Should only call batchLoadFn once despite 3 concurrent requests
      expect(batchLoadFn).toHaveBeenCalledTimes(1);
    });
  });

  describe('CommonBatchLoaders', () => {
    it('should load companies by IDs', async () => {
      const mockCompanies = [
        { id: 1, name: 'Tech Corp', logo_url: 'logo1.png' },
        { id: 2, name: 'StartupXYZ', logo_url: null },
      ];

      mockExecute.mockResolvedValueOnce([mockCompanies]);

      const result = await CommonBatchLoaders.companies.loadMany([1, 2]);

      expect(result.size).toBe(2);
      expect(result.get(1)).toEqual(mockCompanies[0]);
      expect(result.get(2)).toEqual(mockCompanies[1]);
      
      // Verify SQL query
      const query = mockExecute.mock.calls[0][0];
      expect(query).toContain('SELECT id, name, logo_url FROM companies');
      expect(query).toContain('WHERE id IN (?,?)');
    });

    it('should load users by IDs', async () => {
      const mockUsers = [
        { id: 1, name: 'John Doe', email: 'john@example.com', role: 'user' },
        { id: 2, name: 'Jane Smith', email: 'jane@example.com', role: 'admin' },
      ];

      mockExecute.mockResolvedValueOnce([mockUsers]);

      const result = await CommonBatchLoaders.users.loadMany([1, 2]);

      expect(result.size).toBe(2);
      expect(result.get(1)).toEqual(mockUsers[0]);
      expect(result.get(2)).toEqual(mockUsers[1]);
    });

    it('should load job application counts by job IDs', async () => {
      const mockCounts = [
        { job_id: 1, count: 5 },
        { job_id: 2, count: 10 },
      ];

      mockExecute.mockResolvedValueOnce([mockCounts]);

      const result = await CommonBatchLoaders.jobApplicationCounts.loadMany([1, 2]);

      expect(result.size).toBe(2);
      expect(result.get(1)).toEqual({ job_id: 1, count: 5 });
      expect(result.get(2)).toEqual({ job_id: 2, count: 10 });
      
      // Verify aggregation query
      const query = mockExecute.mock.calls[0][0];
      expect(query).toContain('COUNT(*) as count');
      expect(query).toContain('GROUP BY job_id');
    });

    it('should load user application counts by user IDs', async () => {
      const mockCounts = [
        { user_id: 1, count: 3 },
        { user_id: 2, count: 7 },
      ];

      mockExecute.mockResolvedValueOnce([mockCounts]);

      const result = await CommonBatchLoaders.userApplicationCounts.loadMany([1, 2]);

      expect(result.size).toBe(2);
      expect(result.get(1)).toEqual({ user_id: 1, count: 3 });
      expect(result.get(2)).toEqual({ user_id: 2, count: 7 });
    });
  });

  describe('BatchLoaderExamples', () => {
    it('should load jobs with companies efficiently', async () => {
      const jobs = [
        { id: 1, company_id: 1, title: 'Developer' },
        { id: 2, company_id: 2, title: 'Designer' },
        { id: 3, company_id: 1, title: 'Manager' }, // Same company as job 1
      ];

      const mockCompanies = [
        { id: 1, name: 'Tech Corp', logo_url: 'logo1.png' },
        { id: 2, name: 'StartupXYZ', logo_url: null },
      ];

      mockExecute.mockResolvedValueOnce([mockCompanies]);

      const result = await BatchLoaderExamples.loadJobsWithCompanies(jobs);

      expect(result).toHaveLength(3);
      expect(result[0].company).toEqual(mockCompanies[0]);
      expect(result[1].company).toEqual(mockCompanies[1]);
      expect(result[2].company).toEqual(mockCompanies[0]); // Same company as job 1
    });

    it('should demonstrate inefficient N+1 pattern', async () => {
      const jobs = [
        { id: 1, company_id: 1, title: 'Developer' },
        { id: 2, company_id: 2, title: 'Designer' },
      ];

      const mockCompanies = [
        { id: 1, name: 'Tech Corp', logo_url: 'logo1.png' },
        { id: 2, name: 'StartupXYZ', logo_url: null },
      ];

      // Mock individual company loads - each call returns one company
      mockExecute
        .mockResolvedValueOnce([[mockCompanies[0]]])
        .mockResolvedValueOnce([[mockCompanies[1]]]);

      const result = await BatchLoaderExamples.loadJobsWithCompaniesInefficient(jobs);

      expect(result).toHaveLength(2);
      expect(result[0].company).toEqual(mockCompanies[0]);
      expect(result[1].company).toEqual(mockCompanies[1]);
    });

    it('should load applications with relations efficiently', async () => {
      const applications = [
        { id: 1, user_id: 1, job_id: 1, status: 'pending' },
        { id: 2, user_id: 2, job_id: 2, status: 'accepted' },
      ];

      const mockUsers = [
        { id: 1, name: 'John Doe', email: 'john@example.com', role: 'user' },
        { id: 2, name: 'Jane Smith', email: 'jane@example.com', role: 'admin' },
      ];

      const mockJobCounts = [
        { job_id: 1, count: 5 },
        { job_id: 2, count: 10 },
      ];

      // Mock both batch loads
      mockExecute
        .mockResolvedValueOnce([mockUsers])
        .mockResolvedValueOnce([mockJobCounts]);

      const result = await BatchLoaderExamples.loadApplicationsWithRelations(applications);

      expect(result).toHaveLength(2);
      expect(result[0].user).toEqual(mockUsers[0]);
      expect(result[0].job_application_count).toBe(5);
      expect(result[1].user).toEqual(mockUsers[1]);
      expect(result[1].job_application_count).toBe(10);
    });
  });
});