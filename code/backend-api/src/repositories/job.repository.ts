import type { Pool } from 'mysql2/promise';
import { BaseRepository, type CursorPaginationResult } from './base.repository.js';
import type { PaginationQuery } from '../types/api.js';
import type { JobRow, JobFilters } from '../types/job.js';
import { trackDatabaseQuery } from '../utils/metrics-helpers.js';
import type { FastifyRequest } from 'fastify';

export class JobRepository extends BaseRepository<JobRow> {
  constructor(writerPool?: Pool, readerPool?: Pool) {
    super('jobs', writerPool, readerPool);
  }

  async findBySlug(slug: string, req?: FastifyRequest): Promise<JobRow | null> {
    const [rows] = await trackDatabaseQuery('SELECT', this.tableName, async () => {
      return await this.readerPool.execute<JobRow[]>(
        'SELECT * FROM jobs WHERE slug = ? AND deleted_at IS NULL',
        [slug]
      );
    }, req);
    return rows[0] || null;
  }

  async findByIdWithCompany(id: number, req?: FastifyRequest): Promise<JobRow | null> {
    const [rows] = await trackDatabaseQuery('SELECT', this.tableName, async () => {
      return await this.readerPool.execute<JobRow[]>(
        `SELECT 
          j.*,
          c.name as company_name,
          c.logo_url as company_logo
        FROM jobs j
        LEFT JOIN companies c ON j.company_id = c.id
        WHERE j.id = ? AND j.deleted_at IS NULL`,
        [id]
      );
    }, req);
    return rows[0] || null;
  }

  async list(
    pagination: PaginationQuery,
    filters: JobFilters = {},
    req?: FastifyRequest
  ): Promise<CursorPaginationResult<JobRow>> {
    const conditions: string[] = ['j.deleted_at IS NULL'];
    const params: (string | number)[] = [];

    // Apply filters
    if (filters.status) {
      conditions.push('j.status = ?');
      params.push(filters.status);
    }

    if (filters.location) {
      conditions.push('j.location LIKE ?');
      params.push(`%${filters.location}%`);
    }

    if (filters.work_type) {
      conditions.push('j.work_type = ?');
      params.push(filters.work_type);
    }

    if (filters.experience_level) {
      conditions.push('j.experience_level = ?');
      params.push(filters.experience_level);
    }

    if (filters.job_type) {
      conditions.push('j.job_type = ?');
      params.push(filters.job_type);
    }

    if (filters.badge) {
      conditions.push('j.badge = ?');
      params.push(filters.badge);
    }

    if (filters.company_id) {
      conditions.push('j.company_id = ?');
      params.push(filters.company_id);
    }

    if (filters.search) {
      conditions.push('MATCH(j.title, j.description, j.location) AGAINST(? IN NATURAL LANGUAGE MODE)');
      params.push(filters.search);
    }

    // Cursor pagination
    if (pagination.cursor) {
      const cursorId = this.decodeCursor(pagination.cursor);
      if (cursorId) {
        conditions.push('j.id > ?');
        params.push(cursorId);
      }
    }

    const whereClause = conditions.join(' AND ');
    const query = `
      SELECT 
        j.*,
        c.name as company_name,
        c.logo_url as company_logo
      FROM ${this.tableName} j
      LEFT JOIN companies c ON j.company_id = c.id
      WHERE ${whereClause}
      ORDER BY j.id ASC`;

    return this.paginateByCursor(query, params, pagination, req);
  }

  async incrementViews(id: number, req?: FastifyRequest): Promise<void> {
    await trackDatabaseQuery('UPDATE', this.tableName, async () => {
      return await this.writerPool.execute(
        'UPDATE jobs SET views_count = views_count + 1, updated_at = NOW() WHERE id = ? AND deleted_at IS NULL',
        [id]
      );
    }, req);
  }

  async incrementApplications(id: number, req?: FastifyRequest): Promise<void> {
    await trackDatabaseQuery('UPDATE', this.tableName, async () => {
      return await this.writerPool.execute(
        'UPDATE jobs SET applications_count = applications_count + 1, updated_at = NOW() WHERE id = ? AND deleted_at IS NULL',
        [id]
      );
    }, req);
  }

  async updateStatus(id: number, status: 'draft' | 'published' | 'closed' | 'expired', req?: FastifyRequest): Promise<void> {
    const published_at = status === 'published' ? 'NOW()' : 'NULL';
    await trackDatabaseQuery('UPDATE', this.tableName, async () => {
      return await this.writerPool.execute(
        `UPDATE jobs SET status = ?, published_at = ${published_at}, updated_at = NOW() WHERE id = ? AND deleted_at IS NULL`,
        [status, id]
      );
    }, req);
  }

  async getPublishedJobs(limit: number = 20, req?: FastifyRequest): Promise<JobRow[]> {
    const [rows] = await trackDatabaseQuery('SELECT', this.tableName, async () => {
      return await this.readerPool.execute<JobRow[]>(
        `SELECT j.*, c.name as company_name, c.logo_url as company_logo 
         FROM jobs j 
         LEFT JOIN companies c ON j.company_id = c.id 
         WHERE j.status = "published" 
           AND j.deleted_at IS NULL 
           AND (j.deadline IS NULL OR j.deadline >= CURDATE()) 
         ORDER BY j.published_at DESC 
         LIMIT ${Number(limit)}`
      );
    }, req);
    return rows;
  }

  async getTrendingJobs(limit: number = 10, req?: FastifyRequest): Promise<JobRow[]> {
    const [rows] = await trackDatabaseQuery('SELECT', this.tableName, async () => {
      return await this.readerPool.execute<JobRow[]>(
        `SELECT 
          j.*,
          c.name as company_name,
          c.logo_url as company_logo
        FROM jobs j
        LEFT JOIN companies c ON j.company_id = c.id
        WHERE j.status = 'published' 
          AND j.deleted_at IS NULL
          AND (j.deadline IS NULL OR j.deadline >= CURDATE())
        ORDER BY j.views_count DESC, j.applications_count DESC
        LIMIT ${Number(limit)}`
      );
    }, req);
    return rows;
  }

  async getJobsByBadge(badge: 'hot' | 'new' | 'urgent', limit: number = 10, req?: FastifyRequest): Promise<JobRow[]> {
    const [rows] = await trackDatabaseQuery('SELECT', this.tableName, async () => {
      return await this.readerPool.execute<JobRow[]>(
        `SELECT 
          j.*,
          c.name as company_name,
          c.logo_url as company_logo
        FROM jobs j
        LEFT JOIN companies c ON j.company_id = c.id
        WHERE j.status = 'published' 
          AND j.badge = ?
          AND j.deleted_at IS NULL
          AND (j.deadline IS NULL OR j.deadline >= CURDATE())
        ORDER BY j.published_at DESC
        LIMIT ${Number(limit)}`,
        [badge]
      );
    }, req);
    return rows;
  }
}

export const jobRepository = new JobRepository();
