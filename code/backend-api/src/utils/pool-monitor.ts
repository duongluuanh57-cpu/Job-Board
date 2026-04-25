/**
 * Database Connection Pool Monitor
 * Tracks pool metrics for performance monitoring
 */

import type { Pool } from 'mysql2/promise';
import { logger } from './logger.js';

export interface PoolMetrics {
  totalConnections: number;
  activeConnections: number;
  idleConnections: number;
  queuedRequests: number;
  timestamp: Date;
}

export class PoolMonitor {
  private metrics: Map<string, PoolMetrics[]> = new Map();
  private maxHistorySize = 100; // Keep last 100 metrics

  /**
   * Capture current pool metrics
   */
  captureMetrics(poolName: string, pool: Pool): PoolMetrics {
    // Access pool internals (mysql2 specific)
    const poolInternal = pool as any;
    
    const metrics: PoolMetrics = {
      totalConnections: poolInternal._allConnections?.length || 0,
      activeConnections: poolInternal._acquiringConnections?.length || 0,
      idleConnections: poolInternal._freeConnections?.length || 0,
      queuedRequests: poolInternal._connectionQueue?.length || 0,
      timestamp: new Date(),
    };

    // Store metrics history
    if (!this.metrics.has(poolName)) {
      this.metrics.set(poolName, []);
    }
    
    const history = this.metrics.get(poolName)!;
    history.push(metrics);
    
    // Keep only recent metrics
    if (history.length > this.maxHistorySize) {
      history.shift();
    }

    return metrics;
  }

  /**
   * Get current metrics for a pool
   */
  getCurrentMetrics(poolName: string): PoolMetrics | null {
    const history = this.metrics.get(poolName);
    return history && history.length > 0 ? history[history.length - 1] : null;
  }

  /**
   * Get metrics history for a pool
   */
  getMetricsHistory(poolName: string, limit?: number): PoolMetrics[] {
    const history = this.metrics.get(poolName) || [];
    return limit ? history.slice(-limit) : history;
  }

  /**
   * Calculate average metrics over time
   */
  getAverageMetrics(poolName: string, minutes: number = 5): Partial<PoolMetrics> | null {
    const history = this.metrics.get(poolName);
    if (!history || history.length === 0) return null;

    const cutoffTime = new Date(Date.now() - minutes * 60 * 1000);
    const recentMetrics = history.filter(m => m.timestamp >= cutoffTime);

    if (recentMetrics.length === 0) return null;

    const sum = recentMetrics.reduce(
      (acc, m) => ({
        totalConnections: acc.totalConnections + m.totalConnections,
        activeConnections: acc.activeConnections + m.activeConnections,
        idleConnections: acc.idleConnections + m.idleConnections,
        queuedRequests: acc.queuedRequests + m.queuedRequests,
      }),
      { totalConnections: 0, activeConnections: 0, idleConnections: 0, queuedRequests: 0 }
    );

    const count = recentMetrics.length;
    return {
      totalConnections: Math.round(sum.totalConnections / count),
      activeConnections: Math.round(sum.activeConnections / count),
      idleConnections: Math.round(sum.idleConnections / count),
      queuedRequests: Math.round(sum.queuedRequests / count),
    };
  }

  /**
   * Check if pool is healthy
   */
  isPoolHealthy(poolName: string, thresholds?: {
    maxQueuedRequests?: number;
    minIdleConnections?: number;
  }): boolean {
    const metrics = this.getCurrentMetrics(poolName);
    if (!metrics) return true; // No metrics yet, assume healthy

    const defaults = {
      maxQueuedRequests: 10,
      minIdleConnections: 2,
      ...thresholds,
    };

    if (metrics.queuedRequests > defaults.maxQueuedRequests) {
      logger.warn(`Pool ${poolName} has ${metrics.queuedRequests} queued requests (threshold: ${defaults.maxQueuedRequests})`);
      return false;
    }

    if (metrics.idleConnections < defaults.minIdleConnections) {
      logger.warn(`Pool ${poolName} has only ${metrics.idleConnections} idle connections (threshold: ${defaults.minIdleConnections})`);
      return false;
    }

    return true;
  }

  /**
   * Log current pool status
   */
  logPoolStatus(poolName: string, pool: Pool): void {
    const metrics = this.captureMetrics(poolName, pool);
    logger.info(`Pool ${poolName} status:`, {
      total: metrics.totalConnections,
      active: metrics.activeConnections,
      idle: metrics.idleConnections,
      queued: metrics.queuedRequests,
    });
  }

  /**
   * Get memory usage estimate (rough calculation)
   */
  estimateMemoryUsage(poolName: string): number {
    const metrics = this.getCurrentMetrics(poolName);
    if (!metrics) return 0;

    // Rough estimate: ~1MB per connection
    const bytesPerConnection = 1024 * 1024;
    return metrics.totalConnections * bytesPerConnection;
  }

  /**
   * Clear metrics history
   */
  clearHistory(poolName?: string): void {
    if (poolName) {
      this.metrics.delete(poolName);
    } else {
      this.metrics.clear();
    }
  }
}

// Singleton instance
export const poolMonitor = new PoolMonitor();
