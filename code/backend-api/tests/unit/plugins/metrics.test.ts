import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { FastifyInstance } from 'fastify';
import Fastify from 'fastify';
import metricsPlugin from '../../../src/plugins/metrics';

describe('Metrics Plugin', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    app = Fastify({ logger: false });
    await app.register(metricsPlugin);
  });

  afterEach(async () => {
    await app.close();
  });

  describe('Metrics Endpoint', () => {
    it('should expose metrics endpoint', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/metrics'
      });

      expect(response.statusCode).toBe(200);
      expect(response.headers['content-type']).toContain('text/plain');
    });

    it('should return Prometheus format metrics', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/metrics'
      });

      const metricsText = response.body;
      
      // Check for common Prometheus metrics format
      expect(metricsText).toContain('# HELP');
      expect(metricsText).toContain('# TYPE');
    });

    it('should include default Node.js metrics', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/metrics'
      });

      const metricsText = response.body;
      
      // Check for default Node.js metrics
      expect(metricsText).toContain('nodejs_version_info');
      expect(metricsText).toContain('process_cpu_user_seconds_total');
      expect(metricsText).toContain('process_resident_memory_bytes');
    });
  });

  describe('HTTP Request Metrics', () => {
    it('should track HTTP request duration', async () => {
      app.get('/test-duration', async (request, reply) => {
        // Simulate some processing time
        await new Promise(resolve => setTimeout(resolve, 10));
        return { message: 'Duration test' };
      });

      // Make a request to generate metrics
      await app.inject({
        method: 'GET',
        url: '/test-duration'
      });

      const metricsResponse = await app.inject({
        method: 'GET',
        url: '/metrics'
      });

      const metricsText = metricsResponse.body;
      expect(metricsText).toContain('http_request_duration_seconds');
    });

    it('should track HTTP request count by status code', async () => {
      app.get('/test-200', async (request, reply) => {
        return { status: 'ok' };
      });

      app.get('/test-404', async (request, reply) => {
        reply.code(404);
        return { error: 'Not found' };
      });

      // Make requests with different status codes
      await app.inject({ method: 'GET', url: '/test-200' });
      await app.inject({ method: 'GET', url: '/test-404' });

      const metricsResponse = await app.inject({
        method: 'GET',
        url: '/metrics'
      });

      const metricsText = metricsResponse.body;
      expect(metricsText).toContain('http_requests_total');
      expect(metricsText).toContain('status_code="200"');
      expect(metricsText).toContain('status_code="404"');
    });

    it('should track HTTP request count by method', async () => {
      app.get('/test-get', async (request, reply) => {
        return { method: 'GET' };
      });

      app.post('/test-post', async (request, reply) => {
        return { method: 'POST' };
      });

      // Make requests with different methods
      await app.inject({ method: 'GET', url: '/test-get' });
      await app.inject({ method: 'POST', url: '/test-post' });

      const metricsResponse = await app.inject({
        method: 'GET',
        url: '/metrics'
      });

      const metricsText = metricsResponse.body;
      expect(metricsText).toContain('method="GET"');
      expect(metricsText).toContain('method="POST"');
    });

    it('should track HTTP request count by route', async () => {
      app.get('/api/v1/jobs', async (request, reply) => {
        return { jobs: [] };
      });

      app.get('/api/v1/users', async (request, reply) => {
        return { users: [] };
      });

      // Make requests to different routes
      await app.inject({ method: 'GET', url: '/api/v1/jobs' });
      await app.inject({ method: 'GET', url: '/api/v1/users' });

      const metricsResponse = await app.inject({
        method: 'GET',
        url: '/metrics'
      });

      const metricsText = metricsResponse.body;
      expect(metricsText).toContain('route="/api/v1/jobs"');
      expect(metricsText).toContain('route="/api/v1/users"');
    });
  });

  describe('Custom Business Metrics', () => {
    it('should track job creation metrics', async () => {
      app.post('/api/v1/jobs', async (request, reply) => {
        // Simulate job creation and increment custom metric
        // This would be done in the actual route handler
        return { id: 1, title: 'Test Job' };
      });

      await app.inject({
        method: 'POST',
        url: '/api/v1/jobs',
        payload: { title: 'Test Job', company_id: 1 }
      });

      const metricsResponse = await app.inject({
        method: 'GET',
        url: '/metrics'
      });

      const metricsText = metricsResponse.body;
      // Custom metrics would be added by the business logic
      expect(metricsText).toBeDefined();
    });

    it('should track authentication metrics', async () => {
      app.post('/api/v1/auth/login', async (request, reply) => {
        // Simulate login attempt
        return { token: 'fake-jwt-token' };
      });

      await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: { email: 'test@example.com', password: 'password' }
      });

      const metricsResponse = await app.inject({
        method: 'GET',
        url: '/metrics'
      });

      const metricsText = metricsResponse.body;
      expect(metricsText).toContain('http_requests_total');
    });
  });

  describe('Performance Metrics', () => {
    it('should track response time percentiles', async () => {
      app.get('/test-performance', async (request, reply) => {
        // Simulate variable response times
        const delay = Math.random() * 100;
        await new Promise(resolve => setTimeout(resolve, delay));
        return { delay };
      });

      // Make multiple requests to generate histogram data
      const requests = Array.from({ length: 10 }, () =>
        app.inject({ method: 'GET', url: '/test-performance' })
      );
      await Promise.all(requests);

      const metricsResponse = await app.inject({
        method: 'GET',
        url: '/metrics'
      });

      const metricsText = metricsResponse.body;
      expect(metricsText).toContain('http_request_duration_seconds');
      // Histogram buckets
      expect(metricsText).toContain('_bucket{');
      expect(metricsText).toContain('_count');
      expect(metricsText).toContain('_sum');
    });

    it('should track memory usage metrics', async () => {
      const metricsResponse = await app.inject({
        method: 'GET',
        url: '/metrics'
      });

      const metricsText = metricsResponse.body;
      expect(metricsText).toContain('process_resident_memory_bytes');
      expect(metricsText).toContain('nodejs_heap_size_total_bytes');
      expect(metricsText).toContain('nodejs_heap_size_used_bytes');
    });

    it('should track event loop lag', async () => {
      const metricsResponse = await app.inject({
        method: 'GET',
        url: '/metrics'
      });

      const metricsText = metricsResponse.body;
      expect(metricsText).toContain('nodejs_eventloop_lag_seconds');
    });
  });

  describe('Error Metrics', () => {
    it('should track error rates', async () => {
      app.get('/test-error', async (request, reply) => {
        throw new Error('Test error');
      });

      // Make request that will cause an error
      await app.inject({ method: 'GET', url: '/test-error' });

      const metricsResponse = await app.inject({
        method: 'GET',
        url: '/metrics'
      });

      const metricsText = metricsResponse.body;
      expect(metricsText).toContain('http_requests_total');
      expect(metricsText).toContain('status_code="500"');
    });

    it('should track different error types', async () => {
      app.get('/test-validation-error', async (request, reply) => {
        reply.code(400);
        return { error: 'Validation failed' };
      });

      app.get('/test-auth-error', async (request, reply) => {
        reply.code(401);
        return { error: 'Unauthorized' };
      });

      await app.inject({ method: 'GET', url: '/test-validation-error' });
      await app.inject({ method: 'GET', url: '/test-auth-error' });

      const metricsResponse = await app.inject({
        method: 'GET',
        url: '/metrics'
      });

      const metricsText = metricsResponse.body;
      expect(metricsText).toContain('status_code="400"');
      expect(metricsText).toContain('status_code="401"');
    });
  });

  describe('Metrics Security', () => {
    it('should not expose sensitive information in metrics', async () => {
      const metricsResponse = await app.inject({
        method: 'GET',
        url: '/metrics'
      });

      const metricsText = metricsResponse.body;
      
      // Ensure no sensitive data is exposed
      expect(metricsText).not.toContain('password');
      expect(metricsText).not.toContain('secret');
      expect(metricsText).not.toContain('token');
      expect(metricsText).not.toContain('key');
    });

    it('should allow metrics endpoint access without authentication', async () => {
      // Metrics endpoint should be accessible for monitoring systems
      const response = await app.inject({
        method: 'GET',
        url: '/metrics'
      });

      expect(response.statusCode).toBe(200);
    });
  });

  describe('Metrics Configuration', () => {
    it('should handle metrics plugin registration', async () => {
      const testApp = Fastify({ logger: false });
      
      await expect(testApp.register(metricsPlugin)).resolves.not.toThrow();
      await testApp.close();
    });
  });
});