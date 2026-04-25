/**
 * Query Metrics Service - Phase 4, Task 4.2
 * 
 * Enhanced query metrics collection and dashboard functionality.
 * Provides detailed metrics for Prometheus and Grafana integration.
 */

import { Histogram, Counter, Gauge, register } from 'prom-client';
import { logger } from '../utils/logger.js';

export interface QueryMetrics {
  duration: number;
  queryType: string;
  table: string;
  success: boolean;
  rowsAffected?: number;
  errorType?: string;
}

export interface SlowQueryInfo {
  sql: string;
  duration: number;
  queryType: string;
  table: string;
  timestamp: Date;
  stackTrace?: string;
}

export class QueryMetricsService {
  private queryDuration: Histogram<string>;
  private queryCount: Counter<string>;
  private slowQueries: Counter<string>;
  private queryErrors: Counter<string>;
  private activeConnections: Gauge<string>;
  private queryQueueSize: Gauge<string>;
  private slowQueryLog: SlowQueryInfo[] = [];
  private readonly maxSlowQueryLog = 1000;

  constructor() {
    // Query duration histogram with detailed buckets
    this.queryDuration = new Histogram({
      name: 'db_query_duration_seconds',
      help: 'Database query duration in seconds',
      labelNames: ['query_type', 'table', 'success'],
      buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
    });

    // Query count counter
    this.queryCount = new Counter({
      name: 'db_queries_total',
      help: 'Total number of database queries',
      labelNames: ['query_type', 'table', 'success'],
    });

    // Slow queries counter (> 1s)
    this.slowQueries = new Counter({
      name: 'db_slow_queries_total',
      help: 'Total number of slow database queries (> 1s)',
      labelNames: ['query_type', 'table'],
    });

    // Query errors counter
    this.queryErrors = new Counter({
      name: 'db_query_errors_total',
      help: 'Total number of database query errors',
      labelNames: ['query_type', 'table', 'error_type'],
    });

    // Active database connections gauge
    this.activeConnections = new Gauge({
      name: 'db_active_connections',
      help: 'Number of active database connections',
      labelNames: ['pool_type'], // reader, writer
    });

    // Query queue size gauge
    this.queryQueueSize = new Gauge({
      name: 'db_query_queue_size',
      help: 'Number of queries waiting in queue',
      labelNames: ['pool_type'],
    });

    // Register cleanup on process exit
    process.on('SIGTERM', () => this.cleanup());
    process.on('SIGINT', () => this.cleanup());
  }

  /**
   * Record query execution metrics
   */
  recordQuery(metrics: QueryMetrics): void {
    const { duration, queryType, table, success, rowsAffected, errorType } = metrics;
    const durationSeconds = duration / 1000;
    const successLabel = success ? 'true' : 'false';

    // Record duration
    this.queryDuration
      .labels({ query_type: queryType, table, success: successLabel })
      .observe(durationSeconds);

    // Record count
    this.queryCount
      .labels({ query_type: queryType, table, success: successLabel })
      .inc();

    // Record slow queries (> 1s)
    if (durationSeconds > 1) {
      this.slowQueries
        .labels({ query_type: queryType, table })
        .inc();

      // Add to slow query log
      this.addSlowQuery({
        sql: `${queryType} query on ${table}`,
        duration,
        queryType,
        table,
        timestamp: new Date(),
        stackTrace: this.captureStackTrace(),
      });

      logger.warn('Slow query detected', {
        queryType,
        table,
        duration: `${duration}ms`,
        rowsAffected,
      });
    }

    // Record errors
    if (!success && errorType) {
      this.queryErrors
        .labels({ query_type: queryType, table, error_type: errorType })
        .inc();

      logger.error('Query error recorded', {
        queryType,
        table,
        errorType,
        duration: `${duration}ms`,
      });
    }

    // Log performance warnings
    if (success) {
      if (durationSeconds > 0.5) {
        logger.warn('Performance warning: Query took longer than 500ms', {
          queryType,
          table,
          duration: `${duration}ms`,
          rowsAffected,
        });
      }
    }
  }

  /**
   * Update connection pool metrics
   */
  updateConnectionMetrics(poolType: 'reader' | 'writer', activeConnections: number, queueSize: number): void {
    this.activeConnections.labels({ pool_type: poolType }).set(activeConnections);
    this.queryQueueSize.labels({ pool_type: poolType }).set(queueSize);
  }

  /**
   * Get slow query log
   */
  getSlowQueries(limit: number = 50): SlowQueryInfo[] {
    return this.slowQueryLog
      .slice(-limit)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * Get query performance summary
   */
  async getPerformanceSummary(): Promise<{
    totalQueries: number;
    slowQueries: number;
    errorRate: number;
    avgDuration: number;
    p95Duration: number;
    p99Duration: number;
  }> {
    try {
      // Get metrics from Prometheus registry
      const metrics = await register.metrics();
      
      // Parse metrics (simplified - in real implementation, use proper Prometheus client)
      const totalQueries = this.getTotalQueriesFromMetrics(metrics);
      const slowQueries = this.getSlowQueriesFromMetrics(metrics);
      const errors = this.getErrorsFromMetrics(metrics);
      
      const errorRate = totalQueries > 0 ? (errors / totalQueries) * 100 : 0;
      
      // Calculate percentiles from histogram (simplified)
      const { avgDuration, p95Duration, p99Duration } = this.calculateDurationPercentiles();

      return {
        totalQueries,
        slowQueries,
        errorRate: Math.round(errorRate * 100) / 100,
        avgDuration: Math.round(avgDuration * 100) / 100,
        p95Duration: Math.round(p95Duration * 100) / 100,
        p99Duration: Math.round(p99Duration * 100) / 100,
      };
    } catch (error) {
      logger.error('Failed to get performance summary', { error });
      return {
        totalQueries: 0,
        slowQueries: 0,
        errorRate: 0,
        avgDuration: 0,
        p95Duration: 0,
        p99Duration: 0,
      };
    }
  }

  /**
   * Get top slow queries by table
   */
  getTopSlowQueriesByTable(limit: number = 10): Array<{
    table: string;
    queryType: string;
    count: number;
    avgDuration: number;
    maxDuration: number;
  }> {
    const tableStats = new Map<string, {
      queryType: string;
      durations: number[];
    }>();

    // Aggregate slow queries by table
    this.slowQueryLog.forEach(query => {
      const key = `${query.table}:${query.queryType}`;
      if (!tableStats.has(key)) {
        tableStats.set(key, {
          queryType: query.queryType,
          durations: [],
        });
      }
      tableStats.get(key)!.durations.push(query.duration);
    });

    // Calculate statistics and sort
    const results = Array.from(tableStats.entries())
      .map(([key, stats]) => {
        const [table] = key.split(':');
        const durations = stats.durations;
        const avgDuration = durations.reduce((sum, d) => sum + d, 0) / durations.length;
        const maxDuration = Math.max(...durations);

        return {
          table,
          queryType: stats.queryType,
          count: durations.length,
          avgDuration: Math.round(avgDuration * 100) / 100,
          maxDuration: Math.round(maxDuration * 100) / 100,
        };
      })
      .sort((a, b) => b.avgDuration - a.avgDuration)
      .slice(0, limit);

    return results;
  }

  /**
   * Clear slow query log
   */
  clearSlowQueryLog(): void {
    this.slowQueryLog = [];
    logger.info('Slow query log cleared');
  }

  /**
   * Get metrics for Grafana dashboard
   */
  getGrafanaMetrics(): {
    queryDurationHistogram: string;
    queryCountCounter: string;
    slowQueriesCounter: string;
    queryErrorsCounter: string;
    activeConnectionsGauge: string;
    queryQueueSizeGauge: string;
  } {
    return {
      queryDurationHistogram: 'db_query_duration_seconds',
      queryCountCounter: 'db_queries_total',
      slowQueriesCounter: 'db_slow_queries_total',
      queryErrorsCounter: 'db_query_errors_total',
      activeConnectionsGauge: 'db_active_connections',
      queryQueueSizeGauge: 'db_query_queue_size',
    };
  }

  /**
   * Private helper methods
   */
  private addSlowQuery(query: SlowQueryInfo): void {
    this.slowQueryLog.push(query);
    
    // Keep log size under limit
    if (this.slowQueryLog.length > this.maxSlowQueryLog) {
      this.slowQueryLog = this.slowQueryLog.slice(-this.maxSlowQueryLog);
    }
  }

  private captureStackTrace(): string {
    const stack = new Error().stack;
    return stack ? stack.split('\n').slice(2, 8).join('\n') : '';
  }

  private getTotalQueriesFromMetrics(metrics: string): number {
    // Simplified metric parsing - in real implementation, use proper Prometheus client
    const match = metrics.match(/db_queries_total\s+(\d+)/);
    return match ? parseInt(match[1], 10) : 0;
  }

  private getSlowQueriesFromMetrics(metrics: string): number {
    const match = metrics.match(/db_slow_queries_total\s+(\d+)/);
    return match ? parseInt(match[1], 10) : 0;
  }

  private getErrorsFromMetrics(metrics: string): number {
    const match = metrics.match(/db_query_errors_total\s+(\d+)/);
    return match ? parseInt(match[1], 10) : 0;
  }

  private calculateDurationPercentiles(): {
    avgDuration: number;
    p95Duration: number;
    p99Duration: number;
  } {
    if (this.slowQueryLog.length === 0) {
      return { avgDuration: 0, p95Duration: 0, p99Duration: 0 };
    }

    const durations = this.slowQueryLog
      .map(q => q.duration)
      .sort((a, b) => a - b);

    const avgDuration = durations.reduce((sum, d) => sum + d, 0) / durations.length;
    const p95Index = Math.floor(durations.length * 0.95);
    const p99Index = Math.floor(durations.length * 0.99);

    return {
      avgDuration,
      p95Duration: durations[p95Index] || 0,
      p99Duration: durations[p99Index] || 0,
    };
  }

  private cleanup(): void {
    logger.info('Cleaning up query metrics service');
    this.clearSlowQueryLog();
  }
}

// Export singleton instance
export const queryMetricsService = new QueryMetricsService();