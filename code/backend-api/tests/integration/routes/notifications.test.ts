/**
 * Notification Routes Integration Tests
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { buildTestApp } from '../../helpers/test-app.js';
import { setupTestDb, cleanupTestDb } from '../../helpers/test-db.js';
import { createTestUser, generateAuthToken } from '../../helpers/auth-helper.js';
import { notificationRepository } from '../../../src/repositories/notification.repository.js';
import type { FastifyInstance } from 'fastify';

describe('Notification Routes Integration Tests', () => {
  let app: FastifyInstance;
  let userToken: string;
  let adminToken: string;
  let userId: number;
  let adminId: number;

  beforeEach(async () => {
    await setupTestDb();
    app = await buildTestApp();

    // Create test users
    const user = await createTestUser({ role: 'user' });
    const admin = await createTestUser({ role: 'admin', email: 'admin@test.com' });
    
    userId = user.id;
    adminId = admin.id;
    userToken = generateAuthToken(user);
    adminToken = generateAuthToken(admin);
  });

  afterEach(async () => {
    await app.close();
    await cleanupTestDb();
  });

  describe('GET /api/v1/notifications', () => {
    beforeEach(async () => {
      // Clean up and recreate test data for this describe block
      await cleanupTestDb();
      await setupTestDb();
      
      // Recreate test users
      const user = await createTestUser({ role: 'user' });
      const admin = await createTestUser({ role: 'admin', email: 'admin@test.com' });
      
      userId = user.id;
      adminId = admin.id;
      userToken = generateAuthToken(user);
      adminToken = generateAuthToken(admin);
      
      // Create test notifications
      await notificationRepository.create({
        user_id: userId,
        type: 'job_alert',
        title: 'Job Alert 1',
        message: 'Message 1',
      });

      await notificationRepository.create({
        user_id: userId,
        type: 'system',
        title: 'System Alert',
        message: 'Message 2',
      });

      await notificationRepository.create({
        user_id: adminId,
        type: 'job_alert',
        title: 'Admin Job Alert',
        message: 'Admin message',
      });
    });

    it('should get user notifications', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications',
        headers: {
          authorization: `Bearer ${userToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.payload);
      expect(body.data).toHaveLength(2);
      expect(body.data[0].user_id).toBe(userId);
      expect(body.data[1].user_id).toBe(userId);
      expect(body.meta).toMatchObject({
        total: 2,
        unread_count: 2,
        limit: 20,
        offset: 0,
      });
    });

    it('should filter by type', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications?type=job_alert',
        headers: {
          authorization: `Bearer ${userToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.payload);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].type).toBe('job_alert');
    });

    it('should filter by read status', async () => {
      // Mark one notification as read
      const notifications = await notificationRepository.findByUserId(userId);
      await notificationRepository.markAsRead(notifications[0].id, userId);

      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications?is_read=false',
        headers: {
          authorization: `Bearer ${userToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.payload);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].is_read).toBe(false);
    });

    it('should respect pagination', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications?limit=1&offset=0',
        headers: {
          authorization: `Bearer ${userToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.payload);
      expect(body.data).toHaveLength(1);
      expect(body.meta.limit).toBe(1);
      expect(body.meta.offset).toBe(0);
    });

    it('should require authentication', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications',
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('GET /api/v1/notifications/unread-count', () => {
    beforeEach(async () => {
      // Clean up and recreate test data for this describe block
      await cleanupTestDb();
      await setupTestDb();
      
      // Recreate test users
      const user = await createTestUser({ role: 'user' });
      const admin = await createTestUser({ role: 'admin', email: 'admin@test.com' });
      
      userId = user.id;
      adminId = admin.id;
      userToken = generateAuthToken(user);
      adminToken = generateAuthToken(admin);
    });

    it('should get unread count', async () => {
      await notificationRepository.create({
        user_id: userId,
        type: 'job_alert',
        title: 'Job Alert 1',
        message: 'Message 1',
      });

      const notification2 = await notificationRepository.create({
        user_id: userId,
        type: 'system',
        title: 'System Alert',
        message: 'Message 2',
      });

      // Mark one as read
      await notificationRepository.markAsRead(notification2.id, userId);

      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications/unread-count',
        headers: {
          authorization: `Bearer ${userToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.payload);
      expect(body.data.count).toBe(1);
    });
  });

  describe('GET /api/v1/notifications/:id', () => {
    let notificationId: number;

    beforeEach(async () => {
      const notification = await notificationRepository.create({
        user_id: userId,
        type: 'job_alert',
        title: 'Job Alert',
        message: 'Message',
      });
      notificationId = notification.id;
    });

    it('should get specific notification', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/v1/notifications/${notificationId}`,
        headers: {
          authorization: `Bearer ${userToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.payload);
      expect(body.data.id).toBe(notificationId);
      expect(body.data.user_id).toBe(userId);
    });

    it('should not get notification from different user', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/v1/notifications/${notificationId}`,
        headers: {
          authorization: `Bearer ${adminToken}`,
        },
      });

      expect(response.statusCode).toBe(404);
    });

    it('should return 404 for non-existent notification', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications/99999',
        headers: {
          authorization: `Bearer ${userToken}`,
        },
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('POST /api/v1/notifications', () => {
    it('should create notification as admin', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/notifications',
        headers: {
          authorization: `Bearer ${adminToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          user_id: userId,
          type: 'system',
          title: 'System Update',
          message: 'System maintenance scheduled',
          data: { maintenance_time: '2026-04-23T00:00:00Z' },
        }),
      });

      expect(response.statusCode).toBe(201);
      
      const body = JSON.parse(response.payload);
      expect(body.data).toMatchObject({
        user_id: userId,
        type: 'system',
        title: 'System Update',
        message: 'System maintenance scheduled',
        data: { maintenance_time: '2026-04-23T00:00:00Z' },
      });
    });

    it('should not allow regular user to create notifications', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/notifications',
        headers: {
          authorization: `Bearer ${userToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          user_id: userId,
          type: 'system',
          title: 'System Update',
          message: 'System maintenance scheduled',
        }),
      });

      expect(response.statusCode).toBe(403);
    });

    it('should validate input', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/notifications',
        headers: {
          authorization: `Bearer ${adminToken}`,
          'content-type': 'application/json',
        },
        payload: JSON.stringify({
          user_id: 'invalid',
          type: 'invalid_type',
          title: '',
          message: '',
        }),
      });

      expect(response.statusCode).toBe(422);
    });
  });

  describe('PATCH /api/v1/notifications/:id/read', () => {
    let notificationId: number;

    beforeEach(async () => {
      const notification = await notificationRepository.create({
        user_id: userId,
        type: 'job_alert',
        title: 'Job Alert',
        message: 'Message',
      });
      notificationId = notification.id;
    });

    it('should mark notification as read', async () => {
      const response = await app.inject({
        method: 'PATCH',
        url: `/api/v1/notifications/${notificationId}/read`,
        headers: {
          authorization: `Bearer ${userToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.payload);
      expect(body.data.success).toBe(true);

      // Verify notification is marked as read
      const notification = await notificationRepository.findById(notificationId);
      expect(notification?.is_read).toBe(true);
    });

    it('should not mark notification from different user', async () => {
      const response = await app.inject({
        method: 'PATCH',
        url: `/api/v1/notifications/${notificationId}/read`,
        headers: {
          authorization: `Bearer ${adminToken}`,
        },
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('PATCH /api/v1/notifications/read-all', () => {
    beforeEach(async () => {
      await notificationRepository.create({
        user_id: userId,
        type: 'job_alert',
        title: 'Job Alert 1',
        message: 'Message 1',
      });

      await notificationRepository.create({
        user_id: userId,
        type: 'system',
        title: 'System Alert',
        message: 'Message 2',
      });
    });

    it('should mark all notifications as read', async () => {
      const response = await app.inject({
        method: 'PATCH',
        url: '/api/v1/notifications/read-all',
        headers: {
          authorization: `Bearer ${userToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.payload);
      expect(body.data.success).toBe(true);
      expect(body.data.count).toBe(2);

      // Verify all notifications are marked as read
      const notifications = await notificationRepository.findByUserId(userId);
      expect(notifications.every(n => n.is_read)).toBe(true);
    });
  });

  describe('DELETE /api/v1/notifications/:id', () => {
    let notificationId: number;

    beforeEach(async () => {
      const notification = await notificationRepository.create({
        user_id: userId,
        type: 'job_alert',
        title: 'Job Alert',
        message: 'Message',
      });
      notificationId = notification.id;
    });

    it('should delete notification', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/v1/notifications/${notificationId}`,
        headers: {
          authorization: `Bearer ${userToken}`,
        },
      });

      expect(response.statusCode).toBe(204);

      // Verify notification is deleted
      const notification = await notificationRepository.findById(notificationId);
      expect(notification).toBeNull();
    });

    it('should not delete notification from different user', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/v1/notifications/${notificationId}`,
        headers: {
          authorization: `Bearer ${adminToken}`,
        },
      });

      expect(response.statusCode).toBe(404);
    });
  });
});