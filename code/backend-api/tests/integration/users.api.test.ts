import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildTestApp } from '../helpers/test-app';
import { cleanupTestDb } from '../helpers/test-db';
import { createTestUser, createTestAdmin, createTestUserToken, createTestAdminToken } from '../helpers/auth-helper';

describe('Users API Integration Tests', () => {
  let app: FastifyInstance;
  let testUser: any;
  let testAdmin: any;
  let userToken: string;
  let adminToken: string;

  beforeAll(async () => {
    app = await buildTestApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await cleanupTestDb();
    
    testUser = await createTestUser({
      email: 'testuser@example.com',
      role: 'user',
      password: 'password123'
    });
    
    testAdmin = await createTestAdmin();
    
    userToken = createTestUserToken(testUser);
    adminToken = createTestAdminToken(testAdmin);
  });

  describe('POST /api/v1/users/register', () => {
    it('should register a new user', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/users/register',
        payload: {
          email: 'newuser@example.com',
          password: 'password123',
          name: 'New User'
        }
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.payload);
      expect(body.data).toHaveProperty('id');
      expect(body.data.email).toBe('newuser@example.com');
      expect(body.data.name).toBe('New User');
      expect(body.data).not.toHaveProperty('password_hash');
    });

    it('should fail with invalid email', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/users/register',
        payload: {
          email: 'invalid-email',
          password: 'password123',
          name: 'New User'
        }
      });

      expect(response.statusCode).toBe(422);
      const body = JSON.parse(response.payload);
      expect(body.code).toBe('VALIDATION_ERROR');
    });

    it('should require companyName for employer role', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/users/register',
        payload: {
          email: 'employer@example.com',
          password: 'password123',
          name: 'Employer User',
          role: 'employer'
        }
      });

      expect(response.statusCode).toBe(422);
      const body = JSON.parse(response.payload);
      expect(body.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/v1/users/login', () => {
    it('should login successfully with valid credentials', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/users/login',
        payload: {
          email: testUser.email,
          password: 'password123'
        }
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.data).toHaveProperty('token');
      expect(body.data).toHaveProperty('refreshToken');
      expect(body.data.user.email).toBe(testUser.email);
    });

    it('should fail with incorrect password', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/users/login',
        payload: {
          email: testUser.email,
          password: 'wrongpassword'
        }
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.payload);
      expect(body.code).toBe('UNAUTHORIZED');
    });
  });

  describe('GET /api/v1/users', () => {
    it('should list users with pagination', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/users?limit=10',
        headers: {
          'Authorization': `Bearer ${userToken}`
        }
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.data).toBeInstanceOf(Array);
      expect(body.data.length).toBeGreaterThanOrEqual(1);
      expect(body.meta).toBeDefined();
    });

    it('should return 401 without auth', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/users'
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('GET /api/v1/users/:id', () => {
    it('should get user by id', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/v1/users/${testUser.id}`,
        headers: {
          'Authorization': `Bearer ${userToken}`
        }
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.data.id).toBe(testUser.id);
      expect(body.data.email).toBe(testUser.email);
    });

    it('should return 404 for non-existent user', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/users/99999',
        headers: {
          'Authorization': `Bearer ${userToken}`
        }
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('PATCH /api/v1/users/:id', () => {
    it('should update user information', async () => {
      const response = await app.inject({
        method: 'PATCH',
        url: `/api/v1/users/${testUser.id}`,
        headers: {
          'Authorization': `Bearer ${userToken}`,
          'Content-Type': 'application/json'
        },
        payload: {
          name: 'Updated Name',
          phone: '1234567890'
        }
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.data.name).toBe('Updated Name');
      expect(body.data.phone).toBe('1234567890');
    });
  });

  describe('DELETE /api/v1/users/:id', () => {
    it('should delete a user', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/v1/users/${testUser.id}`,
        headers: {
          'Authorization': `Bearer ${userToken}`
        }
      });

      expect(response.statusCode).toBe(204);
      
      const getResponse = await app.inject({
        method: 'GET',
        url: `/api/v1/users/${testUser.id}`,
        headers: {
          'Authorization': `Bearer ${userToken}`
        }
      });
      expect(getResponse.statusCode).toBe(404);
    });
  });
});