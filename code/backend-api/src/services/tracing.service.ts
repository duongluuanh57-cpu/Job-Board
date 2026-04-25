import { randomUUID } from 'crypto';
import { logger } from '../utils/logger.js';
import { ExtendedRequest } from '../types/fastify.js';

export interface Span {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  name: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  tags: Record<string, string | number | boolean | undefined>;
}

/**
 * Tracing Service
 * Implements lightweight distributed tracing and span tracking
 */
export class TracingService {
  private static instance: TracingService;
  private spans: Map<string, Span> = new Map();

  private constructor() {}

  public static getInstance(): TracingService {
    if (!TracingService.instance) {
      TracingService.instance = new TracingService();
    }
    return TracingService.instance;
  }

  /**
   * Starts a new trace for a request
   */
  public startTrace(req: ExtendedRequest, name: string): string {
    const traceId = (req.headers['x-trace-id'] as string) || randomUUID();
    const spanId = randomUUID();

    const span: Span = {
      traceId,
      spanId,
      name,
      startTime: Date.now(),
      tags: {
        'http.method': req.method,
        'http.url': req.url,
        'http.route': req.routeOptions.url
      }
    };

    this.spans.set(spanId, span);
    req.traceId = traceId;
    req.spanId = spanId;

    return spanId;
  }

  /**
   * Starts a new child span
   */
  public startSpan(req: ExtendedRequest, name: string, tags: Record<string, string | number | boolean | undefined> = {}): string {
    const traceId = req.traceId;
    const parentSpanId = req.spanId;
    const spanId = randomUUID();

    if (!traceId) return ''; // Cannot start span without a trace

    const span: Span = {
      traceId,
      spanId,
      parentSpanId,
      name,
      startTime: Date.now(),
      tags
    };

    this.spans.set(spanId, span);
    return spanId;
  }

  /**
   * Ends a span and records its duration
   */
  public endSpan(spanId: string, tags: Record<string, string | number | boolean | undefined> = {}): void {
    const span = this.spans.get(spanId);
    if (!span) return;

    span.endTime = Date.now();
    span.duration = span.endTime - span.startTime;
    span.tags = { ...span.tags, ...tags };

    // Export span (log or send to backend)
    this.exportSpan(span);

    // Clean up
    this.spans.delete(spanId);
  }

  /**
   * Exports the span data
   */
  private exportSpan(span: Span): void {
    if (span.duration && span.duration > 100) {
      logger.info(`Slow span detected: ${span.name} took ${span.duration}ms`, {
        traceId: span.traceId,
        spanId: span.spanId,
        name: span.name,
        duration: span.duration,
        tags: span.tags
      });
    } else {
      logger.debug('Span completed', {
        traceId: span.traceId,
        spanId: span.spanId,
        name: span.name,
        duration: span.duration
      });
    }
  }

  /**
   * Gets all active spans for a trace (mostly for debugging)
   */
  public getActiveSpansForTrace(traceId: string): Span[] {
    return Array.from(this.spans.values()).filter(s => s.traceId === traceId);
  }
}

export const tracingService = TracingService.getInstance();
