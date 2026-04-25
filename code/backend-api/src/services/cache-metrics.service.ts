import { 
  cacheHitsTotal, 
  cacheMissesTotal, 
  cacheOperationsTotal, 
  cacheOperationDuration, 
  cacheOperationDurationMs,
  cacheErrorsTotal 
} from '../plugins/metrics.js';
import { ExtendedRequest } from '../types/fastify.js';

export class CacheMetricsService {
  private static instance: CacheMetricsService;
  
  private constructor() {}

  public static getInstance(): CacheMetricsService {
    if (!CacheMetricsService.instance) {
      CacheMetricsService.instance = new CacheMetricsService();
    }
    return CacheMetricsService.instance;
  }

  public recordHit(layer: 'L1' | 'L2', key: string): void {
    const prefix = this.getPrefix(key);
    cacheHitsTotal.inc({ layer, prefix });
  }

  public recordMiss(key: string): void {
    const prefix = this.getPrefix(key);
    cacheMissesTotal.inc({ prefix });
  }

  public recordOperation(operation: string, key: string): void {
    const prefix = this.getPrefix(key);
    cacheOperationsTotal.inc({ operation, prefix });
  }

  /**
   * Records cache operation latency and updates request timings
   */
  public recordLatency(operation: string, key: string, durationInSeconds: number, request?: ExtendedRequest): void {
    const prefix = this.getPrefix(key);
    cacheOperationDuration.observe({ operation, prefix }, durationInSeconds);
    
    const durationMs = durationInSeconds * 1000;
    cacheOperationDurationMs.observe({ operation, hit: 'unknown' }, durationMs);

    // Also update request timings for Server-Timing header
    const timings = request?.timings;
    if (timings) {
      timings.cacheDuration += durationMs;
    }
  }

  public recordError(operation: string, key: string): void {
    const prefix = this.getPrefix(key);
    cacheErrorsTotal.inc({ operation, prefix });
  }

  public async getHitRate(prefix: string): Promise<number> {
    const hitsMetric = await cacheHitsTotal.get();
    const missesMetric = await cacheMissesTotal.get();

    const hits = hitsMetric.values
      .filter(v => v.labels.prefix === prefix)
      .reduce((sum, v) => sum + v.value, 0);
    
    const misses = missesMetric.values
      .filter(v => v.labels.prefix === prefix)
      .reduce((sum, v) => sum + v.value, 0);

    const total = hits + misses;
    return total === 0 ? 0 : hits / total;
  }

  public async analyzeHitRates(): Promise<Record<string, number>> {
    const hitsMetric = await cacheHitsTotal.get();
    const prefixes = [...new Set(hitsMetric.values.map(v => v.labels.prefix as string))];
    const report: Record<string, number> = {};

    for (const prefix of prefixes) {
      report[prefix] = await this.getHitRate(prefix);
    }

    return report;
  }

  private getPrefix(key: string): string {
    return key.split(':')[0] || 'unknown';
  }
}

export const cacheMetricsService = CacheMetricsService.getInstance();
