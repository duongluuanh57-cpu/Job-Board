import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildTestApp } from '../helpers/test-app';
import { cleanupTestDb, getTestDb } from '../helpers/test-db';
import { createTestUser, createTestAdmin, createTestUserToken, createTestAdminToken } from '../helpers/auth-helper';

describe('Admin API Integration Tests', () => {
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
      role: 'user'
    });
    
    testAdmin = await createTestAdmin();
    
    userToken = createTestUserToken(testUser);
    adminToken = createTestAdminToken(testAdmin);
  });

  describe('GET /api/v1/admin/blocked-ips', () => {
    it('should get blocked IP addresses for admin', async () => {
      const db = getTestDb();
      
      // Insert test blocked IPs
      await db.execute(
        'INSERT INTO blocked_ips (ip, reason, is_permanent, blocked_by) VALUES (?, ?, ?, ?)',
        ['192.168.1.100', 'Test block', false, testAdmin.email]
      );

      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/admin/blocked-ips',
        headers: {
          'Authorization': `Bearer ${adminToken}`
        }
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.data).toBeInstanceOf(Array);
      expect(body.data.length).toBeGreaterThanOrEqual(1);
      expect(body.data[0]).toHaveProperty('ip');
      expect(body.data[0]).toHaveProperty('reason');
    });

    it('should return 403 for non-admin user', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/admin/blocked-ips',
        headers: {
          'Authorization': `Bearer ${userToken}`
        }
      });

      expect(response.statusCode).toBe(403);
    });
  });

  describe('POST /api/v1/admin/block-ip', () => {
    it('should block IP address', async () => {
      const blockData = {
        ip: '192.168.1.100',
        reason: 'Suspicious activity'
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/admin/block-ip',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
          'Content-Type': 'application/json'
        },
        payload: blockData
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.payload);
      expect(body.data.ip).toBe(blockData.ip);
      expect(body.data.reason).toBe(blockData.reason);
    });

    it('should return 422 for invalid IP address', async () => {
      const blockData = {
        ip: 'invalid-ip',
        reason: 'Test'
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/admin/block-ip',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
          'Content-Type': 'application/json'
        },
        payload: blockData
      });

      expect(response.statusCode).toBe(422);
    });

    it('should return 403 for non-admin user', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/admin/block-ip',
        headers: {
          'Authorization': `Bearer ${userToken}`,
          'Content-Type': 'application/json'
        },
        payload: { ip: '192.168.1.102' }
      });

      expect(response.statusCode).toBe(403);
    });
  });

  describe('POST /api/v1/admin/unblock-ip', () => {
    it('should unblock IP address', async () => {
      const db = getTestDb();
      
      // Insert blocked IP
      await db.execute(
        'INSERT INTO blocked_ips (ip, reason, is_permanent, blocked_by) VALUES (?, ?, ?, ?)',
        ['192.168.1.200', 'Test block', true, testAdmin.email]
      );

      const response = await app.inject({
        method: 'POST',
        url: `/api/v1/admin/unblock-ip`,
        headers: {
          'Authorization': `Bearer ${adminToken}`,
          'Content-Type': 'application/json'
        },
        payload: { ip: '192.168.1.200' }
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);
      expect(body.data.success).toBe(true);
    });

    it('should return 403 for non-admin user', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/admin/unblock-ip',
        headers: {
          'Authorization': `Bearer ${userToken}`,
          'Content-Type': 'application/json'
        },
        payload: { ip: '192.168.1.200' }
      });

      expect(response.statusCode).toBe(403);
    });
  });
});