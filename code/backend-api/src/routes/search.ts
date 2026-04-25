/**
 * Search Routes
 * API endpoints for search functionality
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { searchService } from '../services/search.service.js';
import { authenticate, requireAuth } from '../middleware/auth.js';

// Validation schemas
const searchQuerySchema = z.object({
  q: z.string().min(1).max(500).optional(),
  location: z.string().optional(),
  work_type: z.enum(['onsite', 'remote', 'hybrid']).optional(),
  job_type: z.enum(['full-time', 'part-time', 'contract', 'internship']).optional(),
  experience_level: z.enum(['fresher', 'junior', 'middle', 'senior', 'all']).optional(),
  salary_min: z.coerce.number().min(0).optional(),
  salary_max: z.coerce.number().min(0).optional(),
  company_id: z.coerce.number().positive().optional(),
  page: z.coerce.number().positive().default(1),
  limit: z.coerce.number().positive().max(100).default(20),
});

const suggestionsQuerySchema = z.object({
  q: z.string().min(2).max(500),
  limit: z.coerce.number().positive().max(50).default(10),
});

const clickBodySchema = z.object({
  search_id: z.number().positive(),
  job_id: z.number().positive(),
});

export async function searchRoutes(app: FastifyInstance) {
  /**
   * POST /api/v1/search
   * Full-text search for jobs
   */
  app.post('/search', async (request: FastifyRequest, reply: FastifyReply) => {
    const query = searchQuerySchema.parse(request.query);
    
    const userId = request.user?.userId;
    const sessionId = request.headers['x-session-id'] as string;
    const ipAddress = request.ip;
    const userAgent = request.headers['user-agent'];

    const results = await searchService.search({
      query: query.q || '',
      filters: {
        location: query.location,
        work_type: query.work_type,
        job_type: query.job_type,
        experience_level: query.experience_level,
        salary_min: query.salary_min,
        salary_max: query.salary_max,
        company_id: query.company_id,
      },
      page: query.page,
      limit: query.limit,
      userId,
      sessionId,
      ipAddress,
      userAgent,
    });

    return reply.send({
      data: results.results,
      meta: {
        total: results.total,
        page: results.page,
        limit: results.limit,
        total_pages: results.total_pages,
      },
    });
  });

  /**
   * GET /api/v1/search/suggestions
   * Get search suggestions (autocomplete)
   */
  app.get('/search/suggestions', async (request: FastifyRequest, reply: FastifyReply) => {
    const query = suggestionsQuerySchema.parse(request.query);
    
    const suggestions = await searchService.getSuggestions(query.q, query.limit);

    return reply.send({
      data: suggestions,
    });
  });

  /**
   * GET /api/v1/search/popular
   * Get popular searches
   */
  app.get('/search/popular', async (request: FastifyRequest, reply: FastifyReply) => {
    const { limit = 10 } = request.query as { limit?: number };
    
    const popular = await searchService.getPopularSearches(limit);

    return reply.send({
      data: popular,
    });
  });

  /**
   * GET /api/v1/search/trending
   * Get trending searches (last 7 days)
   */
  app.get('/search/trending', async (request: FastifyRequest, reply: FastifyReply) => {
    const { limit = 10 } = request.query as { limit?: number };
    
    const trending = await searchService.getTrendingSearches(limit);

    return reply.send({
      data: trending,
    });
  });

  /**
   * POST /api/v1/search/click
   * Record search result click
   */
  app.post('/search/click', async (request: FastifyRequest, reply: FastifyReply) => {
    const body = clickBodySchema.parse(request.body);
    
    await searchService.recordClick(body.search_id, body.job_id);

    return reply.send({
      data: { success: true },
    });
  });

  /**
   * GET /api/v1/search/history
   * Get user search history (authenticated)
   */
  app.get(
    '/search/history',
    { preHandler: authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const userId = requireAuth(request).userId;
      const { limit = 20 } = request.query as { limit?: number };
      
      const history = await searchService.getUserSearchHistory(userId, limit);

      return reply.send({
        data: history,
      });
    }
  );

  /**
   * DELETE /api/v1/search/cache
   * Clear search cache (admin only)
   */
  app.delete(
    '/search/cache',
    { preHandler: authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = requireAuth(request);
      
      if (user.role !== 'admin') {
        return reply.status(403).send({
          error: 'Forbidden',
          message: 'Admin access required',
        });
      }

      await searchService.clearSearchCache();

      return reply.send({
        data: { success: true, message: 'Search cache cleared' },
      });
    }
  );
}
