import { register } from '../plugins/metrics.js';
import client from 'prom-client';

/**
 * Latency Metrics Service
 * Wraps Prometheus metrics for latency tracking and analysis
 */
export class LatencyMetricsService {
  private static instance: LatencyMetricsService;

  private constructor() {}

  public static getInstance(): LatencyMetricsService {
    if (!LatencyMetricsService.instance) {
      LatencyMetricsService.instance = new LatencyMetricsService();
    }
    return LatencyMetricsService.instance;
  }

  /**
   * Records an HTTP request duration
   */
  public recordRequest(method: string, route: string, statusCode: number, durationMs: number): void {
    const normalizedRoute = this.normalizeRoute(route);
    
    // Using the metrics defined in metrics.ts via the global registry
    const histogram = register.getSingleMetric('http_request_duration_ms') as client.Histogram;
    const counter = register.getSingleMetric('http_requests_total') as client.Counter;

    if (histogram) {
      histogram.observe(
        { method, route: normalizedRoute, status_code: statusCode.toString() },
        durationMs
      );
    }

    if (counter) {
      counter.inc({ method, route: normalizedRoute, status_code: statusCode.toString() });
    }
  }

  /**
   * Normalizes routes by replacing IDs with placeholders
   * e.g., /api/v1/jobs/123 -> /api/v1/jobs/:id
   */
  private normalizeRoute(route: string): string {
    return route
      .replace(/\/\d+/g, '/:id')
      .split('?')[0] || '/';
  }

  /**
   * Gets latency statistics for a specific route
   * Note: This calculates approximate stats from the local histogram
   */
  public async getLatencyStats(_route: string): Promise<{
    p50: number;
    p95: number;
    p99: number;
    avg: number;
  }> {
    const histogram = register.getSingleMetric('http_request_duration_seconds') as client.Histogram;
    if (!histogram) {
      return { p50: 0, p95: 0, p99: 0, avg: 0 };
    }

    // In a real Prometheus setup, this would be queried from Prometheus.
    // For local reporting, we return dummy/placeholder data or implement local percentile estimation.
    return {
      p50: 0,
      p95: 0,
      p99: 0,
      avg: 0
    };
  }
}

export const latencyMetricsService = LatencyMetricsService.getInstance();
