import { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { logger } from '../utils/logger.js';
import { latencyMetricsService } from '../services/latency-metrics.service.js';
import { tracingService } from '../services/tracing.service.js';
import { ExtendedRequest } from '../types/fastify.js';
import { findBudget, LatencyBudget } from '../config/latency-budgets.js';
import { latencyBudgetViolations } from '../plugins/metrics.js';

/**
 * Timing Plugin
 * Tracks request duration and adds Server-Timing headers
 */
async function timingPlugin(fastify: FastifyInstance) {
  // onRequest hook to start timing
  fastify.addHook('onRequest', (async (req: ExtendedRequest, _reply: any) => {
    req.hrStartTime = process.hrtime.bigint();
    req.timings = {
      start: Date.now(),
      dbDuration: 0,
      cacheDuration: 0,
      externalDuration: 0
    };

    // Start distributed trace
    const rootSpanId = tracingService.startTrace(req, `${req.method} ${req.routeOptions.url || req.url}`);
    req.rootSpanId = rootSpanId;
  }) as any);

  // onSend hook to add headers
  fastify.addHook('onSend', (async (req: ExtendedRequest, reply: any, payload: any) => {
    if (!req.hrStartTime || !req.timings) return payload;

    const endTime = process.hrtime.bigint();
    const durationMs = Number(endTime - req.hrStartTime) / 1_000_000;
    const durationFixed = durationMs.toFixed(2);

    // Add timing headers
    reply.header('X-Response-Time', `${durationFixed}ms`);
    
    // Generate Server-Timing header
    const serverTiming = generateServerTiming(req.timings, durationMs);
    reply.header('Server-Timing', serverTiming);

    // Add Trace ID header
    reply.header('X-Trace-Id', req.traceId);

    // Record metrics
    latencyMetricsService.recordRequest(
      req.method,
      req.url,
      reply.statusCode,
      durationMs
    );

    // End root span
    if (req.rootSpanId) {
      tracingService.endSpan(req.rootSpanId, {
        'http.status_code': reply.statusCode,
        'http.latency': durationFixed
      });
    }

    // Log slow requests (> 1000ms)
    if (durationMs > 1000) {
      logger.warn(`Slow request detected: ${req.method} ${req.url} took ${durationFixed}ms`, {
        method: req.method,
        url: req.url,
        latency: durationFixed,
        statusCode: reply.statusCode,
        timings: req.timings
      });
    }

    // Check Latency Budgets
    const route = req.routeOptions.url || req.url;
    const budget = findBudget(route, req.method);
    checkLatencyBudget(req, durationMs, budget);

    return payload;
  }) as any);
}

/**
 * Checks latency against defined budgets and records violations
 */
function checkLatencyBudget(req: ExtendedRequest, durationMs: number, budget: LatencyBudget): void {
  const route = req.routeOptions.url || req.url;
  const method = req.method;
  const labels = { method, route };

  if (durationMs > budget.p99) {
    latencyBudgetViolations.inc({ ...labels, budget_type: 'p99' });
    logger.warn('Latency Budget Breach: P99', { traceId: req.traceId, durationMs, budget: budget.p99, route });
  } else if (durationMs > budget.p95) {
    latencyBudgetViolations.inc({ ...labels, budget_type: 'p95' });
    logger.warn('Latency Budget Breach: P95', { traceId: req.traceId, durationMs, budget: budget.p95, route });
  } else if (durationMs > budget.p50) {
    latencyBudgetViolations.inc({ ...labels, budget_type: 'p50' });
    // Log as info for p50 breaches to avoid noise
    logger.info('Latency Budget Breach: P50', { traceId: req.traceId, durationMs, budget: budget.p50, route });
  }
}

/**
 * Generates Server-Timing header string
 */
function generateServerTiming(timings: ExtendedRequest['timings'], totalDuration: number): string {
  const parts: string[] = [];
  if (!timings) return '';

  if (timings.dbDuration > 0) {
    parts.push(`db;dur=${timings.dbDuration.toFixed(2)}`);
  }

  if (timings.cacheDuration > 0) {
    parts.push(`cache;dur=${timings.cacheDuration.toFixed(2)}`);
  }

  if (timings.externalDuration > 0) {
    parts.push(`external;dur=${timings.externalDuration.toFixed(2)}`);
  }

  parts.push(`total;dur=${totalDuration.toFixed(2)}`);

  return parts.join(', ');
}

export default fp(timingPlugin, {
  name: 'timing',
});
