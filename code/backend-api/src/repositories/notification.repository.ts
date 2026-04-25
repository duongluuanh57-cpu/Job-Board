/**
 * Notification Repository
 * Database operations for notifications
 */

import { getWriter, getReader } from '../config/database.js';
import type { 
  Notification, 
  CreateNotificationInput, 
  NotificationQuery 
} from '../types/notification.js';
import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';

export class NotificationRepository {
  private get writerPool() {
    return getWriter();
  }

  private get readerPool() {
    return getReader();
  }

  /**
   * Create a new notification
   */
  async create(input: CreateNotificationInput): Promise<Notification> {
    const query = `
      INSERT INTO notifications (user_id, type, title, message, data)
      VALUES (?, ?, ?, ?, ?)
    `;
    
    const [result] = await this.writerPool.execute<ResultSetHeader>(query, [
      input.user_id,
      input.type,
      input.title,
      input.message,
      input.data ? JSON.stringify(input.data) : null,
    ]);

    const notification = await this.findById(result.insertId);
    if (!notification) {
      throw new Error('Failed to create notification');
    }

    return notification;
  }

  /**
   * Find notification by ID
   */
  async findById(id: number): Promise<Notification | null> {
    const query = 'SELECT * FROM notifications WHERE id = ?';
    const [rows] = await this.readerPool.execute<RowDataPacket[]>(query, [id]);
    
    if (rows.length === 0) {
      return null;
    }

    return this.mapRow(rows[0]);
  }

  /**
   * Find notifications by user ID with filters
   */
  async findByUserId(
    userId: number, 
    query: NotificationQuery = { limit: 20, offset: 0 }
  ): Promise<Notification[]> {
    const conditions: string[] = ['user_id = ?'];
    const params: (number | string | boolean)[] = [userId];

    if (query.type) {
      conditions.push('type = ?');
      params.push(query.type);
    }

    if (query.is_read !== undefined) {
      conditions.push('is_read = ?');
      params.push(query.is_read);
    }

    const sql = `
      SELECT * FROM notifications
      WHERE ${conditions.join(' AND ')}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `;

    params.push(query.limit, query.offset);

    const [rows] = await this.readerPool.execute<RowDataPacket[]>(sql, params);
    return rows.map(this.mapRow);
  }

  /**
   * Count notifications by user ID with filters
   */
  async countByUserId(
    userId: number,
    query: Partial<NotificationQuery> = {}
  ): Promise<number> {
    const conditions: string[] = ['user_id = ?'];
    const params: (number | string | boolean)[] = [userId];

    if (query.type) {
      conditions.push('type = ?');
      params.push(query.type);
    }

    if (query.is_read !== undefined) {
      conditions.push('is_read = ?');
      params.push(query.is_read);
    }

    const sql = `
      SELECT COUNT(*) as count FROM notifications
      WHERE ${conditions.join(' AND ')}
    `;

    const [rows] = await this.readerPool.execute<RowDataPacket[]>(sql, params);
    return rows[0].count;
  }

  /**
   * Mark notification as read
   */
  async markAsRead(id: number, userId: number): Promise<boolean> {
    const query = `
      UPDATE notifications
      SET is_read = TRUE, read_at = NOW()
      WHERE id = ? AND user_id = ?
    `;

    const [result] = await this.writerPool.execute<ResultSetHeader>(query, [id, userId]);
    return result.affectedRows > 0;
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: number): Promise<number> {
    const query = `
      UPDATE notifications
      SET is_read = TRUE, read_at = NOW()
      WHERE user_id = ? AND is_read = FALSE
    `;

    const [result] = await this.writerPool.execute<ResultSetHeader>(query, [userId]);
    return result.affectedRows;
  }

  /**
   * Delete notification
   */
  async delete(id: number, userId: number): Promise<boolean> {
    const query = `
      DELETE FROM notifications
      WHERE id = ? AND user_id = ?
    `;

    const [result] = await this.writerPool.execute<ResultSetHeader>(query, [id, userId]);
    return result.affectedRows > 0;
  }

  /**
   * Delete old read notifications (cleanup)
   */
  async deleteOldReadNotifications(daysOld: number = 30): Promise<number> {
    const query = `
      DELETE FROM notifications
      WHERE is_read = TRUE 
      AND read_at < DATE_SUB(NOW(), INTERVAL ? DAY)
    `;

    const [result] = await this.writerPool.execute<ResultSetHeader>(query, [daysOld]);
    return result.affectedRows;
  }

  /**
   * Get unread count for user
   */
  async getUnreadCount(userId: number): Promise<number> {
    const query = `
      SELECT COUNT(*) as count FROM notifications
      WHERE user_id = ? AND is_read = FALSE
    `;

    const [rows] = await this.readerPool.execute<RowDataPacket[]>(query, [userId]);
    return rows[0].count;
  }

  /**
   * Map database row to Notification object
   */
  private mapRow(row: RowDataPacket): Notification {
    return {
      id: row.id,
      user_id: row.user_id,
      type: row.type,
      title: row.title,
      message: row.message,
      data: row.data ? JSON.parse(row.data) : null,
      is_read: Boolean(row.is_read),
      read_at: row.read_at,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }
}

// Export singleton instance
export const notificationRepository = new NotificationRepository();
