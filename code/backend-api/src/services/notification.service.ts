/**
 * Notification Service
 * Business logic for notification management
 */

import { notificationRepository } from '../repositories/notification.repository.js';
import { wsManager } from './websocket.manager.js';
import type { 
  Notification, 
  CreateNotificationInput, 
  NotificationQuery 
} from '../types/notification.js';
import { logger } from '../utils/logger.js';

export class NotificationService {
  /**
   * Create and send notification
   */
  async create(input: CreateNotificationInput): Promise<Notification> {
    // Create notification in database
    const notification = await notificationRepository.create(input);

    // Send real-time notification if user is connected
    if (wsManager.isUserConnected(input.user_id)) {
      wsManager.sendNotification(input.user_id, notification);
      logger.info(`Real-time notification sent to user ${input.user_id}`);
    } else {
      logger.debug(`User ${input.user_id} not connected, notification stored only`);
    }

    return notification;
  }

  /**
   * Create and send notification to multiple users
   */
  async createBulk(inputs: CreateNotificationInput[]): Promise<Notification[]> {
    const notifications: Notification[] = [];

    for (const input of inputs) {
      try {
        const notification = await this.create(input);
        notifications.push(notification);
      } catch (error) {
        logger.error(`Failed to create notification for user ${input.user_id}:`, error);
      }
    }

    return notifications;
  }

  /**
   * Get notifications for user
   */
  async getByUserId(userId: number, query: NotificationQuery): Promise<{
    notifications: Notification[];
    total: number;
    unread_count: number;
  }> {
    const [notifications, total, unread_count] = await Promise.all([
      notificationRepository.findByUserId(userId, query),
      notificationRepository.countByUserId(userId, query),
      notificationRepository.getUnreadCount(userId),
    ]);

    return {
      notifications,
      total,
      unread_count,
    };
  }

  /**
   * Get notification by ID
   */
  async getById(id: number, userId: number): Promise<Notification | null> {
    const notification = await notificationRepository.findById(id);
    
    // Verify ownership
    if (notification && notification.user_id !== userId) {
      return null;
    }

    return notification;
  }

  /**
   * Mark notification as read
   */
  async markAsRead(id: number, userId: number): Promise<boolean> {
    const success = await notificationRepository.markAsRead(id, userId);

    if (success) {
      // Send update via WebSocket
      wsManager.sendToUser(userId, {
        type: 'notification_read',
        payload: { notification_id: id },
      });
    }

    return success;
  }

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(userId: number): Promise<number> {
    const count = await notificationRepository.markAllAsRead(userId);

    if (count > 0) {
      // Send update via WebSocket
      wsManager.sendToUser(userId, {
        type: 'notification_read',
        payload: { all: true, count },
      });
    }

    return count;
  }

  /**
   * Delete notification
   */
  async delete(id: number, userId: number): Promise<boolean> {
    const success = await notificationRepository.delete(id, userId);

    if (success) {
      // Send update via WebSocket
      wsManager.sendToUser(userId, {
        type: 'notification_delete',
        payload: { notification_id: id },
      });
    }

    return success;
  }

  /**
   * Get unread count
   */
  async getUnreadCount(userId: number): Promise<number> {
    return notificationRepository.getUnreadCount(userId);
  }

  /**
   * Send job alert notification
   */
  async sendJobAlert(userId: number, jobId: number, jobTitle: string): Promise<Notification> {
    return this.create({
      user_id: userId,
      type: 'job_alert',
      title: 'New Job Match',
      message: `A new job matching your preferences: ${jobTitle}`,
      data: { job_id: jobId },
    });
  }

  /**
   * Send application status notification
   */
  async sendApplicationStatus(
    userId: number, 
    jobId: number, 
    jobTitle: string, 
    status: string
  ): Promise<Notification> {
    return this.create({
      user_id: userId,
      type: 'application_status',
      title: 'Application Update',
      message: `Your application for "${jobTitle}" is now ${status}`,
      data: { job_id: jobId, status },
    });
  }

  /**
   * Send system notification
   */
  async sendSystemNotification(userId: number, title: string, message: string): Promise<Notification> {
    return this.create({
      user_id: userId,
      type: 'system',
      title,
      message,
      data: null,
    });
  }

  /**
   * Cleanup old read notifications
   */
  async cleanup(daysOld: number = 30): Promise<number> {
    const count = await notificationRepository.deleteOldReadNotifications(daysOld);
    logger.info(`Cleaned up ${count} old notifications`);
    return count;
  }
}

// Export singleton instance
export const notificationService = new NotificationService();
