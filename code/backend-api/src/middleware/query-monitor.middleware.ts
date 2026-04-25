/**
 * Query Monitor Middleware - Phase 1, Task 1.3
 * Per-request query count tracking and N+1 detection
 *
 * Integrates with the existing timing middleware and metrics system.
 * Adds X-Query-Count / X-Query-Time headers and logs N+1 suspects.
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import fp from 'fastify-plugin';
import { logger } from '../utils/logger.js';
import { databaseQueryDurationMs } from '../plugins/metrics.js';

// ─── Thresholds ──────────────────────────────────────────────────────────────

/** Queries per request above this → potential N+1 */
const N1_QUERY_THRESHOLD = 10;

/** Single query duration (ms) above this → slow query warning */
const SLOW_QUERY_THRESHOLD_MS = 100;

// ─── Types ───────────────────────────────────────────────────────────────────

export interface QueryStats {
  count: number;
  totalDurationMs: number;
  slowQueries: Array<{ sql: string; durationMs: number }>;
}

// Extend FastifyRequest to carry per-request query stats
declare module 'fastify' {
  interface FastifyRequest {
    queryStats?: QueryStats;
  }
}

// ─── Plugin ──────────────────────────────────────────────────────────────────

async function queryMonitorPlugin(fastify: FastifyInstance): Promise<void> {
  // Initialise queryStats on every incoming request
  fastify.addHook('onRequest', async (req: FastifyRequest) => {
    req.queryStats = {
      count: 0,
      totalDurationMs: 0,
      slowQueries: [],
    };
  });

  // Attach headers and log N+1 suspects before the response is sent
  fastify.addHook('onSend', async (req: FastifyRequest, reply: FastifyReply, payload) => {
    const stats = req.queryStats;
    if (!stats) return payload;

    reply.header('X-Query-Count', stats.count);
    reply.header('X-Query-Time', `${stats.totalDurationMs}ms`);

    // N+1 detection
    if (stats.count > N1_QUERY_THRESHOLD) {
      logger.warn('[QueryMonitor] Potential N+1 query detected', {
        url: req.url,
        method: req.method,
        queryCount: stats.count,
        totalDurationMs: stats.totalDurationMs,
        slowQueries: stats.slowQueries,
      });
    }

    return payload;
  });
}

export default fp(queryMonitorPlugin, { name: 'query-monitor' });

// ─── Helper: record a query from repositories ────────────────────────────────

/**
 * Call this inside trackDatabaseQuery (or any query wrapper) to record
 * per-request stats.  Gracefully no-ops when called outside a request context.
 */
export function recordQueryToRequest(
  req: FastifyRequest | undefined,
  sql: string,
  durationMs: number,
  operation: string,
  table: string
): void {
  // Record to Prometheus (already done in metrics-helpers, but we add the
  // query_type / table labels that the plan requires)
  databaseQueryDurationMs.observe({ query_type: operation, table }, durationMs);

  if (!req?.queryStats) return;

  req.queryStats.count += 1;
  req.queryStats.totalDurationMs += durationMs;

  if (durationMs > SLOW_QUERY_THRESHOLD_MS) {
    req.queryStats.slowQueries.push({ sql, durationMs });

    logger.warn('[QueryMonitor] Slow query detected', {
      sql,
      durationMs,
      url: req.url,
      operation,
      table,
    });
  }
}
