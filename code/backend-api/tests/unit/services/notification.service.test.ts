/**
 * Notification Service Unit Tests
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { notificationService } from '../../../src/services/notification.service.js';
import { notificationRepository } from '../../../src/repositories/notification.repository.js';
import { wsManager } from '../../../src/services/websocket.manager.js';
import type { Notification, CreateNotificationInput } from '../../../src/types/notification.js';

// Mock dependencies
vi.mock('../../../src/repositories/notification.repository.js');
vi.mock('../../../src/services/websocket.manager.js');

const mockNotificationRepository = vi.mocked(notificationRepository);
const mockWsManager = vi.mocked(wsManager);

describe('NotificationService Unit Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('create', () => {
    const mockNotification: Notification = {
      id: 1,
      user_id: 1,
      type: 'job_alert',
      title: 'New Job Match',
      message: 'A new job matching your preferences',
      data: { job_id: 123 },
      is_read: false,
      read_at: null,
      created_at: new Date(),
      updated_at: new Date(),
    };

    it('should create notification and send real-time if user connected', async () => {
      const input: CreateNotificationInput = {
        user_id: 1,
        type: 'job_alert',
        title: 'New Job Match',
        message: 'A new job matching your preferences',
        data: { job_id: 123 },
      };

      mockNotificationRepository.create.mockResolvedValue(mockNotification);
      mockWsManager.isUserConnected.mockReturnValue(true);

      const result = await notificationService.create(input);

      expect(mockNotificationRepository.create).toHaveBeenCalledWith(input);
      expect(mockWsManager.isUserConnected).toHaveBeenCalledWith(1);
      expect(mockWsManager.sendNotification).toHaveBeenCalledWith(1, mockNotification);
      expect(result).toEqual(mockNotification);
    });

    it('should create notification without real-time if user not connected', async () => {
      const input: CreateNotificationInput = {
        user_id: 1,
        type: 'job_alert',
        title: 'New Job Match',
        message: 'A new job matching your preferences',
      };

      mockNotificationRepository.create.mockResolvedValue(mockNotification);
      mockWsManager.isUserConnected.mockReturnValue(false);

      const result = await notificationService.create(input);

      expect(mockNotificationRepository.create).toHaveBeenCalledWith(input);
      expect(mockWsManager.isUserConnected).toHaveBeenCalledWith(1);
      expect(mockWsManager.sendNotification).not.toHaveBeenCalled();
      expect(result).toEqual(mockNotification);
    });
  });

  describe('createBulk', () => {
    it('should create multiple notifications', async () => {
      const inputs: CreateNotificationInput[] = [
        {
          user_id: 1,
          type: 'job_alert',
          title: 'Job 1',
          message: 'Message 1',
        },
        {
          user_id: 2,
          type: 'job_alert',
          title: 'Job 2',
          message: 'Message 2',
        },
      ];

      const mockNotifications: Notification[] = [
        {
          id: 1,
          user_id: 1,
          type: 'job_alert',
          title: 'Job 1',
          message: 'Message 1',
          data: null,
          is_read: false,
          read_at: null,
          created_at: new Date(),
          updated_at: new Date(),
        },
        {
          id: 2,
          user_id: 2,
          type: 'job_alert',
          title: 'Job 2',
          message: 'Message 2',
          data: null,
          is_read: false,
          read_at: null,
          created_at: new Date(),
          updated_at: new Date(),
        },
      ];

      mockNotificationRepository.create
        .mockResolvedValueOnce(mockNotifications[0])
        .mockResolvedValueOnce(mockNotifications[1]);
      mockWsManager.isUserConnected.mockReturnValue(false);

      const result = await notificationService.createBulk(inputs);

      expect(result).toHaveLength(2);
      expect(mockNotificationRepository.create).toHaveBeenCalledTimes(2);
    });

    it('should handle errors gracefully in bulk creation', async () => {
      const inputs: CreateNotificationInput[] = [
        {
          user_id: 1,
          type: 'job_alert',
          title: 'Job 1',
          message: 'Message 1',
        },
        {
          user_id: 2,
          type: 'job_alert',
          title: 'Job 2',
          message: 'Message 2',
        },
      ];

      const mockNotification: Notification = {
        id: 1,
        user_id: 1,
        type: 'job_alert',
        title: 'Job 1',
        message: 'Message 1',
        data: null,
        is_read: false,
        read_at: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockNotificationRepository.create
        .mockResolvedValueOnce(mockNotification)
        .mockRejectedValueOnce(new Error('Database error'));
      mockWsManager.isUserConnected.mockReturnValue(false);

      const result = await notificationService.createBulk(inputs);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual(mockNotification);
    });
  });

  describe('getByUserId', () => {
    it('should get notifications with metadata', async () => {
      const mockNotifications: Notification[] = [
        {
          id: 1,
          user_id: 1,
          type: 'job_alert',
          title: 'Job 1',
          message: 'Message 1',
          data: null,
          is_read: false,
          read_at: null,
          created_at: new Date(),
          updated_at: new Date(),
        },
      ];

      mockNotificationRepository.findByUserId.mockResolvedValue(mockNotifications);
      mockNotificationRepository.countByUserId.mockResolvedValue(5);
      mockNotificationRepository.getUnreadCount.mockResolvedValue(3);

      const result = await notificationService.getByUserId(1, { limit: 20, offset: 0 });

      expect(result).toEqual({
        notifications: mockNotifications,
        total: 5,
        unread_count: 3,
      });
    });
  });

  describe('markAsRead', () => {
    it('should mark notification as read and send WebSocket update', async () => {
      mockNotificationRepository.markAsRead.mockResolvedValue(true);

      const result = await notificationService.markAsRead(1, 1);

      expect(mockNotificationRepository.markAsRead).toHaveBeenCalledWith(1, 1);
      expect(mockWsManager.sendToUser).toHaveBeenCalledWith(1, {
        type: 'notification_read',
        payload: { notification_id: 1 },
      });
      expect(result).toBe(true);
    });

    it('should not send WebSocket update if mark failed', async () => {
      mockNotificationRepository.markAsRead.mockResolvedValue(false);

      const result = await notificationService.markAsRead(1, 1);

      expect(mockWsManager.sendToUser).not.toHaveBeenCalled();
      expect(result).toBe(false);
    });
  });

  describe('markAllAsRead', () => {
    it('should mark all notifications as read and send WebSocket update', async () => {
      mockNotificationRepository.markAllAsRead.mockResolvedValue(3);

      const result = await notificationService.markAllAsRead(1);

      expect(mockNotificationRepository.markAllAsRead).toHaveBeenCalledWith(1);
      expect(mockWsManager.sendToUser).toHaveBeenCalledWith(1, {
        type: 'notification_read',
        payload: { all: true, count: 3 },
      });
      expect(result).toBe(3);
    });
  });

  describe('delete', () => {
    it('should delete notification and send WebSocket update', async () => {
      mockNotificationRepository.delete.mockResolvedValue(true);

      const result = await notificationService.delete(1, 1);

      expect(mockNotificationRepository.delete).toHaveBeenCalledWith(1, 1);
      expect(mockWsManager.sendToUser).toHaveBeenCalledWith(1, {
        type: 'notification_delete',
        payload: { notification_id: 1 },
      });
      expect(result).toBe(true);
    });
  });

  describe('helper methods', () => {
    it('should send job alert notification', async () => {
      const mockNotification: Notification = {
        id: 1,
        user_id: 1,
        type: 'job_alert',
        title: 'New Job Match',
        message: 'A new job matching your preferences: Software Engineer',
        data: { job_id: 123 },
        is_read: false,
        read_at: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockNotificationRepository.create.mockResolvedValue(mockNotification);
      mockWsManager.isUserConnected.mockReturnValue(false);

      const result = await notificationService.sendJobAlert(1, 123, 'Software Engineer');

      expect(mockNotificationRepository.create).toHaveBeenCalledWith({
        user_id: 1,
        type: 'job_alert',
        title: 'New Job Match',
        message: 'A new job matching your preferences: Software Engineer',
        data: { job_id: 123 },
      });
      expect(result).toEqual(mockNotification);
    });

    it('should send application status notification', async () => {
      const mockNotification: Notification = {
        id: 1,
        user_id: 1,
        type: 'application_status',
        title: 'Application Update',
        message: 'Your application for "Software Engineer" is now reviewed',
        data: { job_id: 123, status: 'reviewed' },
        is_read: false,
        read_at: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockNotificationRepository.create.mockResolvedValue(mockNotification);
      mockWsManager.isUserConnected.mockReturnValue(false);

      const result = await notificationService.sendApplicationStatus(
        1, 
        123, 
        'Software Engineer', 
        'reviewed'
      );

      expect(mockNotificationRepository.create).toHaveBeenCalledWith({
        user_id: 1,
        type: 'application_status',
        title: 'Application Update',
        message: 'Your application for "Software Engineer" is now reviewed',
        data: { job_id: 123, status: 'reviewed' },
      });
      expect(result).toEqual(mockNotification);
    });

    it('should send system notification', async () => {
      const mockNotification: Notification = {
        id: 1,
        user_id: 1,
        type: 'system',
        title: 'System Update',
        message: 'System maintenance scheduled',
        data: null,
        is_read: false,
        read_at: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockNotificationRepository.create.mockResolvedValue(mockNotification);
      mockWsManager.isUserConnected.mockReturnValue(false);

      const result = await notificationService.sendSystemNotification(
        1, 
        'System Update', 
        'System maintenance scheduled'
      );

      expect(mockNotificationRepository.create).toHaveBeenCalledWith({
        user_id: 1,
        type: 'system',
        title: 'System Update',
        message: 'System maintenance scheduled',
        data: null,
      });
      expect(result).toEqual(mockNotification);
    });
  });
});