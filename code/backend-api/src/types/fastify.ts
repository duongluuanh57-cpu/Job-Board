import { FastifyRequest } from 'fastify';
import { JWTPayload } from '../middleware/auth.js';

export interface RequestTimings {
  start: number;
  dbDuration: number;
  cacheDuration: number;
  externalDuration: number;
  dbStart?: number;
  dbEnd?: number;
  cacheStart?: number;
  cacheEnd?: number;
  externalStart?: number;
  externalEnd?: number;
}

/**
 * Extended FastifyRequest to include performance and tracing properties
 */
export interface ExtendedRequest extends FastifyRequest {
  hrStartTime?: bigint;
  timings?: RequestTimings;
  traceId?: string;
  spanId?: string;
  rootSpanId?: string;
  user?: JWTPayload;
}
