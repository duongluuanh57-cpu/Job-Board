/**
 * Query Analyzer - Phase 1, Task 1.2
 * EXPLAIN helper for analyzing query execution plans
 */

import type { RowDataPacket } from 'mysql2/promise';
import { getReader } from '../config/database.js';
import { logger } from './logger.js';

export interface ExplainRow extends RowDataPacket {
  id: number;
  select_type: string;
  table: string | null;
  partitions: string | null;
  type: string | null;
  possible_keys: string | null;
  key: string | null;
  key_len: string | null;
  ref: string | null;
  rows: number | null;
  filtered: number | null;
  Extra: string | null;
}

export interface ExplainAnalysis {
  warnings: string[];
  suggestions: string[];
  score: 'good' | 'warning' | 'critical';
}

export class QueryAnalyzer {
  /**
   * Run EXPLAIN on a SQL query
   */
  async explainQuery(sql: string, params: (string | number | boolean | null)[] = []): Promise<ExplainRow[]> {
    const [rows] = await getReader().execute<ExplainRow[]>(`EXPLAIN ${sql}`, params);
    return rows;
  }

  /**
   * Run EXPLAIN ANALYZE (MySQL 8.0.18+) — returns actual execution stats
   */
  async explainAnalyze(sql: string, params: (string | number | boolean | null)[] = []): Promise<string> {
    const [rows] = await getReader().execute<RowDataPacket[]>(`EXPLAIN ANALYZE ${sql}`, params);
    // EXPLAIN ANALYZE returns a single row with EXPLAIN column
    const firstRow = rows[0] as RowDataPacket & { EXPLAIN?: string };
    return firstRow?.EXPLAIN ?? JSON.stringify(rows[0]);
  }

  /**
   * Analyze EXPLAIN output and return warnings + suggestions
   */
  analyzeExplainOutput(explain: ExplainRow[]): ExplainAnalysis {
    const warnings: string[] = [];
    const suggestions: string[] = [];

    for (const row of explain) {
      const table = row.table ?? 'unknown';

      // Full table scan — worst case
      if (row.type === 'ALL') {
        warnings.push(`Full table scan on \`${table}\` (rows scanned: ~${row.rows ?? '?'})`);
        suggestions.push(`Add an index on \`${table}\` for columns used in WHERE/JOIN`);
      }

      // Index scan but not optimal
      if (row.type === 'index') {
        warnings.push(`Full index scan on \`${table}\` — reads entire index`);
        suggestions.push(`Consider a more selective composite index for \`${table}\``);
      }

      // Filesort — ORDER BY cannot use index
      if (row.Extra?.includes('Using filesort')) {
        warnings.push(`Filesort on \`${table}\` — ORDER BY cannot use an index`);
        suggestions.push(`Add an index matching the ORDER BY columns on \`${table}\``);
      }

      // Temporary table — GROUP BY / DISTINCT overhead
      if (row.Extra?.includes('Using temporary')) {
        warnings.push(`Temporary table created for \`${table}\``);
        suggestions.push(`Optimize GROUP BY or DISTINCT on \`${table}\` with a covering index`);
      }

      // Large row estimate
      if (row.rows !== null && row.rows > 10_000) {
        warnings.push(`Large row scan: ~${row.rows} rows on \`${table}\``);
        suggestions.push(`Add a WHERE clause or index to reduce rows scanned on \`${table}\``);
      }

      // No index used at all
      if (!row.key && row.type !== 'system' && row.type !== 'const') {
        warnings.push(`No index used on \`${table}\` (type: ${row.type ?? 'unknown'})`);
        suggestions.push(`Review query predicates for \`${table}\` and add appropriate index`);
      }
    }

    const score: ExplainAnalysis['score'] =
      warnings.length === 0 ? 'good' :
      warnings.some(w => w.includes('Full table scan')) ? 'critical' :
      'warning';

    return { warnings, suggestions, score };
  }

  /**
   * Convenience: explain + analyze in one call, logs results
   */
  async analyzeQuery(
    label: string,
    sql: string,
    params: (string | number | boolean | null)[] = []
  ): Promise<ExplainAnalysis> {
    try {
      const explain = await this.explainQuery(sql, params);
      const analysis = this.analyzeExplainOutput(explain);

      if (analysis.score === 'critical') {
        logger.warn(`[QueryAnalyzer] CRITICAL — ${label}`, {
          warnings: analysis.warnings,
          suggestions: analysis.suggestions,
        });
      } else if (analysis.score === 'warning') {
        logger.warn(`[QueryAnalyzer] WARNING — ${label}`, {
          warnings: analysis.warnings,
          suggestions: analysis.suggestions,
        });
      } else {
        logger.debug(`[QueryAnalyzer] OK — ${label}`);
      }

      return analysis;
    } catch (error) {
      logger.error(`[QueryAnalyzer] Failed to analyze query: ${label}`, error);
      return { warnings: [], suggestions: [], score: 'good' };
    }
  }
}

export const queryAnalyzer = new QueryAnalyzer();
