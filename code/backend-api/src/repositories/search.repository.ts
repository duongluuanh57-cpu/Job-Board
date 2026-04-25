/**
 * Search Repository
 * Handles full-text search operations using MySQL FULLTEXT index
 */

import { getWriter, getReader } from '../config/database.js';
import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { trackDatabaseQuery } from '../utils/metrics-helpers.js';
import type { FastifyRequest } from 'fastify';

export interface SearchFilters {
  location?: string;
  work_type?: 'onsite' | 'remote' | 'hybrid';
  job_type?: 'full-time' | 'part-time' | 'contract' | 'internship';
  experience_level?: 'fresher' | 'junior' | 'middle' | 'senior' | 'all';
  salary_min?: number;
  salary_max?: number;
  company_id?: number;
}

export interface SearchResult {
  id: number;
  title: string;
  slug: string;
  description: string;
  company_id: number;
  company_name?: string;
  location: string;
  work_type: string;
  job_type: string;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  experience_level: string;
  status: string;
  badge: string | null;
  views_count: number;
  applications_count: number;
  published_at: Date;
  relevance_score: number;
}

export interface SearchHistoryEntry {
  id?: number;
  user_id: number | null;
  search_query: string;
  search_type: 'keyword' | 'location' | 'company' | 'advanced';
  filters: SearchFilters | null;
  results_count: number;
  clicked_job_id: number | null;
  session_id: string | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at?: Date;
}

export interface PopularSearch {
  search_query: string;
  search_count: number;
  click_count: number;
  last_searched_at: Date;
}

export class SearchRepository {
  private get writerPool() {
    return getWriter();
  }

  private get readerPool() {
    return getReader();
  }

  /**
   * Full-text search for jobs using MySQL FULLTEXT index
   */
  async searchJobs(
    query: string,
    filters: SearchFilters = {},
    limit: number = 20,
    offset: number = 0,
    req?: FastifyRequest
  ): Promise<SearchResult[]> {
    const conditions: string[] = ['j.status = ? AND j.deleted_at IS NULL'];
    const params: (string | number)[] = ['published'];

    // Full-text search on title, description, and location
    if (query && query.trim()) {
      // Use Boolean Mode if query contains special operators, otherwise Natural Language
      const isBoolean = /[+\-><()~*"]/.test(query);
      const mode = isBoolean ? 'IN BOOLEAN MODE' : 'IN NATURAL LANGUAGE MODE';
      
      conditions.push(`MATCH(j.title, j.description, j.location) AGAINST(? ${mode})`);
      params.push(query.trim());
    }

    // Apply specific filters
    if (filters.location && (!query || !query.includes(filters.location))) {
      // If location is provided separately and NOT already part of the search query
      conditions.push('MATCH(j.location) AGAINST(? IN NATURAL LANGUAGE MODE)');
      params.push(filters.location);
    }

    if (filters.work_type) {
      conditions.push('j.work_type = ?');
      params.push(filters.work_type);
    }

    if (filters.job_type) {
      conditions.push('j.job_type = ?');
      params.push(filters.job_type);
    }

    if (filters.experience_level) {
      conditions.push('(j.experience_level = ? OR j.experience_level = ?)');
      params.push(filters.experience_level, 'all');
    }

    if (filters.salary_min !== undefined) {
      conditions.push('(j.salary_max IS NULL OR j.salary_max >= ?)');
      params.push(filters.salary_min);
    }

    if (filters.salary_max !== undefined) {
      conditions.push('(j.salary_min IS NULL OR j.salary_min <= ?)');
      params.push(filters.salary_max);
    }

    if (filters.company_id) {
      conditions.push('j.company_id = ?');
      params.push(filters.company_id);
    }

    const whereClause = conditions.join(' AND ');

    // Calculate relevance score
    let relevanceScore = '0';
    if (query && query.trim()) {
      const isBoolean = /[+\-><()~*"]/.test(query);
      const mode = isBoolean ? 'IN BOOLEAN MODE' : 'IN NATURAL LANGUAGE MODE';
      relevanceScore = `MATCH(j.title, j.description, j.location) AGAINST(? ${mode})`;
      params.push(query.trim());
    }

    const sql = `
      SELECT 
        j.id,
        j.title,
        j.slug,
        j.description,
        j.company_id,
        c.name as company_name,
        j.location,
        j.work_type,
        j.job_type,
        j.salary_min,
        j.salary_max,
        j.salary_currency,
        j.experience_level,
        j.status,
        j.badge,
        j.views_count,
        j.applications_count,
        j.published_at,
        ${relevanceScore} as relevance_score
      FROM jobs j
      LEFT JOIN companies c ON j.company_id = c.id
      WHERE ${whereClause}
      ORDER BY relevance_score DESC, j.published_at DESC
      LIMIT ? OFFSET ?
    `;

    params.push(limit, offset);

    const [rows] = await trackDatabaseQuery('SEARCH', 'jobs', async () => {
      return await this.readerPool.query<RowDataPacket[]>(sql, params);
    }, req);
    return rows as SearchResult[];
  }

  /**
   * Count search results
   */
  async countSearchResults(query: string, filters: SearchFilters = {}, req?: FastifyRequest): Promise<number> {
    const conditions: string[] = ['j.status = ? AND j.deleted_at IS NULL'];
    const params: (string | number)[] = ['published'];

    if (query && query.trim()) {
      const isBoolean = /[+\-><()~*"]/.test(query);
      const mode = isBoolean ? 'IN BOOLEAN MODE' : 'IN NATURAL LANGUAGE MODE';
      conditions.push(`MATCH(j.title, j.description, j.location) AGAINST(? ${mode})`);
      params.push(query.trim());
    }

    if (filters.location && (!query || !query.includes(filters.location))) {
      conditions.push('MATCH(j.location) AGAINST(? IN NATURAL LANGUAGE MODE)');
      params.push(filters.location);
    }

    if (filters.work_type) {
      conditions.push('j.work_type = ?');
      params.push(filters.work_type);
    }

    if (filters.job_type) {
      conditions.push('j.job_type = ?');
      params.push(filters.job_type);
    }

    if (filters.experience_level) {
      conditions.push('(j.experience_level = ? OR j.experience_level = ?)');
      params.push(filters.experience_level, 'all');
    }

    if (filters.salary_min !== undefined) {
      conditions.push('(j.salary_max IS NULL OR j.salary_max >= ?)');
      params.push(filters.salary_min);
    }

    if (filters.salary_max !== undefined) {
      conditions.push('(j.salary_min IS NULL OR j.salary_min <= ?)');
      params.push(filters.salary_max);
    }

    if (filters.company_id) {
      conditions.push('j.company_id = ?');
      params.push(filters.company_id);
    }

    const whereClause = conditions.join(' AND ');

    const sql = `
      SELECT COUNT(*) as total
      FROM jobs j
      WHERE ${whereClause}
    `;

    const [rows] = await trackDatabaseQuery('COUNT', 'jobs', async () => {
      return await this.readerPool.query<RowDataPacket[]>(sql, params);
    }, req);
    return rows[0].total;
  }

  /**
   * Get search suggestions (autocomplete)
   */
  async getSearchSuggestions(query: string, limit: number = 10): Promise<string[]> {
    if (!query || query.trim().length < 2) {
      return [];
    }

    const sql = `
      SELECT DISTINCT j.title
      FROM jobs j
      WHERE j.status = 'published' 
        AND j.deleted_at IS NULL
        AND j.title LIKE ?
      ORDER BY j.views_count DESC, j.published_at DESC
      LIMIT ?
    `;

    const [rows] = await this.readerPool.query<RowDataPacket[]>(sql, [`%${query.trim()}%`, limit]);
    return rows.map((row: RowDataPacket) => row.title as string);
  }

  /**
   * Get popular search queries
   */
  async getPopularSearches(limit: number = 10): Promise<PopularSearch[]> {
    const sql = `
      SELECT search_query, search_count, click_count, last_searched_at
      FROM popular_searches
      ORDER BY search_count DESC, last_searched_at DESC
      LIMIT ?
    `;

    const [rows] = await this.readerPool.query<RowDataPacket[]>(sql, [limit]);
    return rows as PopularSearch[];
  }

  /**
   * Record search history
   */
  async recordSearch(entry: SearchHistoryEntry): Promise<number> {
    const sql = `
      INSERT INTO search_history (
        user_id, search_query, search_type, filters, results_count,
        clicked_job_id, session_id, ip_address, user_agent
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await this.writerPool.query<ResultSetHeader>(sql, [
      entry.user_id,
      entry.search_query,
      entry.search_type,
      entry.filters ? JSON.stringify(entry.filters) : null,
      entry.results_count,
      entry.clicked_job_id,
      entry.session_id,
      entry.ip_address,
      entry.user_agent,
    ]);

    // Update popular searches
    await this.updatePopularSearch(entry.search_query);

    return result.insertId;
  }

  /**
   * Update popular search count
   */
  private async updatePopularSearch(query: string): Promise<void> {
    const sql = `
      INSERT INTO popular_searches (search_query, search_count)
      VALUES (?, 1)
      ON DUPLICATE KEY UPDATE 
        search_count = search_count + 1,
        last_searched_at = CURRENT_TIMESTAMP
    `;

    await this.writerPool.query(sql, [query]);
  }

  /**
   * Update search click (when user clicks a result)
   */
  async updateSearchClick(searchHistoryId: number, jobId: number): Promise<void> {
    // Update search history
    const sql1 = `
      UPDATE search_history
      SET clicked_job_id = ?
      WHERE id = ?
    `;
    await this.writerPool.query(sql1, [jobId, searchHistoryId]);

    // Update popular searches click count
    const sql2 = `
      UPDATE popular_searches ps
      INNER JOIN search_history sh ON ps.search_query = sh.search_query
      SET ps.click_count = ps.click_count + 1
      WHERE sh.id = ?
    `;
    await this.writerPool.query(sql2, [searchHistoryId]);
  }

  /**
   * Get user search history
   */
  async getUserSearchHistory(userId: number, limit: number = 20): Promise<SearchHistoryEntry[]> {
    const sql = `
      SELECT 
        id, user_id, search_query, search_type, filters, results_count,
        clicked_job_id, session_id, ip_address, user_agent, created_at
      FROM search_history
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT ?
    `;

    const [rows] = await this.readerPool.query<RowDataPacket[]>(sql, [userId, limit]);
    return rows.map((row: RowDataPacket) => ({
      ...row,
      filters: row.filters ? JSON.parse(row.filters as string) : null,
    })) as SearchHistoryEntry[];
  }

  /**
   * Get trending searches (last 7 days)
   */
  async getTrendingSearches(limit: number = 10): Promise<PopularSearch[]> {
    const sql = `
      SELECT 
        search_query,
        COUNT(*) as search_count,
        SUM(CASE WHEN clicked_job_id IS NOT NULL THEN 1 ELSE 0 END) as click_count,
        MAX(created_at) as last_searched_at
      FROM search_history
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      GROUP BY search_query
      ORDER BY search_count DESC, click_count DESC
      LIMIT ?
    `;

    const [rows] = await this.readerPool.query<RowDataPacket[]>(sql, [limit]);
    return rows as PopularSearch[];
  }
}

export const searchRepository = new SearchRepository();
