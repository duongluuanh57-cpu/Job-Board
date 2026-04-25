/**
 * Analytics Routes
 * API endpoints for analytics and tracking
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { analyticsService } from '../services/analytics.service.js';
import { authenticate, requireAuth } from '../middleware/auth.js';

// Validation schemas
const trackViewBodySchema = z.object({
  job_id: z.number().positive(),
  session_id: z.string().optional(),
  referrer: z.string().optional(),
  view_duration: z.number().min(0).optional(),
});

const trackActivityBodySchema = z.object({
  activity_type: z.enum(['search', 'view', 'apply', 'save', 'share', 'login', 'profile_update']),
  entity_type: z.enum(['job', 'company', 'user', 'application']).optional(),
  entity_id: z.number().positive().optional(),
  metadata: z.record(z.union([z.string(), z.number(), z.boolean()])).optional(),
});

const jobAnalyticsQuerySchema = z.object({
  days: z.coerce.number().positive().max(365).default(30),
});

const performanceQuerySchema = z.object({
  start_date: z.string().optional(),
  end_date: z.string().optional(),
});

const topJobsQuerySchema = z.object({
  metric: z.enum(['views', 'applications', 'conversion']).default('views'),
  days: z.coerce.number().positive().max(365).default(30),
  limit: z.coerce.number().positive().max(100).default(10),
});

export async function analyticsRoutes(app: FastifyInstance) {
  /**
   * POST /api/v1/analytics/track/view
   * Track job view (public endpoint)
   */
  app.post('/track/view', async (request: FastifyRequest, reply: FastifyReply) => {
    const body = trackViewBodySchema.parse(request.body);
    const userId = request.user?.userId;
    const sessionId = body.session_id || (request.headers['x-session-id'] as string);
    const ipAddress = request.ip;
    const userAgent = request.headers['user-agent'];

    await analyticsService.trackJobView({
      jobId: body.job_id,
      userId,
      sessionId,
      ipAddress,
      referrer: body.referrer,
      userAgent,
      viewDuration: body.view_duration,
    });

    return reply.send({
      data: { success: true },
    });
  });

  /**
   * POST /api/v1/analytics/track/activity
   * Track user activity (authenticated)
   */
  app.post(
    '/track/activity',
    { preHandler: authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = requireAuth(request);
      const body = trackActivityBodySchema.parse(request.body);
      const userId = user.userId;
      const ipAddress = request.ip;
      const userAgent = request.headers['user-agent'];

      await analyticsService.trackActivity({
        userId,
        activityType: body.activity_type,
        entityType: body.entity_type,
        entityId: body.entity_id,
        metadata: body.metadata,
        ipAddress,
        userAgent,
      });

      return reply.send({
        data: { success: true },
      });
    }
  );

  /**
   * GET /api/v1/analytics/jobs/:id
   * Get job analytics summary
   */
  app.get<{ Params: { id: string } }>(
    '/jobs/:id',
    { preHandler: authenticate },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply) => {
      const jobId = parseInt(request.params.id);
      const query = jobAnalyticsQuerySchema.parse(request.query);
      const user = requireAuth(request);

      // Only job owner (employer) or admin can view analytics
      // TODO: Add job ownership check
      if (user.role !== 'employer' && user.role !== 'admin') {
        return reply.status(403).send({
          error: 'Forbidden',
          message: 'Only employers and admins can view job analytics',
        });
      }

      const analytics = await analyticsService.getJobAnalytics(jobId, query.days);

      return reply.send({
        data: analytics,
      });
    }
  );

  /**
   * GET /api/v1/analytics/jobs/:id/performance
   * Get job performance metrics over time
   */
  app.get<{ Params: { id: string } }>(
    '/jobs/:id/performance',
    { preHandler: authenticate },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply) => {
      const jobId = parseInt(request.params.id);
      const query = performanceQuerySchema.parse(request.query);
      const user = requireAuth(request);

      if (user.role !== 'employer' && user.role !== 'admin') {
        return reply.status(403).send({
          error: 'Forbidden',
          message: 'Only employers and admins can view job performance',
        });
      }

      const startDate = query.start_date ? new Date(query.start_date) : undefined;
      const endDate = query.end_date ? new Date(query.end_date) : undefined;

      const performance = await analyticsService.getJobPerformance(jobId, startDate, endDate);

      return reply.send({
        data: performance,
      });
    }
  );

  /**
   * GET /api/v1/analytics/users/:id/activity
   * Get user activity history
   */
  app.get<{ Params: { id: string } }>(
    '/users/:id/activity',
    { preHandler: authenticate },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply) => {
      const userId = parseInt(request.params.id);
      const { activity_type, limit = 50 } = request.query as {
        activity_type?: string;
        limit?: number;
      };
      const currentUser = requireAuth(request);

      // Users can only view their own activity, unless admin
      if (currentUser.userId !== userId && currentUser.role !== 'admin') {
        return reply.status(403).send({
          error: 'Forbidden',
          message: 'You can only view your own activity',
        });
      }

      const activity = await analyticsService.getUserActivity(
        userId,
        activity_type as 'search' | 'view' | 'apply' | 'save' | 'share' | 'login' | 'profile_update' | undefined,
        limit
      );

      return reply.send({
        data: activity,
      });
    }
  );

  /**
   * GET /api/v1/analytics/top-jobs
   * Get top performing jobs
   */
  app.get(
    '/top-jobs',
    { preHandler: authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const query = topJobsQuerySchema.parse(request.query);
      const user = requireAuth(request);

      // Only employers and admins can view top jobs
      if (user.role !== 'employer' && user.role !== 'admin') {
        return reply.status(403).send({
          error: 'Forbidden',
          message: 'Only employers and admins can view top jobs',
        });
      }

      const topJobs = await analyticsService.getTopPerformingJobs(
        query.metric,
        query.days,
        query.limit
      );

      return reply.send({
        data: topJobs,
      });
    }
  );

  /**
   * GET /api/v1/analytics/platform
   * Get platform-wide analytics (admin only)
   */
  app.get(
    '/platform',
    { preHandler: authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = requireAuth(request);
      const { days = 30 } = request.query as { days?: number };

      if (user.role !== 'admin') {
        return reply.status(403).send({
          error: 'Forbidden',
          message: 'Admin access required',
        });
      }

      const analytics = await analyticsService.getPlatformAnalytics(days);

      return reply.send({
        data: analytics,
      });
    }
  );

  /**
   * POST /api/v1/analytics/aggregate
   * Manually trigger daily aggregation (admin only)
   */
  app.post(
    '/aggregate',
    { preHandler: authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = requireAuth(request);
      const { date } = request.body as { date?: string };

      if (user.role !== 'admin') {
        return reply.status(403).send({
          error: 'Forbidden',
          message: 'Admin access required',
        });
      }

      const targetDate = date ? new Date(date) : undefined;
      await analyticsService.aggregateDailyMetrics(targetDate);

      return reply.send({
        data: { success: true, message: 'Daily metrics aggregated' },
      });
    }
  );

  /**
   * DELETE /api/v1/analytics/cache
   * Clear analytics cache (admin only)
   */
  app.delete(
    '/cache',
    { preHandler: authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = requireAuth(request);

      if (user.role !== 'admin') {
        return reply.status(403).send({
          error: 'Forbidden',
          message: 'Admin access required',
        });
      }

      await analyticsService.clearAnalyticsCache();

      return reply.send({
        data: { success: true, message: 'Analytics cache cleared' },
      });
    }
  );
}
