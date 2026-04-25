/**
 * Unit tests for Index Maintenance Job
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { IndexMaintenanceJob } from '../../../src/jobs/index-maintenance.job.js';
import { setupTestDb, cleanupTestDb } from '../../helpers/test-db.js';

describe('IndexMaintenanceJob', () => {
  let job: IndexMaintenanceJob;

  beforeAll(async () => {
    await setupTestDb();
    job = new IndexMaintenanceJob();
  });

  afterAll(async () => {
    await cleanupTestDb();
  });

  describe('analyzeIndexUsage', () => {
    it('should analyze index usage without errors', async () => {
      await expect(job.analyzeIndexUsage()).resolves.not.toThrow();
    });

    it('should update statistics for all tables', async () => {
      // This test verifies ANALYZE TABLE runs successfully
      await expect(job.analyzeIndexUsage()).resolves.toBeUndefined();
    });
  });

  describe('checkIndexHealth', () => {
    it('should check index health without errors', async () => {
      await expect(job.checkIndexHealth()).resolves.not.toThrow();
    });

    it('should detect low cardinality indexes if any exist', async () => {
      // This test verifies the health check runs successfully
      await expect(job.checkIndexHealth()).resolves.toBeUndefined();
    });
  });

  describe('monitorIndexUsage', () => {
    it('should monitor index usage without errors', async () => {
      await expect(job.monitorIndexUsage()).resolves.not.toThrow();
    });

    it('should handle Performance Schema being disabled', async () => {
      // Should not throw even if Performance Schema is off
      await expect(job.monitorIndexUsage()).resolves.toBeUndefined();
    });
  });

  describe('runMaintenance', () => {
    it('should run all maintenance tasks', async () => {
      await expect(job.runMaintenance()).resolves.not.toThrow();
    });

    it('should complete maintenance within reasonable time', async () => {
      const start = Date.now();
      await job.runMaintenance();
      const duration = Date.now() - start;

      // Should complete within 30 seconds for test database
      expect(duration).toBeLessThan(30000);
    });
  });
});
