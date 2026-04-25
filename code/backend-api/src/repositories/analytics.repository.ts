/**
 * Analytics Repository
 * Handles analytics data collection and aggregation
 */

import { getWriter, getReader } from '../config/database.js';
import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';

export interface JobViewEntry {
  id?: number;
  job_id: number;
  user_id: number | null;
  session_id: string | null;
  ip_address: string | null;
  referrer: string | null;
  user_agent: string | null;
  view_duration: number | null;
  created_at?: Date;
}

export interface UserActivityEntry {
  id?: number;
  user_id: number;
  activity_type: 'search' | 'view' | 'apply' | 'save' | 'share' | 'login' | 'profile_update';
  entity_type: 'job' | 'company' | 'user' | 'application' | null;
  entity_id: number | null;
  metadata: Record<string, string | number | boolean> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at?: Date;
}

export interface JobPerformance {
  id?: number;
  job_id: number;
  date: string;
  views_total: number;
  views_unique: number;
  views_anonymous: number;
  views_authenticated: number;
  avg_view_duration: number | null;
  applications_count: number;
  saves_count: number;
  shares_count: number;
  view_to_apply_rate: number | null;
  search_to_view_rate: number | null;
  source_search: number;
  source_direct: number;
  source_referral: number;
  source_social: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface AnalyticsSummary {
  total_views: number;
  unique_views: number;
  total_applications: number;
  conversion_rate: number;
  avg_view_duration: number;
  top_referrers: Array<{ referrer: string; count: number }>;
  views_by_date: Array<{ date: string; views: number }>;
}

export class AnalyticsRepository {
  private get writerPool() {
    return getWriter();
  }

  private get readerPool() {
    return getReader();
  }

  /**
   * Record a job view
   */
  async recordJobView(entry: JobViewEntry): Promise<number> {
    const sql = `
      INSERT INTO job_views (
        job_id, user_id, session_id, ip_address, referrer, user_agent, view_duration
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await this.writerPool.query<ResultSetHeader>(sql, [
      entry.job_id,
      entry.user_id,
      entry.session_id,
      entry.ip_address,
      entry.referrer,
      entry.user_agent,
      entry.view_duration,
    ]);

    // Increment job views count
    await this.incrementJobViews(entry.job_id);

    return result.insertId;
  }

  /**
   * Increment job views count in jobs table
   */
  private async incrementJobViews(jobId: number): Promise<void> {
    const sql = `
      UPDATE jobs
      SET views_count = views_count + 1
      WHERE id = ?
    `;
    await this.writerPool.query(sql, [jobId]);
  }

  /**
   * Record user activity
   */
  async recordActivity(entry: UserActivityEntry): Promise<number> {
    const sql = `
      INSERT INTO user_activity (
        user_id, activity_type, entity_type, entity_id, metadata, ip_address, user_agent
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await this.writerPool.query<ResultSetHeader>(sql, [
      entry.user_id,
      entry.activity_type,
      entry.entity_type,
      entry.entity_id,
      entry.metadata ? JSON.stringify(entry.metadata) : null,
      entry.ip_address,
      entry.user_agent,
    ]);

    return result.insertId;
  }

  /**
   * Get job views for a specific job
   */
  async getJobViews(
    jobId: number,
    startDate?: Date,
    endDate?: Date
  ): Promise<JobViewEntry[]> {
    let sql = `
      SELECT 
        id, job_id, user_id, session_id, ip_address, referrer, 
        user_agent, view_duration, created_at
      FROM job_views
      WHERE job_id = ?
    `;

    const params: (number | Date)[] = [jobId];

    if (startDate) {
      sql += ' AND created_at >= ?';
      params.push(startDate);
    }

    if (endDate) {
      sql += ' AND created_at <= ?';
      params.push(endDate);
    }

    sql += ' ORDER BY created_at DESC';

    const [rows] = await this.readerPool.query<RowDataPacket[]>(sql, params);
    return rows as JobViewEntry[];
  }

  /**
   * Get analytics summary for a job
   */
  async getJobAnalyticsSummary(
    jobId: number,
    days: number = 30
  ): Promise<AnalyticsSummary> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Total and unique views
    const viewsSql = `
      SELECT 
        COUNT(*) as total_views,
        COUNT(DISTINCT COALESCE(user_id, session_id, ip_address)) as unique_views,
        AVG(view_duration) as avg_view_duration
      FROM job_views
      WHERE job_id = ? AND created_at >= ?
    `;

    const [viewsRows] = await this.readerPool.query<RowDataPacket[]>(viewsSql, [jobId, startDate]);
    const viewsData = viewsRows[0];

    // Applications count
    const appsSql = `
      SELECT COUNT(*) as total_applications
      FROM applications
      WHERE job_id = ? AND created_at >= ?
    `;

    const [appsRows] = await this.readerPool.query<RowDataPacket[]>(appsSql, [jobId, startDate]);
    const appsData = appsRows[0];

    // Top referrers
    const referrersSql = `
      SELECT 
        COALESCE(referrer, 'Direct') as referrer,
        COUNT(*) as count
      FROM job_views
      WHERE job_id = ? AND created_at >= ?
      GROUP BY referrer
      ORDER BY count DESC
      LIMIT 10
    `;

    const [referrersRows] = await this.readerPool.query<RowDataPacket[]>(referrersSql, [jobId, startDate]);

    // Views by date
    const datesSql = `
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as views
      FROM job_views
      WHERE job_id = ? AND created_at >= ?
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `;

    const [datesRows] = await this.readerPool.query<RowDataPacket[]>(datesSql, [jobId, startDate]);

    const conversionRate = viewsData.total_views > 0
      ? (appsData.total_applications / viewsData.total_views) * 100
      : 0;

    return {
      total_views: viewsData.total_views || 0,
      unique_views: viewsData.unique_views || 0,
      total_applications: appsData.total_applications || 0,
      conversion_rate: Math.round(conversionRate * 100) / 100,
      avg_view_duration: Math.round(viewsData.avg_view_duration || 0),
      top_referrers: referrersRows as Array<{ referrer: string; count: number }>,
      views_by_date: datesRows.map((row: RowDataPacket) => ({
        date: row.date as string,
        views: row.views as number,
      })),
    };
  }

  /**
   * Aggregate daily job performance metrics
   * Should be run daily via cron job
   */
  async aggregateDailyPerformance(date?: Date): Promise<void> {
    const targetDate = date || new Date();
    const dateStr = targetDate.toISOString().split('T')[0];

    const sql = `
      INSERT INTO job_performance (
        job_id, date, views_total, views_unique, views_anonymous, views_authenticated,
        avg_view_duration, applications_count, saves_count, shares_count,
        view_to_apply_rate, source_search, source_direct, source_referral, source_social
      )
      SELECT 
        jv.job_id,
        ? as date,
        COUNT(*) as views_total,
        COUNT(DISTINCT COALESCE(jv.user_id, jv.session_id, jv.ip_address)) as views_unique,
        SUM(CASE WHEN jv.user_id IS NULL THEN 1 ELSE 0 END) as views_anonymous,
        SUM(CASE WHEN jv.user_id IS NOT NULL THEN 1 ELSE 0 END) as views_authenticated,
        AVG(jv.view_duration) as avg_view_duration,
        COALESCE(apps.count, 0) as applications_count,
        COALESCE(saves.count, 0) as saves_count,
        COALESCE(shares.count, 0) as shares_count,
        CASE 
          WHEN COUNT(*) > 0 THEN (COALESCE(apps.count, 0) / COUNT(*)) * 100
          ELSE 0
        END as view_to_apply_rate,
        SUM(CASE WHEN jv.referrer LIKE '%search%' THEN 1 ELSE 0 END) as source_search,
        SUM(CASE WHEN jv.referrer IS NULL THEN 1 ELSE 0 END) as source_direct,
        SUM(CASE WHEN jv.referrer IS NOT NULL AND jv.referrer NOT LIKE '%search%' AND jv.referrer NOT LIKE '%social%' THEN 1 ELSE 0 END) as source_referral,
        SUM(CASE WHEN jv.referrer LIKE '%social%' OR jv.referrer LIKE '%facebook%' OR jv.referrer LIKE '%twitter%' THEN 1 ELSE 0 END) as source_social
      FROM job_views jv
      LEFT JOIN (
        SELECT job_id, COUNT(*) as count
        FROM applications
        WHERE DATE(created_at) = ?
        GROUP BY job_id
      ) apps ON jv.job_id = apps.job_id
      LEFT JOIN (
        SELECT entity_id as job_id, COUNT(*) as count
        FROM user_activity
        WHERE activity_type = 'save' AND entity_type = 'job' AND DATE(created_at) = ?
        GROUP BY entity_id
      ) saves ON jv.job_id = saves.job_id
      LEFT JOIN (
        SELECT entity_id as job_id, COUNT(*) as count
        FROM user_activity
        WHERE activity_type = 'share' AND entity_type = 'job' AND DATE(created_at) = ?
        GROUP BY entity_id
      ) shares ON jv.job_id = shares.job_id
      WHERE DATE(jv.created_at) = ?
      GROUP BY jv.job_id
      ON DUPLICATE KEY UPDATE
        views_total = VALUES(views_total),
        views_unique = VALUES(views_unique),
        views_anonymous = VALUES(views_anonymous),
        views_authenticated = VALUES(views_authenticated),
        avg_view_duration = VALUES(avg_view_duration),
        applications_count = VALUES(applications_count),
        saves_count = VALUES(saves_count),
        shares_count = VALUES(shares_count),
        view_to_apply_rate = VALUES(view_to_apply_rate),
        source_search = VALUES(source_search),
        source_direct = VALUES(source_direct),
        source_referral = VALUES(source_referral),
        source_social = VALUES(source_social)
    `;

    await this.writerPool.query(sql, [dateStr, dateStr, dateStr, dateStr, dateStr]);
  }

  /**
   * Get job performance metrics
   */
  async getJobPerformance(
    jobId: number,
    startDate?: Date,
    endDate?: Date
  ): Promise<JobPerformance[]> {
    let sql = `
      SELECT *
      FROM job_performance
      WHERE job_id = ?
    `;

    const params: (number | string)[] = [jobId];

    if (startDate) {
      sql += ' AND date >= ?';
      params.push(startDate.toISOString().split('T')[0]);
    }

    if (endDate) {
      sql += ' AND date <= ?';
      params.push(endDate.toISOString().split('T')[0]);
    }

    sql += ' ORDER BY date DESC';

    const [rows] = await this.readerPool.query<RowDataPacket[]>(sql, params);
    return rows as JobPerformance[];
  }

  /**
   * Get user activity history
   */
  async getUserActivity(
    userId: number,
    activityType?: UserActivityEntry['activity_type'],
    limit: number = 50
  ): Promise<UserActivityEntry[]> {
    let sql = `
      SELECT 
        id, user_id, activity_type, entity_type, entity_id, 
        metadata, ip_address, user_agent, created_at
      FROM user_activity
      WHERE user_id = ?
    `;

    const params: (number | string)[] = [userId];

    if (activityType) {
      sql += ' AND activity_type = ?';
      params.push(activityType);
    }

    sql += ' ORDER BY created_at DESC LIMIT ?';
    params.push(limit);

    const [rows] = await this.readerPool.query<RowDataPacket[]>(sql, params);
    return rows.map((row: RowDataPacket) => ({
      ...row,
      metadata: row.metadata ? JSON.parse(row.metadata as string) : null,
    })) as UserActivityEntry[];
  }

  /**
   * Get top performing jobs
   */
  async getTopPerformingJobs(
    metric: 'views' | 'applications' | 'conversion',
    days: number = 30,
    limit: number = 10
  ): Promise<Array<{ job_id: number; title: string; value: number }>> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const dateStr = startDate.toISOString().split('T')[0];

    let orderBy: string;
    let valueColumn: string;

    switch (metric) {
      case 'views':
        orderBy = 'SUM(jp.views_total)';
        valueColumn = 'SUM(jp.views_total) as value';
        break;
      case 'applications':
        orderBy = 'SUM(jp.applications_count)';
        valueColumn = 'SUM(jp.applications_count) as value';
        break;
      case 'conversion':
        orderBy = 'AVG(jp.view_to_apply_rate)';
        valueColumn = 'AVG(jp.view_to_apply_rate) as value';
        break;
      default:
        orderBy = 'SUM(jp.views_total)';
        valueColumn = 'SUM(jp.views_total) as value';
    }

    const sql = `
      SELECT 
        jp.job_id,
        j.title,
        ${valueColumn}
      FROM job_performance jp
      INNER JOIN jobs j ON jp.job_id = j.id
      WHERE jp.date >= ? AND j.deleted_at IS NULL
      GROUP BY jp.job_id, j.title
      ORDER BY ${orderBy} DESC
      LIMIT ?
    `;

    const [rows] = await this.readerPool.query<RowDataPacket[]>(sql, [dateStr, limit]);
    return rows as unknown as Array<{ job_id: number; title: string; value: number }>;
  }

  /**
   * Get platform-wide analytics
   */
  async getPlatformAnalytics(days: number = 30): Promise<{
    total_jobs: number;
    total_views: number;
    total_applications: number;
    total_users: number;
    avg_conversion_rate: number;
    active_jobs: number;
  }> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const dateStr = startDate.toISOString().split('T')[0];

    const sql = `
      SELECT 
        COUNT(DISTINCT jp.job_id) as total_jobs,
        SUM(jp.views_total) as total_views,
        SUM(jp.applications_count) as total_applications,
        COUNT(DISTINCT jv.user_id) as total_users,
        AVG(jp.view_to_apply_rate) as avg_conversion_rate,
        COUNT(DISTINCT CASE WHEN j.status = 'published' THEN j.id END) as active_jobs
      FROM job_performance jp
      LEFT JOIN job_views jv ON jp.job_id = jv.job_id AND DATE(jv.created_at) >= ?
      LEFT JOIN jobs j ON jp.job_id = j.id
      WHERE jp.date >= ?
    `;

    const [rows] = await this.readerPool.query<RowDataPacket[]>(sql, [dateStr, dateStr]);
    return rows[0] as unknown as {
      total_jobs: number;
      total_views: number;
      total_applications: number;
      total_users: number;
      avg_conversion_rate: number;
      active_jobs: number;
    };
  }
}

export const analyticsRepository = new AnalyticsRepository();
