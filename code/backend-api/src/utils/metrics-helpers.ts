import {
  databaseQueryDuration,
  databaseQueryDurationMs,
  databaseConnectionsActive,
} from '../plugins/metrics.js';
import { ExtendedRequest } from '../types/fastify.js';
import { recordQueryToRequest } from '../middleware/query-monitor.middleware.js';

/**
 * Track database query duration.
 * Also feeds per-request query stats for N+1 detection (Phase 1, Task 1.3).
 */
export async function trackDatabaseQuery<T>(
  operation: string,
  table: string,
  queryFn: () => Promise<T>,
  request?: ExtendedRequest,
  sql = ''
): Promise<T> {
  const timings = request?.timings;
  const start = Date.now();

  const end = databaseQueryDuration.startTimer({ operation, table });
  try {
    return await queryFn();
  } finally {
    const durationMs = Date.now() - start;
    end();
    databaseQueryDurationMs.observe({ query_type: operation, table }, durationMs);
    if (timings) {
      timings.dbDuration += durationMs;
    }
    // Feed per-request query monitor (N+1 detection + slow query logging)
    recordQueryToRequest(request, sql, durationMs, operation, table);
  }
}

/**
 * Update database connection gauge
 */
export function updateDatabaseConnections(count: number): void {
  databaseConnectionsActive.set(count);
}

// Re-export for convenience
export { recordQueryToRequest } from '../middleware/query-monitor.middleware.js';
