import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FastifyRequest, FastifyReply } from 'fastify';
import jwt from 'jsonwebtoken';
import { authMiddleware } from '../../../src/middleware/auth';
import { env } from '../../../src/config/env';
import { UnauthorizedError } from '../../../src/utils/errors';

// Mock JWT
vi.mock('jsonwebtoken');
const mockJwt = vi.mocked(jwt);

describe('Auth Middleware', () => {
  let mockRequest: Partial<FastifyRequest>;
  let mockReply: Partial<FastifyReply>;

  beforeEach(() => {
    vi.clearAllMocks();
    
    mockRequest = {
      headers: {},
      user: undefined
    };
    
    mockReply = {
      code: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis()
    };
  });

  describe('JWT Token Validation', () => {
    it('should reject request without authorization header', async () => {
      await expect(
        authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply)
      ).rejects.toThrow(UnauthorizedError);
      
      await expect(
        authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply)
      ).rejects.toThrow('Missing or invalid authorization header');
    });

    it('should reject request with invalid authorization format', async () => {
      mockRequest.headers = { authorization: 'InvalidFormat' };

      await expect(
        authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply)
      ).rejects.toThrow(UnauthorizedError);
      
      await expect(
        authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply)
      ).rejects.toThrow('Missing or invalid authorization header');
    });

    it('should reject request with invalid JWT token', async () => {
      mockRequest.headers = { authorization: 'Bearer invalid-token' };
      mockJwt.verify.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      await expect(
        authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply)
      ).rejects.toThrow(UnauthorizedError);
      
      await expect(
        authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply)
      ).rejects.toThrow('Authentication failed');
    });

    it('should accept valid JWT token and set user', async () => {
      const mockUser = {
        userId: 1,
        email: 'test@example.com'
      };
      
      mockRequest.headers = { authorization: 'Bearer valid-token' };
      mockJwt.verify.mockReturnValue(mockUser);

      await authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply);

      expect(mockJwt.verify).toHaveBeenCalledWith('valid-token', env.JWT_SECRET);
      expect(mockRequest.user).toEqual(mockUser);
    });

    it('should handle expired JWT token', async () => {
      mockRequest.headers = { authorization: 'Bearer expired-token' };
      const expiredError = new jwt.TokenExpiredError('Token expired', new Date());
      mockJwt.verify.mockImplementation(() => {
        throw expiredError;
      });

      await expect(
        authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply)
      ).rejects.toThrow(UnauthorizedError);
      
      await expect(
        authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply)
      ).rejects.toThrow('Token has expired');
    });

    it('should handle malformed JWT token', async () => {
      mockRequest.headers = { authorization: 'Bearer malformed.token' };
      const malformedError = new jwt.JsonWebTokenError('Malformed token');
      mockJwt.verify.mockImplementation(() => {
        throw malformedError;
      });

      await expect(
        authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply)
      ).rejects.toThrow(UnauthorizedError);
      
      await expect(
        authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply)
      ).rejects.toThrow('Invalid token');
    });
  });

  describe('User Role Validation', () => {
    it('should accept user with valid data', async () => {
      const mockUser = {
        userId: 1,
        email: 'admin@example.com'
      };
      
      mockRequest.headers = { authorization: 'Bearer admin-token' };
      mockJwt.verify.mockReturnValue(mockUser);

      await authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply);

      expect(mockRequest.user).toEqual(mockUser);
      expect(mockRequest.user?.userId).toBe(1);
    });

    it('should handle user without userId', async () => {
      const mockUser = {
        email: 'test@example.com'
        // userId missing
      };
      
      mockRequest.headers = { authorization: 'Bearer no-userid-token' };
      mockJwt.verify.mockReturnValue(mockUser);

      await authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply);

      expect(mockRequest.user).toEqual(mockUser);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty bearer token', async () => {
      mockRequest.headers = { authorization: 'Bearer ' };
      
      // Mock jwt.verify to throw error for empty token
      mockJwt.verify.mockImplementation((token) => {
        if (!token || token === '') {
          throw new Error('jwt must be provided');
        }
        return {};
      });

      await expect(
        authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply)
      ).rejects.toThrow(UnauthorizedError);
      
      await expect(
        authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply)
      ).rejects.toThrow('Authentication failed');
    });

    it('should handle case-sensitive Bearer keyword', async () => {
      mockRequest.headers = { authorization: 'bearer valid-token' };

      await expect(
        authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply)
      ).rejects.toThrow(UnauthorizedError);
      
      await expect(
        authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply)
      ).rejects.toThrow('Missing or invalid authorization header');
    });

    it('should handle authorization header with extra spaces', async () => {
      mockRequest.headers = { authorization: '  Bearer   valid-token  ' };

      await expect(
        authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply)
      ).rejects.toThrow(UnauthorizedError);
      
      await expect(
        authMiddleware(mockRequest as FastifyRequest, mockReply as FastifyReply)
      ).rejects.toThrow('Missing or invalid authorization header');
    });
  });
});