import type { FastifyInstance } from 'fastify';
import fastifyCompress from '@fastify/compress';
import fastifyCaching from '@fastify/caching';

export async function registerPerformance(app: FastifyInstance): Promise<void> {
  // Request/Response Compression (Phase 3.3)
  await app.register(fastifyCompress, {
    global: true,
    encodings: ['gzip', 'deflate', 'br'], // Brotli is preferred for modern browsers
    threshold: 1024, // Only compress responses larger than 1KB
  });

  // Response Caching Strategy (Phase 4.2)
  // Default is private to be safe, but we'll allow routes to override
  await app.register(fastifyCaching, {
    privacy: 'private',
    expiresIn: 300, // 5 minutes default
    serverExpiresIn: 600, // Hint for intermediate caches/CDNs (10 mins)
  });

  // Add a hook to support 'public' caching for specific routes
  app.addHook('onSend', async (request, reply) => {
    // If the route is a public listing (e.g., /api/v1/jobs), we allow public caching
    if (request.url.startsWith('/api/v1/jobs') && request.method === 'GET') {
      reply.header('Cache-Control', 'public, max-age=300, s-maxage=600');
    }
  });
}
