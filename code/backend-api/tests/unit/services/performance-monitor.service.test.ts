import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { performanceMonitorService } from '../../../src/services/performance-monitor.service';

describe('PerformanceMonitorService', () => {
  beforeAll(async () => {
    // Ensure performance schema is enabled
    const isEnabled = await performanceMonitorService.ensurePerformanceSchemaEnabled();
    if (!isEnabled) {
      console.warn('Performance Schema is not enabled. Some tests may be skipped.');
    }
  });

  describe('getSlowQueries', () => {
    it('should return slow queries', async () => {
      const slowQueries = await performanceMonitorService.getSlowQueries(5);
      
      expect(Array.isArray(slowQueries)).toBe(true);
      // May be empty if no slow queries
      if (slowQueries.length > 0) {
        expect(slowQueries[0]).toHaveProperty('digestText');
        expect(slowQueries[0]).toHaveProperty('avgSec');
      }
    });

    it('should respect limit parameter', async () => {
      const limit = 3;
      const slowQueries = await performanceMonitorService.getSlowQueries(limit);
      
      expect(slowQueries.length).toBeLessThanOrEqual(limit);
    });
  });

  describe('getTableIOStats', () => {
    it('should return table I/O statistics', async () => {
      const tableIO = await performanceMonitorService.getTableIOStats(10);
      
      expect(Array.isArray(tableIO)).toBe(true);
      if (tableIO.length > 0) {
        expect(tableIO[0]).toHaveProperty('objectSchema');
        expect(tableIO[0]).toHaveProperty('objectName');
        expect(tableIO[0]).toHaveProperty('countRead');
      }
    });
  });

  describe('getIndexUsage', () => {
    it('should return index usage statistics', async () => {
      const indexUsage = await performanceMonitorService.getIndexUsage(10);
      
      expect(Array.isArray(indexUsage)).toBe(true);
      if (indexUsage.length > 0) {
        expect(indexUsage[0]).toHaveProperty('tableName');
        expect(indexUsage[0]).toHaveProperty('indexName');
        expect(indexUsage[0]).toHaveProperty('countRead');
      }
    });
  });

  describe('getUnusedIndexes', () => {
    it('should return unused indexes', async () => {
      const unusedIndexes = await performanceMonitorService.getUnusedIndexes();
      
      expect(Array.isArray(unusedIndexes)).toBe(true);
      // Unused indexes may or may not exist
    });
  });

  describe('getPerformanceReport', () => {
    it('should return comprehensive performance report', async () => {
      const report = await performanceMonitorService.getPerformanceReport();
      
      expect(report).toHaveProperty('slowQueries');
      expect(report).toHaveProperty('tableIO');
      expect(report).toHaveProperty('indexUsage');
      expect(report).toHaveProperty('unusedIndexes');
      
      expect(Array.isArray(report.slowQueries)).toBe(true);
      expect(Array.isArray(report.tableIO)).toBe(true);
      expect(Array.isArray(report.indexUsage)).toBe(true);
      expect(Array.isArray(report.unusedIndexes)).toBe(true);
    });
  });

  describe('ensurePerformanceSchemaEnabled', () => {
    it('should check if performance schema is enabled', async () => {
      const isEnabled = await performanceMonitorService.ensurePerformanceSchemaEnabled();
      
      expect(typeof isEnabled).toBe('boolean');
    });
  });
});
