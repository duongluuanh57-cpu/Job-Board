/**
 * Notification Repository Integration Tests
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { notificationRepository } from '../../../src/repositories/notification.repository.js';
import { setupTestDb, cleanupTestDb } from '../../helpers/test-db.js';
import type { CreateNotificationInput } from '../../../src/types/notification.js';

describe('NotificationRepository Integration Tests', () => {
  beforeEach(async () => {
    await setupTestDb();
  });

  afterEach(async () => {
    await cleanupTestDb();
  });

  describe('create', () => {
    it('should create notification successfully', async () => {
      const input: CreateNotificationInput = {
        user_id: 1,
        type: 'job_alert',
        title: 'New Job Match',
        message: 'A new job matching your preferences',
        data: { job_id: 123 },
      };

      const notification = await notificationRepository.create(input);

      expect(notification).toMatchObject({
        id: expect.any(Number),
        user_id: 1,
        type: 'job_alert',
        title: 'New Job Match',
        message: 'A new job matching your preferences',
        data: { job_id: 123 },
        is_read: false,
        read_at: null,
        created_at: expect.any(Date),
        updated_at: expect.any(Date),
      });
    });

    it('should create notification without data', async () => {
      const input: CreateNotificationInput = {
        user_id: 1,
        type: 'system',
        title: 'System Update',
        message: 'System maintenance scheduled',
      };

      const notification = await notificationRepository.create(input);

      expect(notification.data).toBeNull();
    });
  });

  describe('findByUserId', () => {
    beforeEach(async () => {
      // Create test notifications
      await notificationRepository.create({
        user_id: 1,
        type: 'job_alert',
        title: 'Job Alert 1',
        message: 'Message 1',
      });

      await notificationRepository.create({
        user_id: 1,
        type: 'system',
        title: 'System Alert',
        message: 'Message 2',
      });

      await notificationRepository.create({
        user_id: 2,
        type: 'job_alert',
        title: 'Job Alert 2',
        message: 'Message 3',
      });
    });

    it('should find notifications by user ID', async () => {
      const notifications = await notificationRepository.findByUserId(1);

      expect(notifications).toHaveLength(2);
      expect(notifications[0].user_id).toBe(1);
      expect(notifications[1].user_id).toBe(1);
    });

    it('should filter by type', async () => {
      const notifications = await notificationRepository.findByUserId(1, {
        type: 'job_alert',
        limit: 20,
        offset: 0,
      });

      expect(notifications).toHaveLength(1);
      expect(notifications[0].type).toBe('job_alert');
    });

    it('should filter by read status', async () => {
      // Mark one as read
      const allNotifications = await notificationRepository.findByUserId(1);
      await notificationRepository.markAsRead(allNotifications[0].id, 1);

      const unreadNotifications = await notificationRepository.findByUserId(1, {
        is_read: false,
        limit: 20,
        offset: 0,
      });

      expect(unreadNotifications).toHaveLength(1);
      expect(unreadNotifications[0].is_read).toBe(false);
    });

    it('should respect limit and offset', async () => {
      const notifications = await notificationRepository.findByUserId(1, {
        limit: 1,
        offset: 0,
      });

      expect(notifications).toHaveLength(1);
    });
  });

  describe('countByUserId', () => {
    beforeEach(async () => {
      // Clean up before each test in this describe block
      await cleanupTestDb();
      await setupTestDb();
    });

    it('should count notifications by user ID', async () => {
      await notificationRepository.create({
        user_id: 1,
        type: 'job_alert',
        title: 'Job Alert 1',
        message: 'Message 1',
      });

      await notificationRepository.create({
        user_id: 1,
        type: 'system',
        title: 'System Alert',
        message: 'Message 2',
      });

      const count = await notificationRepository.countByUserId(1);
      expect(count).toBe(2);
    });

    it('should count with filters', async () => {
      await notificationRepository.create({
        user_id: 1,
        type: 'job_alert',
        title: 'Job Alert 1',
        message: 'Message 1',
      });

      await notificationRepository.create({
        user_id: 1,
        type: 'system',
        title: 'System Alert',
        message: 'Message 2',
      });

      const count = await notificationRepository.countByUserId(1, {
        type: 'job_alert',
      });
      expect(count).toBe(1);
    });
  });

  describe('markAsRead', () => {
    it('should mark notification as read', async () => {
      const notification = await notificationRepository.create({
        user_id: 1,
        type: 'job_alert',
        title: 'Test',
        message: 'Test message',
      });

      const success = await notificationRepository.markAsRead(notification.id, 1);
      expect(success).toBe(true);

      const updated = await notificationRepository.findById(notification.id);
      expect(updated?.is_read).toBe(true);
      expect(updated?.read_at).toBeInstanceOf(Date);
    });

    it('should not mark notification for different user', async () => {
      const notification = await notificationRepository.create({
        user_id: 1,
        type: 'job_alert',
        title: 'Test',
        message: 'Test message',
      });

      const success = await notificationRepository.markAsRead(notification.id, 2);
      expect(success).toBe(false);
    });
  });

  describe('markAllAsRead', () => {
    beforeEach(async () => {
      await notificationRepository.create({
        user_id: 1,
        type: 'job_alert',
        title: 'Job Alert 1',
        message: 'Message 1',
      });

      await notificationRepository.create({
        user_id: 1,
        type: 'system',
        title: 'System Alert',
        message: 'Message 2',
      });
    });

    it('should mark all notifications as read', async () => {
      const count = await notificationRepository.markAllAsRead(1);
      expect(count).toBe(2);

      const notifications = await notificationRepository.findByUserId(1);
      expect(notifications.every(n => n.is_read)).toBe(true);
    });
  });

  describe('delete', () => {
    it('should delete notification', async () => {
      const notification = await notificationRepository.create({
        user_id: 1,
        type: 'job_alert',
        title: 'Test',
        message: 'Test message',
      });

      const success = await notificationRepository.delete(notification.id, 1);
      expect(success).toBe(true);

      const deleted = await notificationRepository.findById(notification.id);
      expect(deleted).toBeNull();
    });

    it('should not delete notification for different user', async () => {
      const notification = await notificationRepository.create({
        user_id: 1,
        type: 'job_alert',
        title: 'Test',
        message: 'Test message',
      });

      const success = await notificationRepository.delete(notification.id, 2);
      expect(success).toBe(false);
    });
  });

  describe('getUnreadCount', () => {
    beforeEach(async () => {
      // Clean up before each test in this describe block
      await cleanupTestDb();
      await setupTestDb();
    });

    it('should count unread notifications', async () => {
      const n1 = await notificationRepository.create({
        user_id: 1,
        type: 'job_alert',
        title: 'Job Alert 1',
        message: 'Message 1',
      });

      await notificationRepository.create({
        user_id: 1,
        type: 'system',
        title: 'System Alert',
        message: 'Message 2',
      });

      // Mark one as read
      await notificationRepository.markAsRead(n1.id, 1);

      const count = await notificationRepository.getUnreadCount(1);
      expect(count).toBe(1);
    });
  });

  describe('deleteOldReadNotifications', () => {
    beforeEach(async () => {
      // Clean up before each test in this describe block
      await cleanupTestDb();
      await setupTestDb();
    });

    it('should delete old read notifications', async () => {
      const notification = await notificationRepository.create({
        user_id: 1,
        type: 'job_alert',
        title: 'Test',
        message: 'Test message',
      });

      // Mark as read
      await notificationRepository.markAsRead(notification.id, 1);

      // Delete old notifications (0 days = all read notifications)
      const count = await notificationRepository.deleteOldReadNotifications(0);
      expect(count).toBe(1);

      const deleted = await notificationRepository.findById(notification.id);
      expect(deleted).toBeNull();
    });
  });
});