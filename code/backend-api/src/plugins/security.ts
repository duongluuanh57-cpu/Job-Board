import type { FastifyInstance, FastifyRequest } from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import fastifyRateLimit from '@fastify/rate-limit';
import { env } from '../config/env.js';

export async function registerSecurity(app: FastifyInstance): Promise<void> {
  // CORS
  await app.register(fastifyCors, {
    origin: env.CORS_ORIGIN,
    credentials: true,
  });

  // Security headers
  await app.register(fastifyHelmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
      },
    },
  });

  // Rate limiting - Advanced (Per-User and Role-based)
  await app.register(fastifyRateLimit, {
    max: (request: FastifyRequest & { user?: { role?: string; userId?: number } }) => {
      const user = request.user;
      if (user?.role === 'admin') return 5000;
      if (user?.role === 'employer') return 1000;
      if (user?.role === 'user') return 500;
      return env.RATE_LIMIT_MAX || 100; // default for anonymous
    },
    keyGenerator: (request: FastifyRequest & { user?: { role?: string; userId?: number } }) => {
      const user = request.user;
      return user?.userId ? `user:${user.userId}` : request.ip;
    },
    timeWindow: env.RATE_LIMIT_TIME_WINDOW || '1 minute',
    errorResponseBuilder: () => ({
      statusCode: 429,
      error: 'Too Many Requests',
      message: 'Bạn thao tác quá nhanh, vui lòng thử lại sau',
      code: 'RATE_LIMIT_EXCEEDED',
    }),
  });
}
