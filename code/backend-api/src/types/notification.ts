/**
 * Notification Types
 * Type definitions for real-time notification system
 */

import { z } from 'zod';

// Database notification type
export type NotificationType = 'job_alert' | 'application_status' | 'message' | 'system';

// Notification from database
export interface Notification {
  id: number;
  user_id: number;
  type: NotificationType;
  title: string;
  message: string;
  data: Record<string, unknown> | null;
  is_read: boolean;
  read_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

// WebSocket message types
export type WSMessageType = 
  | 'notification'
  | 'notification_read'
  | 'notification_delete'
  | 'ping'
  | 'pong'
  | 'subscribe'
  | 'unsubscribe'
  | 'system'
  | 'error';

// WebSocket message structure
export interface WSMessage {
  type: WSMessageType;
  payload?: Record<string, unknown>;
  timestamp?: number;
}

// WebSocket notification payload
export interface WSNotificationPayload {
  notification: Notification;
}

// WebSocket error payload
export interface WSErrorPayload {
  code: string;
  message: string;
}

// Zod schemas for validation
export const createNotificationSchema = z.object({
  user_id: z.number().int().positive(),
  type: z.enum(['job_alert', 'application_status', 'message', 'system']),
  title: z.string().min(1).max(255),
  message: z.string().min(1),
  data: z.record(z.unknown()).optional().nullable(),
});

export const updateNotificationSchema = z.object({
  is_read: z.boolean().optional(),
  read_at: z.date().optional().nullable(),
});

export const notificationQuerySchema = z.object({
  type: z.enum(['job_alert', 'application_status', 'message', 'system']).optional(),
  is_read: z.boolean().optional(),
  limit: z.number().int().positive().max(100).default(20),
  offset: z.number().int().nonnegative().default(0),
});

export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;
export type UpdateNotificationInput = z.infer<typeof updateNotificationSchema>;
export type NotificationQuery = z.infer<typeof notificationQuerySchema>;
