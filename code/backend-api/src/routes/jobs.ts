import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { JobService } from '../services/job.service.js';
import type { CreateJobData, UpdateJobData } from '../types/job.js';

import type { RouteHandler, APIResponse } from '../types/api.js';
import type { JobResponse } from '../types/job.js';
import { ValidationError } from '../utils/errors.js';

// Validation schemas
export const createJobSchema = z.object({
  company_id: z.number().int().positive('Company ID phải là số dương'),
  title: z.string().min(5, 'Tiêu đề phải có ít nhất 5 ký tự').max(255, 'Tiêu đề không được quá 255 ký tự'),
  slug: z.string().min(3, 'Slug phải có ít nhất 3 ký tự').max(255, 'Slug không được quá 255 ký tự'),
  description: z.string().min(20, 'Mô tả phải có ít nhất 20 ký tự'),
  requirements: z.string().optional(),
  benefits: z.string().optional(),
  salary_min: z.number().min(0).optional(),
  salary_max: z.number().min(0).optional(),
  salary_currency: z.string().length(3).default('VND'),
  salary_period: z.enum(['hour', 'day', 'month', 'year']).default('month'),
  salary_negotiable: z.boolean().default(false),
  location: z.string().min(2, 'Địa điểm phải có ít nhất 2 ký tự').max(255),
  work_type: z.enum(['onsite', 'remote', 'hybrid']).default('onsite'),
  experience_min: z.number().int().min(0).optional(),
  experience_max: z.number().int().min(0).optional(),
  experience_level: z.enum(['fresher', 'junior', 'middle', 'senior', 'all']).default('all'),
  job_type: z.enum(['full-time', 'part-time', 'contract', 'internship']).default('full-time'),
  positions_available: z.number().int().min(1).default(1),
  deadline: z.string().datetime().optional().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
  status: z.enum(['draft', 'published', 'closed', 'expired']).default('draft'),
  badge: z.enum(['hot', 'new', 'urgent']).nullable().optional(),
});

// Schema inference từ Zod (Advanced TypeScript Pattern)
export type InferredJobSchema = z.infer<typeof createJobSchema>;

const updateJobSchema = createJobSchema.partial().omit({ company_id: true });

const paginationSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).default(20),
});

const filterSchema = z.object({
  status: z.enum(['draft', 'published', 'closed', 'expired']).optional(),
  location: z.string().optional(),
  work_type: z.enum(['onsite', 'remote', 'hybrid']).optional(),
  experience_level: z.enum(['fresher', 'junior', 'middle', 'senior', 'all']).optional(),
  job_type: z.enum(['full-time', 'part-time', 'contract', 'internship']).optional(),
  badge: z.enum(['hot', 'new', 'urgent']).optional(),
  company_id: z.coerce.number().int().positive().optional(),
  search: z.string().optional(),
});

const updateStatusSchema = z.object({
  status: z.enum(['draft', 'published', 'closed', 'expired']),
});

export async function jobRoutes(app: FastifyInstance): Promise<void> {
  const jobService = new JobService();

  // GET /api/v1/jobs - List all jobs with filters (protected, admin)
  app.get('/', {
    preHandler: app.authenticate,
  }, async (request, reply) => {
    const paginationParsed = paginationSchema.safeParse(request.query);
    const filterParsed = filterSchema.safeParse(request.query);

    if (!paginationParsed.success) {
      throw new ValidationError('Invalid pagination', paginationParsed.error.errors);
    }

    const result = await jobService.list(paginationParsed.data, filterParsed.success ? filterParsed.data : {});

    return reply.send({
      data: result.data,
      meta: {
        has_next: result.has_next,
        has_prev: result.has_prev,
        next_cursor: result.next_cursor,
        prev_cursor: result.prev_cursor,
      },
    });
  });

  // GET /api/v1/jobs/published - Get published jobs (public)
  const getPublishedJobsHandler: RouteHandler<unknown, { limit?: string }, unknown, APIResponse<JobResponse[]>> = async (request, reply) => {
    const { limit } = (request.query || {}) as { limit?: string };
    const parsedLimit = limit ? parseInt(limit, 10) : 20;
    
    // Set response caching for 5 minutes
    reply.header('Cache-Control', 'public, max-age=300');
    
    const jobs = await jobService.getPublishedJobs(parsedLimit);

    return reply.send({
      data: jobs,
    });
  };

  app.get('/published', getPublishedJobsHandler);

  // GET /api/v1/jobs/trending - Get trending jobs (public)
  app.get('/trending', async (request, reply) => {
    const { limit } = request.query as { limit?: string };
    const parsedLimit = limit ? parseInt(limit, 10) : 10;
    
    // Set response caching for 5 minutes
    reply.header('Cache-Control', 'public, max-age=300');
    
    const jobs = await jobService.getTrendingJobs(parsedLimit);

    return reply.send({
      data: jobs,
    });
  });

  // GET /api/v1/jobs/badge/:badge - Get jobs by badge (public)
  app.get('/badge/:badge', async (request, reply) => {
    const { badge } = request.params as { badge: string };
    const { limit } = request.query as { limit?: string };
    
    if (!['hot', 'new', 'urgent'].includes(badge)) {
      throw new ValidationError('Invalid badge', []);
    }
    
    const parsedLimit = limit ? parseInt(limit, 10) : 10;
    const jobs = await jobService.getJobsByBadge(badge as 'hot' | 'new' | 'urgent', parsedLimit);

    return reply.send({
      data: jobs,
    });
  });

  // GET /api/v1/jobs/slug/:slug - Get job by slug (public, increments view)
  const getJobBySlugHandler: RouteHandler<{ slug: string }, unknown, unknown, APIResponse<JobResponse>> = async (request, reply) => {
    const { slug } = (request.params || {}) as { slug: string };
    const job = await jobService.getBySlug(slug, true);

    return reply.send({
      data: job,
    });
  };
  app.get('/slug/:slug', getJobBySlugHandler);

  // GET /api/v1/jobs/:id - Get job by ID (public, increments view)
  const getJobByIdHandler: RouteHandler<{ id: string }, unknown, unknown, APIResponse<JobResponse>> = async (request, reply) => {
    const { id } = (request.params || {}) as { id: string };
    const job = await jobService.getById(parseInt(id, 10), true);

    return reply.send({
      data: job,
    });
  };
  app.get('/:id', getJobByIdHandler);

  // POST /api/v1/jobs - Create job (protected)
  const createJobHandler: RouteHandler<unknown, unknown, InferredJobSchema, APIResponse<JobResponse>> = async (request, reply) => {
    const parsed = createJobSchema.safeParse(request.body);

    if (!parsed.success) {
      throw new ValidationError('Validation failed', parsed.error.errors);
    }

    // Convert deadline string to Date if provided
    const data: CreateJobData = { ...parsed.data } as CreateJobData;
    if (parsed.data.deadline) {
      (data as CreateJobData & { deadline?: Date }).deadline = new Date(parsed.data.deadline);
    }

    const job = await jobService.create(data);

    return reply.status(201).send({
      data: job,
    });
  };

  app.post('/', {
    preHandler: app.authenticate,
  }, createJobHandler);

  // PATCH /api/v1/jobs/:id - Update job (protected)
  app.patch('/:id', {
    preHandler: app.authenticate,
  }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = updateJobSchema.safeParse(request.body);

    if (!parsed.success) {
      throw new ValidationError('Validation failed', parsed.error.errors);
    }

    // Convert deadline string to Date if provided
    const data: UpdateJobData = { ...parsed.data } as UpdateJobData;
    if (parsed.data.deadline) {
      (data as UpdateJobData & { deadline?: Date }).deadline = new Date(parsed.data.deadline);
    }

    const job = await jobService.update(parseInt(id, 10), data);

    return reply.send({
      data: job,
    });
  });

  // PATCH /api/v1/jobs/:id/status - Update job status (protected)
  app.patch('/:id/status', {
    preHandler: app.authenticate,
  }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = updateStatusSchema.safeParse(request.body);

    if (!parsed.success) {
      throw new ValidationError('Validation failed', parsed.error.errors);
    }

    const job = await jobService.updateStatus(parseInt(id, 10), parsed.data.status);

    return reply.send({
      data: job,
    });
  });

  // DELETE /api/v1/jobs/:id - Delete job (protected)
  app.delete('/:id', {
    preHandler: app.authenticate,
  }, async (request, reply) => {
    const { id } = request.params as { id: string };
    await jobService.delete(parseInt(id, 10));

    return reply.status(204).send();
  });

  // POST /api/v1/jobs/:id/apply - Increment application count (protected)
  app.post('/:id/apply', {
    preHandler: app.authenticate,
  }, async (request, reply) => {
    const { id } = request.params as { id: string };
    await jobService.incrementApplications(parseInt(id, 10));

    return reply.send({
      data: {
        message: 'Application count incremented',
      },
    });
  });
}
