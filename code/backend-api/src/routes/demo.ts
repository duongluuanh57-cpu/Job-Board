/**
 * Demo Routes
 * Endpoints for testing real-time features
 * Only available in development/testing environments
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { authenticate } from '../middleware/auth.js';
import { notificationService } from '../services/notification.service.js';
import { wsManager } from '../services/websocket.manager.js';
import { env } from '../config/env.js';

export async function demoRoutes(app: FastifyInstance): Promise<void> {
  // Only enable demo routes in development/test environments
  if (env.NODE_ENV === 'production') {
    return;
  }

  // All routes require authentication
  app.addHook('onRequest', authenticate);

  /**
   * POST /api/v1/demo/send-notification
   * Send a test notification to the current user
   */
  app.post('/send-notification', async (request: FastifyRequest<{
    Body: {
      type?: 'job_alert' | 'application_status' | 'message' | 'system';
      title?: string;
      message?: string;
      data?: Record<string, string | number | boolean> | null;
    };
  }>, reply: FastifyReply) => {
    const userId = request.user!.userId;
    const { 
      type = 'system', 
      title = 'Test Notification', 
      message = 'This is a test notification from the demo API',
      data = null 
    } = request.body || {};

    const notification = await notificationService.create({
      user_id: userId,
      type,
      title,
      message,
      data,
    });

    return reply.send({
      data: notification,
      meta: {
        websocket_connected: wsManager.isUserConnected(userId),
        connection_count: wsManager.getUserConnectionCount(userId),
      },
    });
  });

  /**
   * POST /api/v1/demo/send-job-alert
   * Send a test job alert notification
   */
  app.post('/send-job-alert', async (request: FastifyRequest<{
    Body: {
      job_id?: number;
      job_title?: string;
      company_name?: string;
    };
  }>, reply: FastifyReply) => {
    const userId = request.user!.userId;
    const { 
      job_id = 123, 
      job_title = 'Senior Software Engineer',
      company_name = 'Tech Company Inc.'
    } = request.body || {};

    const notification = await notificationService.sendJobAlert(
      userId,
      job_id,
      `${job_title} at ${company_name}`
    );

    return reply.send({
      data: notification,
      meta: {
        websocket_connected: wsManager.isUserConnected(userId),
      },
    });
  });

  /**
   * POST /api/v1/demo/send-application-status
   * Send a test application status notification
   */
  app.post('/send-application-status', async (request: FastifyRequest<{
    Body: {
      job_id?: number;
      job_title?: string;
      status?: string;
    };
  }>, reply: FastifyReply) => {
    const userId = request.user!.userId;
    const { 
      job_id = 123, 
      job_title = 'Senior Software Engineer',
      status = 'reviewed'
    } = request.body || {};

    const notification = await notificationService.sendApplicationStatus(
      userId,
      job_id,
      job_title,
      status
    );

    return reply.send({
      data: notification,
      meta: {
        websocket_connected: wsManager.isUserConnected(userId),
      },
    });
  });

  /**
   * POST /api/v1/demo/broadcast
   * Broadcast a message to all connected users (admin only)
   */
  app.post('/broadcast', async (request: FastifyRequest<{
    Body: {
      message?: string;
      type?: string;
    };
  }>, reply: FastifyReply) => {
    const userRole = request.user!.role;

    // Only admins can broadcast
    if (userRole !== 'admin' && userRole !== 'subadmin') {
      return reply.status(403).send({
        error: 'Only admins can broadcast messages',
      });
    }

    const { 
      message = 'System maintenance will begin in 10 minutes',
      type = 'system'
    } = request.body || {};

    // Broadcast via WebSocket
    wsManager.broadcast({
      type: 'system',
      payload: { message, broadcast_type: type },
    });

    return reply.send({
      data: {
        message: 'Broadcast sent successfully',
        recipients: wsManager.getConnectionCount(),
        users: wsManager.getUserCount(),
      },
    });
  });

  /**
   * GET /api/v1/demo/websocket-stats
   * Get WebSocket connection statistics
   */
  app.get('/websocket-stats', async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = request.user!.userId;

    return reply.send({
      data: {
        total_connections: wsManager.getConnectionCount(),
        total_users: wsManager.getUserCount(),
        current_user: {
          user_id: userId,
          connected: wsManager.isUserConnected(userId),
          connection_count: wsManager.getUserConnectionCount(userId),
        },
      },
    });
  });

  /**
   * POST /api/v1/demo/bulk-notifications
   * Send bulk notifications for testing
   */
  app.post('/bulk-notifications', async (request: FastifyRequest<{
    Body: {
      count?: number;
      delay?: number;
    };
  }>, reply: FastifyReply) => {
    const userId = request.user!.userId;
    const { count = 5, delay = 1000 } = request.body || {};

    // Validate limits
    if (count > 20) {
      return reply.status(400).send({
        error: 'Maximum 20 notifications allowed',
      });
    }

    // Send notifications with delay
    for (let i = 1; i <= count; i++) {
      setTimeout(async () => {
        try {
          await notificationService.create({
            user_id: userId,
            type: 'system',
            title: `Bulk Notification ${i}`,
            message: `This is bulk notification ${i} of ${count}`,
            data: { sequence: i, total: count },
          });
        } catch (error) {
          console.error(`Failed to send bulk notification ${i}:`, error);
        }
      }, delay * (i - 1));
    }

    return reply.send({
      data: {
        message: `Sending ${count} notifications with ${delay}ms delay`,
        count,
        delay,
        websocket_connected: wsManager.isUserConnected(userId),
      },
    });
  });
}