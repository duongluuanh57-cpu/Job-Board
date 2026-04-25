/**
 * Notification Routes
 * API endpoints for notification management
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { notificationService } from '../services/notification.service.js';
import { authenticate } from '../middleware/auth.js';
import { 
  createNotificationSchema, 
  notificationQuerySchema
} from '../types/notification.js';
import { NotFoundError, ForbiddenError } from '../utils/errors.js';

export async function notificationRoutes(app: FastifyInstance): Promise<void> {
  // All routes require authentication
  app.addHook('onRequest', authenticate);

  /**
   * GET /api/v1/notifications
   * Get user's notifications with filters
   */
  app.get('/', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.user!.userId;
    
    // Parse and validate query parameters
    const query = notificationQuerySchema.parse({
      type: (request.query as Record<string, unknown>).type,
      is_read: (request.query as Record<string, unknown>).is_read === 'true' ? true : 
               (request.query as Record<string, unknown>).is_read === 'false' ? false : undefined,
      limit: (request.query as Record<string, unknown>).limit ? parseInt((request.query as Record<string, unknown>).limit as string) : 20,
      offset: (request.query as Record<string, unknown>).offset ? parseInt((request.query as Record<string, unknown>).offset as string) : 0,
    });

    const result = await notificationService.getByUserId(userId, query);

    return reply.send({
      data: result.notifications,
      meta: {
        total: result.total,
        unread_count: result.unread_count,
        limit: query.limit,
        offset: query.offset,
      },
    });
  });

  /**
   * GET /api/v1/notifications/unread-count
   * Get unread notification count
   */
  app.get('/unread-count', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.user!.userId;
    const count = await notificationService.getUnreadCount(userId);

    return reply.send({
      data: { count },
    });
  });

  /**
   * GET /api/v1/notifications/:id
   * Get specific notification
   */
  app.get('/:id', async (request: FastifyRequest<{
    Params: { id: string };
  }>, reply: FastifyReply) => {
    const userId = request.user!.userId;
    const notificationId = parseInt(request.params.id);

    const notification = await notificationService.getById(notificationId, userId);

    if (!notification) {
      throw new NotFoundError('Notification not found');
    }

    return reply.send({
      data: notification,
    });
  });

  /**
   * POST /api/v1/notifications
   * Create notification (admin only)
   */
  app.post('/', async (request: FastifyRequest, reply: FastifyReply) => {
    const userRole = request.user!.role;

    // Only admins can create notifications manually
    if (userRole !== 'admin' && userRole !== 'subadmin') {
      throw new ForbiddenError('Only admins can create notifications');
    }

    const input = createNotificationSchema.parse(request.body);
    const notification = await notificationService.create(input);

    return reply.status(201).send({
      data: notification,
    });
  });

  /**
   * PATCH /api/v1/notifications/:id/read
   * Mark notification as read
   */
  app.patch('/:id/read', async (request: FastifyRequest<{
    Params: { id: string };
  }>, reply: FastifyReply) => {
    const userId = request.user!.userId;
    const notificationId = parseInt(request.params.id);

    const success = await notificationService.markAsRead(notificationId, userId);

    if (!success) {
      throw new NotFoundError('Notification not found');
    }

    return reply.send({
      data: { success: true },
    });
  });

  /**
   * PATCH /api/v1/notifications/read-all
   * Mark all notifications as read
   */
  app.patch('/read-all', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.user!.userId;
    const count = await notificationService.markAllAsRead(userId);

    return reply.send({
      data: { 
        success: true,
        count,
      },
    });
  });

  /**
   * DELETE /api/v1/notifications/:id
   * Delete notification
   */
  app.delete('/:id', async (request: FastifyRequest<{
    Params: { id: string };
  }>, reply: FastifyReply) => {
    const userId = request.user!.userId;
    const notificationId = parseInt(request.params.id);

    const success = await notificationService.delete(notificationId, userId);

    if (!success) {
      throw new NotFoundError('Notification not found');
    }

    return reply.status(204).send();
  });
}
