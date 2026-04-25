import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { FastifyInstance } from 'fastify';
import Fastify from 'fastify';
import { errorHandler } from '../../../src/plugins/error-handler';
import { AppError, UnauthorizedError } from '../../../src/utils/errors';
import { ZodError } from 'zod';

describe('Error Handler Plugin', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    app = Fastify({ logger: false });
    app.setErrorHandler(errorHandler);
  });

  afterEach(async () => {
    await app.close();
  });

  describe('Validation Errors', () => {
    it('should handle Zod validation errors', async () => {
      app.post('/test-zod', async (request, reply) => {
        const zodError = new ZodError([
          {
            code: 'invalid_type',
            expected: 'string',
            received: 'number',
            path: ['email'],
            message: 'Expected string, received number'
          }
        ]);
        throw zodError;
      });

      const response = await app.inject({
        method: 'POST',
        url: '/test-zod',
        payload: { email: 123 }
      });

      expect(response.statusCode).toBe(422);
      const body = response.json();
      expect(body.error).toBe('Validation Error');
      expect(body.details).toBeDefined();
      expect(body.details[0].path).toBe('email');
    });

    it('should handle Fastify validation errors', async () => {
      app.post('/test-fastify-validation', {
        schema: {
          body: {
            type: 'object',
            required: ['email'],
            properties: {
              email: { type: 'string', format: 'email' }
            }
          }
        }
      }, async (request, reply) => {
        return { success: true };
      });

      const response = await app.inject({
        method: 'POST',
        url: '/test-fastify-validation',
        payload: {
          email: 'invalid-email'
        }
      });

      expect(response.statusCode).toBe(400);
      const body = response.json();
      expect(body.error).toBe('Bad Request');
    });
  });

  describe('Custom Application Errors', () => {
    it('should handle AppError instances', async () => {
      app.get('/test-app-error', async (request, reply) => {
        throw new AppError(422, 'Custom application error', 'CUSTOM_ERROR');
      });

      const response = await app.inject({
        method: 'GET',
        url: '/test-app-error'
      });

      expect(response.statusCode).toBe(422);
      const body = response.json();
      expect(body.error).toBe('AppError');
      expect(body.code).toBe('CUSTOM_ERROR');
      expect(body.message).toBe('Custom application error');
    });

    it('should handle UnauthorizedError instances', async () => {
      app.get('/test-unauthorized', async (request, reply) => {
        throw new UnauthorizedError('Access denied');
      });

      const response = await app.inject({
        method: 'GET',
        url: '/test-unauthorized'
      });

      expect(response.statusCode).toBe(401);
      const body = response.json();
      expect(body.error).toBe('UnauthorizedError');
      expect(body.message).toBe('Access denied');
    });
  });

  describe('Generic Errors', () => {
    it('should handle 404 Not Found errors', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/non-existent-route'
      });

      expect(response.statusCode).toBe(404);
      const body = response.json();
      expect(body.error).toBe('Not Found');
    });

    it('should handle 500 Internal Server errors', async () => {
      app.get('/test-server-error', async (request, reply) => {
        throw new Error('Something went wrong');
      });

      const response = await app.inject({
        method: 'GET',
        url: '/test-server-error'
      });

      expect(response.statusCode).toBe(500);
      const body = response.json();
      expect(body.error).toBe('Internal Server Error');
      expect(body.message).toBe('An unexpected error occurred');
    });

    it('should handle errors with custom status codes', async () => {
      app.get('/test-custom-status', async (request, reply) => {
        const error = new Error('Custom status error');
        (error as any).statusCode = 418;
        throw error;
      });

      const response = await app.inject({
        method: 'GET',
        url: '/test-custom-status'
      });

      expect(response.statusCode).toBe(418);
      const body = response.json();
      expect(body.statusCode).toBe(418);
    });
  });

  describe('Error Response Format', () => {
    it('should return consistent error response format', async () => {
      app.get('/test-format', async (request, reply) => {
        throw new Error('Test error');
      });

      const response = await app.inject({
        method: 'GET',
        url: '/test-format'
      });

      const body = response.json();
      expect(body).toHaveProperty('statusCode');
      expect(body).toHaveProperty('error');
      expect(body).toHaveProperty('code');
      expect(body).toHaveProperty('message');
      expect(body.statusCode).toBe(500);
    });

    it('should handle errors without status codes', async () => {
      app.get('/test-no-status', async (request, reply) => {
        throw new Error('Error without status code');
      });

      const response = await app.inject({
        method: 'GET',
        url: '/test-no-status'
      });

      expect(response.statusCode).toBe(500);
      const body = response.json();
      expect(body.statusCode).toBe(500);
      expect(body.error).toBe('Internal Server Error');
    });
  });

  describe('Error Logging', () => {
    it('should log errors appropriately', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      app.get('/test-logging', async (request, reply) => {
        throw new Error('Error to be logged');
      });

      const response = await app.inject({
        method: 'GET',
        url: '/test-logging'
      });

      // Note: The actual logging is done by the logger utility
      // This test just ensures the error handler doesn't crash
      expect(response.statusCode).toBe(500);
      
      consoleSpy.mockRestore();
    });
  });
});