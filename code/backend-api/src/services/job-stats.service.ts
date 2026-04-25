/**
 * Job Stats Service - Phase 3, Task 3.3
 * 
 * Demonstrates optimized aggregation patterns using conditional aggregation
 * instead of multiple separate queries.
 */

import type { Pool } from 'mysql2/promise';
import { getReader } from '../config/database.js';
import { trackDatabaseQuery } from '../utils/metrics-helpers.js';
import type { FastifyRequest } from 'fastify';

export interface JobStats {
  total_jobs: number;
  published_jobs: number;
  draft_jobs: number;
  closed_jobs: number;
  expired_jobs: number;
  total_views: number;
  total_applications: number;
  avg_views_per_job: number;
  avg_applications_per_job: number;
}

export interface CompanyJobStats {
  company_id: number;
  company_name: string;
  total_jobs: number;
  published_jobs: number;
  draft_jobs: number;
  closed_jobs: number;
  total_views: number;
  total_applications: number;
  conversion_rate: number;
}

export interface UserApplicationStats {
  user_id: number;
  total_applications: number;
  pending_applications: number;
  accepted_applications: number;
  rejected_applications: number;
  withdrawn_applications: number;
  success_rate: number;
}

export class JobStatsService {
  private readerPool: Pool;

  constructor(readerPool?: Pool) {
    this.readerPool = readerPool || getReader();
  }

  /**
   * ✅ OPTIMIZED: Get job statistics using conditional aggregation
   * Single query instead of multiple separate queries
   */
  async getJobStats(req?: FastifyRequest): Promise<JobStats> {
    const [rows] = await trackDatabaseQuery('SELECT', 'jobs', async () => {
      return await this.readerPool.execute<any[]>(`
        SELECT 
          COUNT(*) as total_jobs,
          SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as published_jobs,
          SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft_jobs,
          SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) as closed_jobs,
          SUM(CASE WHEN status = 'expired' THEN 1 ELSE 0 END) as expired_jobs,
          SUM(views_count) as total_views,
          SUM(applications_count) as total_applications,
          ROUND(AVG(views_count), 2) as avg_views_per_job,
          ROUND(AVG(applications_count), 2) as avg_applications_per_job
        FROM jobs 
        WHERE deleted_at IS NULL
      `);
    }, req);

    return rows[0] as JobStats;
  }

  /**
   * ❌ BAD EXAMPLE: Multiple separate queries (N+1 pattern)
   * This is what we DON'T want to do
   */
  async getJobStatsInefficient(req?: FastifyRequest): Promise<JobStats> {
    // Multiple queries - inefficient!
    const [totalResult] = await trackDatabaseQuery('SELECT', 'jobs', async () => {
      return await this.readerPool.execute<any[]>(
        'SELECT COUNT(*) as count FROM jobs WHERE deleted_at IS NULL'
      );
    }, req);

    const [publishedResult] = await trackDatabaseQuery('SELECT', 'jobs', async () => {
      return await this.readerPool.execute<any[]>(
        'SELECT COUNT(*) as count FROM jobs WHERE status = ? AND deleted_at IS NULL',
        ['published']
      );
    }, req);

    const [draftResult] = await trackDatabaseQuery('SELECT', 'jobs', async () => {
      return await this.readerPool.execute<any[]>(
        'SELECT COUNT(*) as count FROM jobs WHERE status = ? AND deleted_at IS NULL',
        ['draft']
      );
    }, req);

    const [closedResult] = await trackDatabaseQuery('SELECT', 'jobs', async () => {
      return await this.readerPool.execute<any[]>(
        'SELECT COUNT(*) as count FROM jobs WHERE status = ? AND deleted_at IS NULL',
        ['closed']
      );
    }, req);

    const [expiredResult] = await trackDatabaseQuery('SELECT', 'jobs', async () => {
      return await this.readerPool.execute<any[]>(
        'SELECT COUNT(*) as count FROM jobs WHERE status = ? AND deleted_at IS NULL',
        ['expired']
      );
    }, req);

    const [viewsResult] = await trackDatabaseQuery('SELECT', 'jobs', async () => {
      return await this.readerPool.execute<any[]>(
        'SELECT SUM(views_count) as total FROM jobs WHERE deleted_at IS NULL'
      );
    }, req);

    const [applicationsResult] = await trackDatabaseQuery('SELECT', 'jobs', async () => {
      return await this.readerPool.execute<any[]>(
        'SELECT SUM(applications_count) as total FROM jobs WHERE deleted_at IS NULL'
      );
    }, req);

    // 7 separate queries! This will trigger N+1 detection
    return {
      total_jobs: totalResult[0].count,
      published_jobs: publishedResult[0].count,
      draft_jobs: draftResult[0].count,
      closed_jobs: closedResult[0].count,
      expired_jobs: expiredResult[0].count,
      total_views: viewsResult[0].total || 0,
      total_applications: applicationsResult[0].total || 0,
      avg_views_per_job: 0, // Would need another query
      avg_applications_per_job: 0, // Would need another query
    };
  }

  /**
   * ✅ OPTIMIZED: Get company job statistics with JOINs and conditional aggregation
   */
  async getCompanyJobStats(limit: number = 20, req?: FastifyRequest): Promise<CompanyJobStats[]> {
    const [rows] = await trackDatabaseQuery('SELECT', 'jobs', async () => {
      return await this.readerPool.execute<any[]>(`
        SELECT 
          c.id as company_id,
          c.name as company_name,
          COUNT(j.id) as total_jobs,
          SUM(CASE WHEN j.status = 'published' THEN 1 ELSE 0 END) as published_jobs,
          SUM(CASE WHEN j.status = 'draft' THEN 1 ELSE 0 END) as draft_jobs,
          SUM(CASE WHEN j.status = 'closed' THEN 1 ELSE 0 END) as closed_jobs,
          SUM(j.views_count) as total_views,
          SUM(j.applications_count) as total_applications,
          ROUND(
            CASE 
              WHEN SUM(j.views_count) > 0 
              THEN (SUM(j.applications_count) / SUM(j.views_count)) * 100 
              ELSE 0 
            END, 2
          ) as conversion_rate
        FROM companies c
        LEFT JOIN jobs j ON c.id = j.company_id AND j.deleted_at IS NULL
        WHERE c.deleted_at IS NULL
        GROUP BY c.id, c.name
        HAVING total_jobs > 0
        ORDER BY total_jobs DESC, total_views DESC
        LIMIT ${Number(limit)}
      `);
    }, req);

    return rows as CompanyJobStats[];
  }

  /**
   * ✅ OPTIMIZED: Get user application statistics with conditional aggregation
   */
  async getUserApplicationStats(userId: number, req?: FastifyRequest): Promise<UserApplicationStats> {
    const [rows] = await trackDatabaseQuery('SELECT', 'applications', async () => {
      return await this.readerPool.execute<any[]>(`
        SELECT 
          ? as user_id,
          COUNT(*) as total_applications,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_applications,
          SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) as accepted_applications,
          SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected_applications,
          SUM(CASE WHEN status = 'withdrawn' THEN 1 ELSE 0 END) as withdrawn_applications,
          ROUND(
            CASE 
              WHEN COUNT(*) > 0 
              THEN (SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) / COUNT(*)) * 100 
              ELSE 0 
            END, 2
          ) as success_rate
        FROM applications 
        WHERE user_id = ? AND deleted_at IS NULL
      `, [userId, userId]);
    }, req);

    return rows[0] as UserApplicationStats;
  }

  /**
   * ✅ OPTIMIZED: Batch load job stats for multiple jobs
   * Prevents N+1 queries when loading stats for multiple jobs
   */
  async batchLoadJobStats(jobIds: number[], req?: FastifyRequest): Promise<Map<number, { views: number; applications: number }>> {
    if (jobIds.length === 0) {
      return new Map();
    }

    const placeholders = jobIds.map(() => '?').join(',');
    const [rows] = await trackDatabaseQuery('SELECT', 'jobs', async () => {
      return await this.readerPool.execute<any[]>(`
        SELECT 
          id,
          views_count as views,
          applications_count as applications
        FROM jobs 
        WHERE id IN (${placeholders}) AND deleted_at IS NULL
      `, jobIds);
    }, req);

    const statsMap = new Map<number, { views: number; applications: number }>();
    for (const row of rows) {
      statsMap.set(row.id, {
        views: row.views,
        applications: row.applications,
      });
    }

    return statsMap;
  }

  /**
   * ❌ BAD EXAMPLE: Loading job stats one by one (N+1 pattern)
   */
  async loadJobStatsOneByOne(jobIds: number[], req?: FastifyRequest): Promise<Map<number, { views: number; applications: number }>> {
    const statsMap = new Map<number, { views: number; applications: number }>();

    // This creates N+1 queries - one for each job!
    for (const jobId of jobIds) {
      const [rows] = await trackDatabaseQuery('SELECT', 'jobs', async () => {
        return await this.readerPool.execute<any[]>(
          'SELECT views_count as views, applications_count as applications FROM jobs WHERE id = ? AND deleted_at IS NULL',
          [jobId]
        );
      }, req);

      if (rows[0]) {
        statsMap.set(jobId, {
          views: rows[0].views,
          applications: rows[0].applications,
        });
      }
    }

    return statsMap;
  }

  /**
   * ✅ OPTIMIZED: Get trending jobs with complex aggregation in single query
   */
  async getTrendingJobsWithStats(days: number = 7, limit: number = 10, req?: FastifyRequest): Promise<Array<{
    job_id: number;
    title: string;
    company_name: string;
    recent_views: number;
    recent_applications: number;
    total_views: number;
    total_applications: number;
    trend_score: number;
  }>> {
    const [rows] = await trackDatabaseQuery('SELECT', 'jobs', async () => {
      return await this.readerPool.execute<any[]>(`
        SELECT 
          j.id as job_id,
          j.title,
          c.name as company_name,
          j.views_count as total_views,
          j.applications_count as total_applications,
          COALESCE(recent_stats.recent_views, 0) as recent_views,
          COALESCE(recent_stats.recent_applications, 0) as recent_applications,
          -- Trend score: weighted combination of recent activity
          ROUND(
            (COALESCE(recent_stats.recent_views, 0) * 0.6) + 
            (COALESCE(recent_stats.recent_applications, 0) * 0.4)
          ) as trend_score
        FROM jobs j
        LEFT JOIN companies c ON j.company_id = c.id
        LEFT JOIN (
          SELECT 
            jv.job_id,
            COUNT(DISTINCT jv.id) as recent_views,
            COUNT(DISTINCT a.id) as recent_applications
          FROM job_views jv
          LEFT JOIN applications a ON jv.job_id = a.job_id 
            AND a.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
          WHERE jv.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
          GROUP BY jv.job_id
        ) recent_stats ON j.id = recent_stats.job_id
        WHERE j.status = 'published' 
          AND j.deleted_at IS NULL
          AND c.deleted_at IS NULL
        ORDER BY trend_score DESC, j.published_at DESC
        LIMIT ${Number(limit)}
      `, [days, days]);
    }, req);

    return rows;
  }
}

export const jobStatsService = new JobStatsService();