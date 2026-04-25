import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import fp from 'fastify-plugin';
import client from 'prom-client';

// Create a Registry
export const register = new client.Registry();

// Add default metrics (CPU, memory, etc.)
client.collectDefaultMetrics({ register });

// Custom metrics
export const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 5],
  registers: [register],
});

export const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

export const httpRequestsInProgress = new client.Gauge({
  name: 'http_requests_in_progress',
  help: 'Number of HTTP requests currently in progress',
  labelNames: ['method', 'route'],
  registers: [register],
});

export const databaseQueryDuration = new client.Histogram({
  name: 'database_query_duration_seconds',
  help: 'Duration of database queries in seconds',
  labelNames: ['operation', 'table'],
  buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1],
  registers: [register],
});

export const databaseConnectionsActive = new client.Gauge({
  name: 'database_connections_active',
  help: 'Number of active database connections',
  registers: [register],
});

export const authenticationAttempts = new client.Counter({
  name: 'authentication_attempts_total',
  help: 'Total number of authentication attempts',
  labelNames: ['status', 'type'],
  registers: [register],
});

export const rateLimitHits = new client.Counter({
  name: 'rate_limit_hits_total',
  help: 'Total number of rate limit hits',
  labelNames: ['route'],
  registers: [register],
});

export const errorCount = new client.Counter({
  name: 'errors_total',
  help: 'Total number of errors',
  labelNames: ['type', 'route'],
  registers: [register],
});

// Cache metrics
export const cacheHitsTotal = new client.Counter({
  name: 'cache_hits_total',
  help: 'Total number of cache hits',
  labelNames: ['layer', 'prefix'],
  registers: [register],
});

export const cacheMissesTotal = new client.Counter({
  name: 'cache_misses_total',
  help: 'Total number of cache misses',
  labelNames: ['prefix'],
  registers: [register],
});

export const cacheOperationsTotal = new client.Counter({
  name: 'cache_operations_total',
  help: 'Total number of cache operations',
  labelNames: ['operation', 'prefix'],
  registers: [register],
});

export const cacheOperationDuration = new client.Histogram({
  name: 'cache_operation_duration_seconds',
  help: 'Duration of cache operations in seconds',
  labelNames: ['operation', 'prefix'],
  buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5],
  registers: [register],
});

export const cacheErrorsTotal = new client.Counter({
  name: 'cache_errors_total',
  help: 'Total number of cache errors',
  labelNames: ['operation', 'prefix'],
  registers: [register],
});

// Latency Optimization Plan 1.2 Metrics (MS Based)
export const httpRequestDurationMs = new client.Histogram({
  name: 'http_request_duration_ms',
  help: 'HTTP request duration in milliseconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000],
  registers: [register],
});

export const databaseQueryDurationMs = new client.Histogram({
  name: 'db_query_duration_ms',
  help: 'Database query duration in milliseconds',
  labelNames: ['query_type', 'table'],
  buckets: [1, 5, 10, 25, 50, 100, 250, 500, 1000],
  registers: [register],
});

export const cacheOperationDurationMs = new client.Histogram({
  name: 'cache_operation_duration_ms',
  help: 'Cache operation duration in milliseconds',
  labelNames: ['operation', 'hit'],
  buckets: [0.1, 0.5, 1, 2, 5, 10, 25, 50],
  registers: [register],
});

export const latencyBudgetViolations = new client.Counter({
  name: 'latency_budget_violations_total',
  help: 'Total number of latency budget violations',
  labelNames: ['method', 'route', 'budget_type'],
  registers: [register],
});

// Middleware to track metrics
async function metricsPlugin(fastify: FastifyInstance) {
  // Track request metrics
  fastify.addHook('onRequest', async (request: FastifyRequest & { startTime?: number }, _reply: FastifyReply) => {
    const route = request.routeOptions.url || 'unknown';
    const method = request.method;

    // Increment in-progress requests
    httpRequestsInProgress.inc({ method, route });

    // Store start time
    request.startTime = Date.now();
  });

  fastify.addHook('onResponse', async (request: FastifyRequest & { startTime?: number }, reply: FastifyReply) => {
    const route = request.routeOptions.url || 'unknown';
    const method = request.method;
    const statusCode = reply.statusCode.toString();

    // Decrement in-progress requests
    httpRequestsInProgress.dec({ method, route });

    // Calculate duration
    const duration = (Date.now() - (request.startTime || Date.now())) / 1000;

    // Record metrics
    httpRequestDuration.observe({ method, route, status_code: statusCode }, duration);
    httpRequestsTotal.inc({ method, route, status_code: statusCode });

    // Track errors
    if (reply.statusCode >= 400) {
      const errorType = reply.statusCode >= 500 ? 'server_error' : 'client_error';
      errorCount.inc({ type: errorType, route });
    }
  });

  // Metrics endpoint
  fastify.get('/metrics', async (_request, reply) => {
    reply.header('Content-Type', register.contentType);
    return register.metrics();
  });
}

export default fp(metricsPlugin, {
  name: 'metrics',
});
