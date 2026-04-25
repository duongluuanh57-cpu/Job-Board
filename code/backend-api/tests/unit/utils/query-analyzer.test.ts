/**
 * Query Analyzer Tests - Phase 1, Task 1.2
 */

import { describe, it, expect } from 'vitest';
import type { ExplainRow } from '../../../src/utils/query-analyzer.js';
import { QueryAnalyzer } from '../../../src/utils/query-analyzer.js';

describe('QueryAnalyzer', () => {
  const analyzer = new QueryAnalyzer();

  describe('analyzeExplainOutput', () => {
    it('should detect full table scan', () => {
      const explain: ExplainRow[] = [
        {
          id: 1,
          select_type: 'SIMPLE',
          table: 'jobs',
          partitions: null,
          type: 'ALL',
          possible_keys: null,
          key: null,
          key_len: null,
          ref: null,
          rows: 50000,
          filtered: 100,
          Extra: null,
        } as ExplainRow,
      ];

      const analysis = analyzer.analyzeExplainOutput(explain);

      expect(analysis.score).toBe('critical');
      expect(analysis.warnings).toContain('Full table scan on `jobs` (rows scanned: ~50000)');
      expect(analysis.suggestions.length).toBeGreaterThan(0);
    });

    it('should detect filesort', () => {
      const explain: ExplainRow[] = [
        {
          id: 1,
          select_type: 'SIMPLE',
          table: 'jobs',
          partitions: null,
          type: 'ref',
          possible_keys: 'idx_status',
          key: 'idx_status',
          key_len: '50',
          ref: 'const',
          rows: 1000,
          filtered: 100,
          Extra: 'Using filesort',
        } as ExplainRow,
      ];

      const analysis = analyzer.analyzeExplainOutput(explain);

      expect(analysis.score).toBe('warning');
      expect(analysis.warnings.some(w => w.includes('Filesort'))).toBe(true);
      expect(analysis.suggestions.some(s => s.includes('ORDER BY'))).toBe(true);
    });

    it('should detect temporary table', () => {
      const explain: ExplainRow[] = [
        {
          id: 1,
          select_type: 'SIMPLE',
          table: 'jobs',
          partitions: null,
          type: 'ref',
          possible_keys: 'idx_status',
          key: 'idx_status',
          key_len: '50',
          ref: 'const',
          rows: 500,
          filtered: 100,
          Extra: 'Using temporary',
        } as ExplainRow,
      ];

      const analysis = analyzer.analyzeExplainOutput(explain);

      expect(analysis.warnings.some(w => w.includes('Temporary table'))).toBe(true);
      expect(analysis.suggestions.some(s => s.includes('GROUP BY'))).toBe(true);
    });

    it('should return good score for optimized query', () => {
      const explain: ExplainRow[] = [
        {
          id: 1,
          select_type: 'SIMPLE',
          table: 'jobs',
          partitions: null,
          type: 'ref',
          possible_keys: 'idx_status_published',
          key: 'idx_status_published',
          key_len: '50',
          ref: 'const',
          rows: 20,
          filtered: 100,
          Extra: 'Using index',
        } as ExplainRow,
      ];

      const analysis = analyzer.analyzeExplainOutput(explain);

      expect(analysis.score).toBe('good');
      expect(analysis.warnings.length).toBe(0);
      expect(analysis.suggestions.length).toBe(0);
    });

    it('should detect large row scan', () => {
      const explain: ExplainRow[] = [
        {
          id: 1,
          select_type: 'SIMPLE',
          table: 'search_history',
          partitions: null,
          type: 'range',
          possible_keys: 'idx_user_id',
          key: 'idx_user_id',
          key_len: '8',
          ref: null,
          rows: 15000,
          filtered: 100,
          Extra: null,
        } as ExplainRow,
      ];

      const analysis = analyzer.analyzeExplainOutput(explain);

      expect(analysis.warnings.some(w => w.includes('Large row scan'))).toBe(true);
      expect(analysis.suggestions.some(s => s.includes('WHERE clause'))).toBe(true);
    });

    it('should detect no index used', () => {
      const explain: ExplainRow[] = [
        {
          id: 1,
          select_type: 'SIMPLE',
          table: 'jobs',
          partitions: null,
          type: 'range',
          possible_keys: null,
          key: null,
          key_len: null,
          ref: null,
          rows: 100,
          filtered: 100,
          Extra: null,
        } as ExplainRow,
      ];

      const analysis = analyzer.analyzeExplainOutput(explain);

      expect(analysis.warnings.some(w => w.includes('No index used'))).toBe(true);
    });
  });
});
