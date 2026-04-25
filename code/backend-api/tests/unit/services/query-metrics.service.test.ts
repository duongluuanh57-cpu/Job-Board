/**
 * Query Metrics Service Unit Tests - Phase 4
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { QueryMetricsService } from '../../../src/services/query-metrics.service.js';
import { register } from 'prom-client';

describe('QueryMetricsService', () => {
  let service: QueryMetricsService;

  beforeEach(() => {
    // Clear Prometheus registry to avoid conflicts
    register.clear();
    service = new QueryMetricsService();
  });

  afterEach(() => {
    if (service) {
      service.clearSlowQueryLog();
    }
    register.clear();
  });

  describe('recordQuery', () => {
    it('should record successful query metrics', () => {
      const metrics = {
        duration: 50,
        queryType: 'SELECT',
        table: 'users',
        success: true,
        rowsAffected: 10,
      };

      expect(() => service.recordQuery(metrics)).not.toThrow();
    });

    it('should record failed query metrics', () => {
      const metrics = {
        duration: 100,
        queryType: 'INSERT',
        table: 'jobs',
        success: false,
        errorType: 'DUPLICATE_ENTRY',
      };

      expect(() => service.recordQuery(metrics)).not.toThrow();
    });

    it('should detect and log slow queries', () => {
      const slowMetrics = {
        duration: 1500, // 1.5 seconds
        queryType: 'SELECT',
        table: 'applications',
        success: true,
      };

      service.recordQuery(slowMetrics);
      
      const slowQueries = service.getSlowQueries(10);
      expect(slowQueries.length).toBe(1);
      expect(slowQueries[0].duration).toBe(1500);
      expect(slowQueries[0].table).toBe('applications');
    });

    it('should not log fast queries as slow', () => {
      const fastMetrics = {
        duration: 50, // 50ms
        queryType: 'SELECT',
        table: 'users',
        success: true,
      };

      service.recordQuery(fastMetrics);
      
      const slowQueries = service.getSlowQueries(10);
      expect(slowQueries.length).toBe(0);
    });
  });

  describe('updateConnectionMetrics', () => {
    it('should update reader pool metrics', () => {
      expect(() => {
        service.updateConnectionMetrics('reader', 5, 2);
      }).not.toThrow();
    });

    it('should update writer pool metrics', () => {
      expect(() => {
        service.updateConnectionMetrics('writer', 3, 0);
      }).not.toThrow();
    });
  });

  describe('getSlowQueries', () => {
    it('should return empty array when no slow queries', () => {
      const slowQueries = service.getSlowQueries();
      expect(slowQueries).toEqual([]);
    });

    it('should return slow queries in descending order by timestamp', () => {
      // Add multiple slow queries
      service.recordQuery({
        duration: 1100,
        queryType: 'SELECT',
        table: 'jobs',
        success: true,
      });

      service.recordQuery({
        duration: 1200,
        queryType: 'UPDATE',
        table: 'users',
        success: true,
      });

      const slowQueries = service.getSlowQueries();
      expect(slowQueries.length).toBe(2);
      expect(slowQueries[0].timestamp.getTime()).toBeGreaterThanOrEqual(
        slowQueries[1].timestamp.getTime()
      );
    });

    it('should respect limit parameter', () => {
      // Add 3 slow queries
      for (let i = 0; i < 3; i++) {
        service.recordQuery({
          duration: 1100 + i * 100,
          queryType: 'SELECT',
          table: `table${i}`,
          success: true,
        });
      }

      const slowQueries = service.getSlowQueries(2);
      expect(slowQueries.length).toBe(2);
    });
  });

  describe('getPerformanceSummary', () => {
    it('should return performance summary', async () => {
      const summary = await service.getPerformanceSummary();
      
      expect(summary).toHaveProperty('totalQueries');
      expect(summary).toHaveProperty('slowQueries');
      expect(summary).toHaveProperty('errorRate');
      expect(summary).toHaveProperty('avgDuration');
      expect(summary).toHaveProperty('p95Duration');
      expect(summary).toHaveProperty('p99Duration');
      
      expect(typeof summary.totalQueries).toBe('number');
      expect(typeof summary.errorRate).toBe('number');
    });
  });

  describe('getTopSlowQueriesByTable', () => {
    it('should return empty array when no slow queries', () => {
      const topQueries = service.getTopSlowQueriesByTable();
      expect(topQueries).toEqual([]);
    });

    it('should aggregate slow queries by table', () => {
      // Add slow queries for same table
      service.recordQuery({
        duration: 1100,
        queryType: 'SELECT',
        table: 'jobs',
        success: true,
      });

      service.recordQuery({
        duration: 1300,
        queryType: 'SELECT',
        table: 'jobs',
        success: true,
      });

      service.recordQuery({
        duration: 1500,
        queryType: 'UPDATE',
        table: 'users',
        success: true,
      });

      const topQueries = service.getTopSlowQueriesByTable();
      expect(topQueries.length).toBe(2);
      
      const jobsQuery = topQueries.find(q => q.table === 'jobs');
      expect(jobsQuery).toBeDefined();
      expect(jobsQuery!.count).toBe(2);
      expect(jobsQuery!.avgDuration).toBe(1200); // (1100 + 1300) / 2
      expect(jobsQuery!.maxDuration).toBe(1300);
    });

    it('should sort by average duration descending', () => {
      service.recordQuery({
        duration: 1100,
        queryType: 'SELECT',
        table: 'jobs',
        success: true,
      });

      service.recordQuery({
        duration: 1500,
        queryType: 'SELECT',
        table: 'users',
        success: true,
      });

      const topQueries = service.getTopSlowQueriesByTable();
      expect(topQueries[0].table).toBe('users'); // Higher avg duration
      expect(topQueries[1].table).toBe('jobs');
    });
  });

  describe('clearSlowQueryLog', () => {
    it('should clear all slow queries', () => {
      // Add slow query
      service.recordQuery({
        duration: 1100,
        queryType: 'SELECT',
        table: 'jobs',
        success: true,
      });

      expect(service.getSlowQueries().length).toBe(1);
      
      service.clearSlowQueryLog();
      
      expect(service.getSlowQueries().length).toBe(0);
    });
  });

  describe('getGrafanaMetrics', () => {
    it('should return Grafana metric names', () => {
      const metrics = service.getGrafanaMetrics();
      
      expect(metrics).toHaveProperty('queryDurationHistogram');
      expect(metrics).toHaveProperty('queryCountCounter');
      expect(metrics).toHaveProperty('slowQueriesCounter');
      expect(metrics).toHaveProperty('queryErrorsCounter');
      expect(metrics).toHaveProperty('activeConnectionsGauge');
      expect(metrics).toHaveProperty('queryQueueSizeGauge');
      
      expect(metrics.queryDurationHistogram).toBe('db_query_duration_seconds');
      expect(metrics.queryCountCounter).toBe('db_queries_total');
    });
  });
});