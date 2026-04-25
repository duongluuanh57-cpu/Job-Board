/**
 * Query Optimizer Script Unit Tests - Phase 4
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { QueryOptimizer } from '../../../src/scripts/optimize-queries.js';
import type { OptimizationSuggestion } from '../../../src/scripts/optimize-queries.js';

const { mockReaderExecute } = vi.hoisted(() => ({
  mockReaderExecute: vi.fn(),
}));

// Mock database connections
vi.mock('../../../src/config/database.js', () => ({
  getReader: vi.fn(() => ({
    execute: mockReaderExecute,
  })),
  getWriter: vi.fn(() => ({
    execute: vi.fn(),
  })),
}));

describe('QueryOptimizer', () => {
  let optimizer: QueryOptimizer;

  beforeEach(() => {
    mockReaderExecute.mockReset();
    optimizer = new QueryOptimizer();
  });

  describe('generateOptimizationReport', () => {
    it('should generate comprehensive optimization report', async () => {
      // Mock Performance Schema data
      mockReaderExecute
        .mockResolvedValueOnce([[]]) // slow queries
        .mockResolvedValueOnce([[]]) // missing indexes
        .mockResolvedValueOnce([[]]) // unused indexes
        .mockResolvedValueOnce([[]]) // composite index check
        .mockResolvedValueOnce([[
          { variable_name: 'innodb_buffer_pool_size', variable_value: '134217728' }, // 128MB - too small
          { variable_name: 'max_connections', variable_value: '1500' }, // too high
        ]]);

      const report = await optimizer.generateOptimizationReport();

      expect(report).toHaveProperty('timestamp');
      expect(report).toHaveProperty('totalSlowQueries');
      expect(report).toHaveProperty('totalOptimizationOpportunities');
      expect(report).toHaveProperty('topSlowQueries');
      expect(report).toHaveProperty('indexSuggestions');
      expect(report).toHaveProperty('configurationSuggestions');
      expect(report).toHaveProperty('summary');

      expect(Array.isArray(report.topSlowQueries)).toBe(true);
      expect(Array.isArray(report.indexSuggestions)).toBe(true);
      expect(Array.isArray(report.configurationSuggestions)).toBe(true);
      
      expect(report.summary).toHaveProperty('criticalIssues');
      expect(report.summary).toHaveProperty('mediumIssues');
      expect(report.summary).toHaveProperty('lowIssues');
      expect(report.summary).toHaveProperty('estimatedPerformanceGain');
    });

    it('should handle database errors gracefully', async () => {
      mockReaderExecute.mockRejectedValue(new Error('Database connection failed'));

      const report = await optimizer.generateOptimizationReport();

      expect(report).toHaveProperty('timestamp');
      expect(report.totalSlowQueries).toBe(0);
      expect(report.topSlowQueries).toEqual([]);
    });
  });

  describe('analyzeSlowQueries', () => {
    it('should analyze slow queries from Performance Schema', async () => {
      const mockSlowQueries = [
        {
          query_text: 'SELECT * FROM jobs WHERE status = ?',
          execution_count: 150,
          avg_duration_sec: 0.8,
          max_duration_sec: 2.1,
          total_time_sec: 120,
          total_rows_examined: 15000,
          total_rows_sent: 50,
          tmp_tables_created: 0,
          sort_rows: 0,
        },
        {
          query_text: 'SELECT * FROM applications WHERE user_id = ?',
          execution_count: 80,
          avg_duration_sec: 0.3,
          max_duration_sec: 1.2,
          total_time_sec: 24,
          total_rows_examined: 5000,
          total_rows_sent: 20,
          tmp_tables_created: 1,
          sort_rows: 100,
        },
      ];

      mockReaderExecute.mockResolvedValueOnce([mockSlowQueries]);

      const analyses = await optimizer.analyzeSlowQueries();

      expect(analyses.length).toBe(2);
      expect(analyses[0].query).toBe('SELECT * FROM jobs WHERE status = ?');
      expect(analyses[0].executionCount).toBe(150);
      expect(analyses[0].avgDuration).toBe(0.8);
      expect(analyses[0].suggestions.length).toBeGreaterThan(0);
    });

    it('should fallback to slow query log when Performance Schema unavailable', async () => {
      mockReaderExecute.mockRejectedValue(new Error('Performance Schema not enabled'));

      const analyses = await optimizer.analyzeSlowQueries();

      expect(Array.isArray(analyses)).toBe(true);
      // Should return empty array as fallback
      expect(analyses.length).toBe(0);
    });
  });

  describe('generateIndexSuggestions', () => {
    it('should suggest indexes for missing columns', async () => {
      const mockMissingIndexes = [
        { table_name: 'jobs', column_name: 'status', usage_count: 5 },
        { table_name: 'applications', column_name: 'user_id', usage_count: 3 },
      ];

      mockReaderExecute
        .mockResolvedValueOnce([mockMissingIndexes]) // missing indexes
        .mockResolvedValueOnce([[]]) // unused indexes
        .mockResolvedValueOnce([[]]) // composite index check 1
        .mockResolvedValueOnce([[]]) // composite index check 2
        .mockResolvedValueOnce([[]]) // composite index check 3
        .mockResolvedValueOnce([]); // composite index check 4

      const suggestions = await optimizer.generateIndexSuggestions();

      expect(suggestions.length).toBeGreaterThan(0);
      
      const statusIndexSuggestion = suggestions.find(s => 
        s.table === 'jobs' && s.suggestion.includes('status')
      );
      expect(statusIndexSuggestion).toBeDefined();
      expect(statusIndexSuggestion!.type).toBe('index');
      expect(statusIndexSuggestion!.priority).toBe('high');
      expect(statusIndexSuggestion!.sqlExample).toContain('CREATE INDEX');
    });

    it('should suggest dropping unused indexes', async () => {
      const mockUnusedIndexes = [
        { table_name: 'jobs', index_name: 'idx_old_column', column_name: 'old_column' },
      ];

      mockReaderExecute
        .mockResolvedValueOnce([[]]) // missing indexes
        .mockResolvedValueOnce([mockUnusedIndexes]) // unused indexes
        .mockResolvedValueOnce([[]]) // composite index checks
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      const suggestions = await optimizer.generateIndexSuggestions();

      const dropIndexSuggestion = suggestions.find(s => 
        s.suggestion.includes('dropping unused index')
      );
      expect(dropIndexSuggestion).toBeDefined();
      expect(dropIndexSuggestion!.type).toBe('index');
      expect(dropIndexSuggestion!.priority).toBe('medium');
      expect(dropIndexSuggestion!.sqlExample).toContain('DROP INDEX');
    });

    it('should suggest composite indexes for common patterns', async () => {
      mockReaderExecute
        .mockResolvedValueOnce([[]]) // missing indexes
        .mockResolvedValueOnce([[]]) // unused indexes
        .mockResolvedValueOnce([[]]) // jobs status+created_at check
        .mockResolvedValueOnce([[]]) // jobs company_id+status check
        .mockResolvedValueOnce([[]]) // applications user_id+status check
        .mockResolvedValueOnce([[]]); // applications job_id+created_at check

      const suggestions = await optimizer.generateIndexSuggestions();

      const compositeSuggestions = suggestions.filter(s => 
        s.suggestion.includes('composite index')
      );
      expect(compositeSuggestions.length).toBeGreaterThan(0);
      
      const jobsComposite = compositeSuggestions.find(s => 
        s.table === 'jobs' && s.suggestion.includes('status, created_at')
      );
      expect(jobsComposite).toBeDefined();
    });

    it('should handle database errors gracefully', async () => {
      mockReaderExecute.mockRejectedValue(new Error('Database error'));

      const suggestions = await optimizer.generateIndexSuggestions();

      expect(Array.isArray(suggestions)).toBe(true);
      expect(suggestions.length).toBe(0);
    });
  });

  describe('generateConfigurationSuggestions', () => {
    it('should suggest buffer pool size increase', async () => {
      const mockConfig = [
        { variable_name: 'innodb_buffer_pool_size', variable_value: '134217728' }, // 128MB
        { variable_name: 'max_connections', variable_value: '151' },
        { variable_name: 'tmp_table_size', variable_value: '16777216' },
        { variable_name: 'max_heap_table_size', variable_value: '16777216' },
      ];

      mockReaderExecute.mockResolvedValueOnce([mockConfig]);

      const suggestions = await optimizer.generateConfigurationSuggestions();

      const bufferPoolSuggestion = suggestions.find(s => 
        s.issue.includes('buffer pool size')
      );
      expect(bufferPoolSuggestion).toBeDefined();
      expect(bufferPoolSuggestion!.type).toBe('configuration');
      expect(bufferPoolSuggestion!.priority).toBe('high');
    });

    it('should suggest reducing max connections if too high', async () => {
      const mockConfig = [
        { variable_name: 'innodb_buffer_pool_size', variable_value: '2147483648' }, // 2GB
        { variable_name: 'max_connections', variable_value: '2000' }, // Too high
        { variable_name: 'tmp_table_size', variable_value: '16777216' },
        { variable_name: 'max_heap_table_size', variable_value: '16777216' },
      ];

      mockReaderExecute.mockResolvedValueOnce([mockConfig]);

      const suggestions = await optimizer.generateConfigurationSuggestions();

      const maxConnSuggestion = suggestions.find(s => 
        s.issue.includes('Max connections')
      );
      expect(maxConnSuggestion).toBeDefined();
      expect(maxConnSuggestion!.priority).toBe('medium');
    });

    it('should suggest equalizing tmp table sizes', async () => {
      const mockConfig = [
        { variable_name: 'innodb_buffer_pool_size', variable_value: '2147483648' },
        { variable_name: 'max_connections', variable_value: '151' },
        { variable_name: 'tmp_table_size', variable_value: '16777216' },
        { variable_name: 'max_heap_table_size', variable_value: '33554432' }, // Different
      ];

      mockReaderExecute.mockResolvedValueOnce([mockConfig]);

      const suggestions = await optimizer.generateConfigurationSuggestions();

      const tmpTableSuggestion = suggestions.find(s => 
        s.issue.includes('tmp_table_size and max_heap_table_size')
      );
      expect(tmpTableSuggestion).toBeDefined();
      expect(tmpTableSuggestion!.priority).toBe('low');
    });

    it('should handle database errors gracefully', async () => {
      mockReaderExecute.mockRejectedValue(new Error('Database error'));

      const suggestions = await optimizer.generateConfigurationSuggestions();

      expect(Array.isArray(suggestions)).toBe(true);
      expect(suggestions.length).toBe(0);
    });
  });

  describe('printOptimizationReport', () => {
    it('should print report without errors', () => {
      const mockReport = {
        timestamp: new Date(),
        totalSlowQueries: 5,
        totalOptimizationOpportunities: 8,
        topSlowQueries: [
          {
            query: 'SELECT * FROM jobs WHERE status = ?',
            executionCount: 100,
            avgDuration: 0.8,
            maxDuration: 2.1,
            totalTime: 80,
            suggestions: [
              {
                type: 'index' as const,
                priority: 'high' as const,
                table: 'jobs',
                issue: 'Missing index',
                suggestion: 'Add index on status',
                estimatedImpact: 'High',
              },
            ],
          },
        ],
        indexSuggestions: [
          {
            type: 'index' as const,
            priority: 'high' as const,
            table: 'jobs',
            issue: 'Missing index on status',
            suggestion: 'Add index on jobs.status',
            estimatedImpact: 'High',
            sqlExample: 'CREATE INDEX idx_jobs_status ON jobs(status);',
          },
        ],
        configurationSuggestions: [],
        summary: {
          criticalIssues: 2,
          mediumIssues: 3,
          lowIssues: 3,
          estimatedPerformanceGain: 'High (20-50% improvement possible)',
        },
      };

      // Mock console.log to avoid output during tests
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

      expect(() => {
        optimizer.printOptimizationReport(mockReport);
      }).not.toThrow();

      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });
});
