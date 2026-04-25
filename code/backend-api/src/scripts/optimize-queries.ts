/**
 * Automated Query Optimization Script - Phase 4, Task 4.3
 * 
 * Analyzes slow queries and provides optimization suggestions.
 * Generates automated reports and recommendations.
 */

import { getReader } from '../config/database.js';
import { logger } from '../utils/logger.js';
import type { Pool } from 'mysql2/promise';

export interface OptimizationSuggestion {
  type: 'index' | 'query_rewrite' | 'schema_change' | 'configuration';
  priority: 'high' | 'medium' | 'low';
  table: string;
  issue: string;
  suggestion: string;
  estimatedImpact: string;
  sqlExample?: string;
}

export interface SlowQueryAnalysis {
  query: string;
  executionCount: number;
  avgDuration: number;
  maxDuration: number;
  totalTime: number;
  suggestions: OptimizationSuggestion[];
}

export interface OptimizationReport {
  timestamp: Date;
  totalSlowQueries: number;
  totalOptimizationOpportunities: number;
  topSlowQueries: SlowQueryAnalysis[];
  indexSuggestions: OptimizationSuggestion[];
  configurationSuggestions: OptimizationSuggestion[];
  summary: {
    criticalIssues: number;
    mediumIssues: number;
    lowIssues: number;
    estimatedPerformanceGain: string;
  };
}

export class QueryOptimizer {
  private readerPool: Pool;

  constructor() {
    this.readerPool = getReader();
  }

  /**
   * Generate comprehensive optimization report
   */
  async generateOptimizationReport(): Promise<OptimizationReport> {
    logger.info('Starting query optimization analysis...');

    const [
      slowQueries,
      indexSuggestions,
      configSuggestions,
    ] = await Promise.all([
      this.analyzeSlowQueries(),
      this.generateIndexSuggestions(),
      this.generateConfigurationSuggestions(),
    ]);

    const allSuggestions = [
      ...slowQueries.flatMap(q => q.suggestions),
      ...indexSuggestions,
      ...configSuggestions,
    ];

    const summary = this.generateSummary(allSuggestions);

    const report: OptimizationReport = {
      timestamp: new Date(),
      totalSlowQueries: slowQueries.length,
      totalOptimizationOpportunities: allSuggestions.length,
      topSlowQueries: slowQueries.slice(0, 10),
      indexSuggestions,
      configurationSuggestions: configSuggestions,
      summary,
    };

    logger.info('Query optimization analysis completed', {
      slowQueries: slowQueries.length,
      suggestions: allSuggestions.length,
      criticalIssues: summary.criticalIssues,
    });

    return report;
  }

  /**
   * Analyze slow queries from Performance Schema
   */
  async analyzeSlowQueries(): Promise<SlowQueryAnalysis[]> {
    try {
      const [rows] = await this.readerPool.execute<any[]>(`
        SELECT
          DIGEST_TEXT as query_text,
          COUNT_STAR as execution_count,
          AVG_TIMER_WAIT / 1000000000000 as avg_duration_sec,
          MAX_TIMER_WAIT / 1000000000000 as max_duration_sec,
          SUM_TIMER_WAIT / 1000000000000 as total_time_sec,
          SUM_ROWS_EXAMINED as total_rows_examined,
          SUM_ROWS_SENT as total_rows_sent,
          SUM_CREATED_TMP_TABLES as tmp_tables_created,
          SUM_SORT_ROWS as sort_rows
        FROM performance_schema.events_statements_summary_by_digest
        WHERE DIGEST_TEXT IS NOT NULL
          AND DIGEST_TEXT NOT LIKE '%performance_schema%'
          AND DIGEST_TEXT NOT LIKE '%information_schema%'
          AND AVG_TIMER_WAIT / 1000000000000 > 0.1
        ORDER BY SUM_TIMER_WAIT DESC
        LIMIT 20
      `);

      const analyses: SlowQueryAnalysis[] = [];

      for (const row of rows) {
        const suggestions = await this.analyzeQueryForOptimization(row);
        
        analyses.push({
          query: row.query_text,
          executionCount: row.execution_count,
          avgDuration: Math.round(row.avg_duration_sec * 1000) / 1000,
          maxDuration: Math.round(row.max_duration_sec * 1000) / 1000,
          totalTime: Math.round(row.total_time_sec * 1000) / 1000,
          suggestions,
        });
      }

      return analyses;
    } catch (error) {
      logger.warn('Could not analyze slow queries from Performance Schema', { error });
      
      // Fallback to slow query log analysis
      return this.analyzeSlowQueryLog();
    }
  }

  /**
   * Generate index suggestions based on query patterns
   */
  async generateIndexSuggestions(): Promise<OptimizationSuggestion[]> {
    const suggestions: OptimizationSuggestion[] = [];

    try {
      // Find tables with missing indexes on frequently queried columns
      const [missingIndexes] = await this.readerPool.execute<any[]>(`
        SELECT 
          table_name,
          column_name,
          COUNT(*) as usage_count
        FROM information_schema.statistics s
        RIGHT JOIN information_schema.columns c ON s.table_name = c.table_name 
          AND s.column_name = c.column_name
        WHERE c.table_schema = DATABASE()
          AND s.index_name IS NULL
          AND c.column_name IN ('created_at', 'updated_at', 'status', 'user_id', 'company_id', 'job_id')
        GROUP BY table_name, column_name
        ORDER BY usage_count DESC
        LIMIT 10
      `);

      for (const row of missingIndexes) {
        suggestions.push({
          type: 'index',
          priority: 'high',
          table: row.table_name,
          issue: `Missing index on frequently queried column: ${row.column_name}`,
          suggestion: `Add index on ${row.table_name}.${row.column_name}`,
          estimatedImpact: 'High - Could improve query performance by 50-90%',
          sqlExample: `CREATE INDEX idx_${row.table_name}_${row.column_name} ON ${row.table_name}(${row.column_name});`,
        });
      }

      // Find unused indexes
      const [unusedIndexes] = await this.readerPool.execute<any[]>(`
        SELECT 
          s.table_name,
          s.index_name,
          s.column_name
        FROM information_schema.statistics s
        LEFT JOIN performance_schema.table_io_waits_summary_by_index_usage u
          ON s.table_schema = u.object_schema 
          AND s.table_name = u.object_name 
          AND s.index_name = u.index_name
        WHERE s.table_schema = DATABASE()
          AND s.index_name != 'PRIMARY'
          AND (u.count_read IS NULL OR u.count_read = 0)
        GROUP BY s.table_name, s.index_name
        LIMIT 5
      `);

      for (const row of unusedIndexes) {
        suggestions.push({
          type: 'index',
          priority: 'medium',
          table: row.table_name,
          issue: `Unused index: ${row.index_name}`,
          suggestion: `Consider dropping unused index ${row.index_name}`,
          estimatedImpact: 'Medium - Reduces storage overhead and improves write performance',
          sqlExample: `DROP INDEX ${row.index_name} ON ${row.table_name};`,
        });
      }

      // Suggest composite indexes for common query patterns
      const compositeIndexSuggestions = await this.suggestCompositeIndexes();
      suggestions.push(...compositeIndexSuggestions);

    } catch (error) {
      logger.warn('Could not generate index suggestions', { error });
    }

    return suggestions;
  }

  /**
   * Generate configuration optimization suggestions
   */
  async generateConfigurationSuggestions(): Promise<OptimizationSuggestion[]> {
    const suggestions: OptimizationSuggestion[] = [];

    try {
      // Check key MySQL configuration parameters
      const [config] = await this.readerPool.execute<any[]>(`
        SELECT variable_name, variable_value
        FROM performance_schema.global_variables
        WHERE variable_name IN (
          'innodb_buffer_pool_size',
          'query_cache_size',
          'max_connections',
          'innodb_log_file_size',
          'tmp_table_size',
          'max_heap_table_size'
        )
      `);

      const configMap = new Map(config.map((row: any) => [row.variable_name, row.variable_value]));

      // Check buffer pool size
      const bufferPoolSize = parseInt(configMap.get('innodb_buffer_pool_size') || '0');
      if (bufferPoolSize < 1073741824) { // Less than 1GB
        suggestions.push({
          type: 'configuration',
          priority: 'high',
          table: 'system',
          issue: 'InnoDB buffer pool size is too small',
          suggestion: 'Increase innodb_buffer_pool_size to at least 70% of available RAM',
          estimatedImpact: 'High - Significantly improves read performance',
        });
      }

      // Check max connections
      const maxConnections = parseInt(configMap.get('max_connections') || '0');
      if (maxConnections > 1000) {
        suggestions.push({
          type: 'configuration',
          priority: 'medium',
          table: 'system',
          issue: 'Max connections set too high',
          suggestion: 'Consider reducing max_connections and using connection pooling',
          estimatedImpact: 'Medium - Reduces memory usage and improves stability',
        });
      }

      // Check temporary table sizes
      const tmpTableSize = parseInt(configMap.get('tmp_table_size') || '0');
      const maxHeapTableSize = parseInt(configMap.get('max_heap_table_size') || '0');
      if (tmpTableSize !== maxHeapTableSize) {
        suggestions.push({
          type: 'configuration',
          priority: 'low',
          table: 'system',
          issue: 'tmp_table_size and max_heap_table_size are not equal',
          suggestion: 'Set tmp_table_size = max_heap_table_size for optimal temporary table handling',
          estimatedImpact: 'Low - Improves temporary table performance',
        });
      }

    } catch (error) {
      logger.warn('Could not generate configuration suggestions', { error });
    }

    return suggestions;
  }

  /**
   * Suggest composite indexes based on query patterns
   */
  private async suggestCompositeIndexes(): Promise<OptimizationSuggestion[]> {
    const suggestions: OptimizationSuggestion[] = [];

    // Common patterns for job board application
    const compositePatterns = [
      {
        table: 'jobs',
        columns: ['status', 'created_at'],
        reason: 'Common filtering by status with date ordering',
      },
      {
        table: 'jobs',
        columns: ['company_id', 'status'],
        reason: 'Company job listings with status filtering',
      },
      {
        table: 'applications',
        columns: ['user_id', 'status'],
        reason: 'User applications with status filtering',
      },
      {
        table: 'applications',
        columns: ['job_id', 'created_at'],
        reason: 'Job applications with date ordering',
      },
    ];

    for (const pattern of compositePatterns) {
      // Check if composite index already exists
      const [existing] = await this.readerPool.execute<any[]>(`
        SELECT COUNT(*) as count
        FROM information_schema.statistics
        WHERE table_schema = DATABASE()
          AND table_name = ?
          AND column_name IN (${pattern.columns.map(() => '?').join(',')})
        GROUP BY index_name
        HAVING COUNT(*) = ?
      `, [pattern.table, ...pattern.columns, pattern.columns.length]);

      if (existing.length === 0) {
        const indexName = `idx_${pattern.table}_${pattern.columns.join('_')}`;
        suggestions.push({
          type: 'index',
          priority: 'medium',
          table: pattern.table,
          issue: `Missing composite index for common query pattern`,
          suggestion: `Add composite index on ${pattern.columns.join(', ')}`,
          estimatedImpact: 'Medium - Improves performance for filtered queries',
          sqlExample: `CREATE INDEX ${indexName} ON ${pattern.table}(${pattern.columns.join(', ')});`,
        });
      }
    }

    return suggestions;
  }

  /**
   * Analyze individual query for optimization opportunities
   */
  private async analyzeQueryForOptimization(queryRow: any): Promise<OptimizationSuggestion[]> {
    const suggestions: OptimizationSuggestion[] = [];

    // High execution count with slow average time
    if (queryRow.execution_count > 100 && queryRow.avg_duration_sec > 0.5) {
      suggestions.push({
        type: 'query_rewrite',
        priority: 'high',
        table: 'multiple',
        issue: 'Frequently executed slow query',
        suggestion: 'Consider query optimization, indexing, or caching',
        estimatedImpact: 'High - Affects many requests',
      });
    }

    // High number of examined rows vs sent rows
    const examineToSentRatio = queryRow.total_rows_examined / Math.max(queryRow.total_rows_sent, 1);
    if (examineToSentRatio > 100) {
      suggestions.push({
        type: 'index',
        priority: 'high',
        table: 'unknown',
        issue: 'Query examines too many rows relative to results',
        suggestion: 'Add appropriate indexes to reduce row examination',
        estimatedImpact: 'High - Reduces I/O and improves performance',
      });
    }

    // Temporary tables created
    if (queryRow.tmp_tables_created > 0) {
      suggestions.push({
        type: 'query_rewrite',
        priority: 'medium',
        table: 'unknown',
        issue: 'Query creates temporary tables',
        suggestion: 'Optimize query to avoid temporary table creation',
        estimatedImpact: 'Medium - Reduces memory usage and improves performance',
      });
    }

    // Sorting operations
    if (queryRow.sort_rows > 0) {
      suggestions.push({
        type: 'index',
        priority: 'medium',
        table: 'unknown',
        issue: 'Query requires sorting',
        suggestion: 'Add index to support ORDER BY clause',
        estimatedImpact: 'Medium - Eliminates filesort operations',
      });
    }

    return suggestions;
  }

  /**
   * Fallback: Analyze slow query log file
   */
  private async analyzeSlowQueryLog(): Promise<SlowQueryAnalysis[]> {
    // This would parse the MySQL slow query log file
    // For now, return empty array as fallback
    logger.info('Using slow query log analysis (Performance Schema not available)');
    return [];
  }

  /**
   * Generate optimization summary
   */
  private generateSummary(suggestions: OptimizationSuggestion[]): OptimizationReport['summary'] {
    const criticalIssues = suggestions.filter(s => s.priority === 'high').length;
    const mediumIssues = suggestions.filter(s => s.priority === 'medium').length;
    const lowIssues = suggestions.filter(s => s.priority === 'low').length;

    let estimatedGain = 'Low';
    if (criticalIssues > 3) {
      estimatedGain = 'Very High (50-80% improvement possible)';
    } else if (criticalIssues > 0) {
      estimatedGain = 'High (20-50% improvement possible)';
    } else if (mediumIssues > 5) {
      estimatedGain = 'Medium (10-20% improvement possible)';
    }

    return {
      criticalIssues,
      mediumIssues,
      lowIssues,
      estimatedPerformanceGain: estimatedGain,
    };
  }

  /**
   * Print optimization report to console
   */
  printOptimizationReport(report: OptimizationReport): void {
    console.log('\n' + '='.repeat(80));
    console.log('📊 QUERY OPTIMIZATION REPORT');
    console.log('='.repeat(80));
    console.log(`Generated: ${report.timestamp.toISOString()}`);
    console.log(`Total Slow Queries: ${report.totalSlowQueries}`);
    console.log(`Optimization Opportunities: ${report.totalOptimizationOpportunities}`);
    console.log(`Estimated Performance Gain: ${report.summary.estimatedPerformanceGain}`);
    
    console.log('\n🚨 PRIORITY ISSUES:');
    console.log(`  Critical: ${report.summary.criticalIssues}`);
    console.log(`  Medium: ${report.summary.mediumIssues}`);
    console.log(`  Low: ${report.summary.lowIssues}`);

    if (report.topSlowQueries.length > 0) {
      console.log('\n⏱️  TOP SLOW QUERIES:');
      report.topSlowQueries.slice(0, 5).forEach((query, index) => {
        console.log(`\n${index + 1}. Avg: ${query.avgDuration}s, Max: ${query.maxDuration}s, Count: ${query.executionCount}`);
        console.log(`   Query: ${query.query.substring(0, 100)}...`);
        if (query.suggestions.length > 0) {
          console.log(`   💡 ${query.suggestions[0].suggestion}`);
        }
      });
    }

    if (report.indexSuggestions.length > 0) {
      console.log('\n📈 INDEX SUGGESTIONS:');
      report.indexSuggestions.slice(0, 5).forEach((suggestion, index) => {
        console.log(`\n${index + 1}. [${suggestion.priority.toUpperCase()}] ${suggestion.table}`);
        console.log(`   Issue: ${suggestion.issue}`);
        console.log(`   💡 ${suggestion.suggestion}`);
        if (suggestion.sqlExample) {
          console.log(`   SQL: ${suggestion.sqlExample}`);
        }
      });
    }

    console.log('\n' + '='.repeat(80));
  }
}

// CLI execution
if (import.meta.url === `file://${process.argv[1]}`) {
  const optimizer = new QueryOptimizer();
  
  optimizer.generateOptimizationReport()
    .then(report => {
      optimizer.printOptimizationReport(report);
      process.exit(0);
    })
    .catch(error => {
      logger.error('Query optimization failed', { error });
      process.exit(1);
    });
}

export const queryOptimizer = new QueryOptimizer();