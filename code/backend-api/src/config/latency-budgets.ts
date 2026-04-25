/**
 * Latency Budget definition
 */
export interface LatencyBudget {
  route: string;
  method: string;
  p50: number;  // Target P50 latency in ms
  p95: number;  // Target P95 latency in ms
  p99: number;  // Target P99 latency in ms
}

/**
 * Global and route-specific latency budgets
 */
export const latencyBudgets: LatencyBudget[] = [
  // Health checks - must be very fast
  {
    route: '/health',
    method: 'GET',
    p50: 5,
    p95: 15,
    p99: 50
  },
  {
    route: '/health/full',
    method: 'GET',
    p50: 20,
    p95: 50,
    p99: 200
  },
  
  // Jobs API - Core endpoints
  {
    route: '/api/v1/jobs',
    method: 'GET',
    p50: 50,
    p95: 150,
    p99: 500
  },
  {
    route: '/api/v1/jobs/:id',
    method: 'GET',
    p50: 30,
    p95: 100,
    p99: 300
  },
  {
    route: '/api/v1/jobs',
    method: 'POST',
    p50: 100,
    p95: 300,
    p99: 1000
  },

  // Auth API
  {
    route: '/api/v1/auth/login',
    method: 'POST',
    p50: 150,
    p95: 400,
    p99: 1200
  },

  // Notifications
  {
    route: '/api/v1/notifications',
    method: 'GET',
    p50: 40,
    p95: 120,
    p99: 400
  }
];

/**
 * Default budget for undefined routes
 */
export const defaultBudget: LatencyBudget = {
  route: 'default',
  method: 'ALL',
  p50: 100,
  p95: 300,
  p99: 1000
};

/**
 * Finds a budget for a given route and method
 */
export function findBudget(route: string, method: string): LatencyBudget {
  const budget = latencyBudgets.find(
    (b) => (b.route === route || route.startsWith(b.route)) && (b.method === 'ALL' || b.method === method)
  );
  return budget || defaultBudget;
}
