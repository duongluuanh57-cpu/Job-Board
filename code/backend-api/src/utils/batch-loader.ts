/**
 * Batch Loader Utility - Phase 3, Task 3.1
 * 
 * Utility to eliminate N+1 queries by batching database operations.
 * Provides a generic pattern for loading related data efficiently.
 */

import { getReader } from '../config/database.js';
import { trackDatabaseQuery } from './metrics-helpers.js';
import type { FastifyRequest } from 'fastify';

export interface BatchLoaderOptions<K, V> {
  /**
   * Function to load data for multiple keys in a single query
   */
  batchLoadFn: (keys: K[], req?: FastifyRequest) => Promise<V[]>;
  
  /**
   * Function to extract the key from a loaded value
   */
  keyFn: (value: V) => K;
  
  /**
   * Maximum batch size (default: 100)
   */
  maxBatchSize?: number;
  
  /**
   * Cache TTL in milliseconds (default: 0 = no cache)
   */
  cacheTtl?: number;
}

/**
 * Generic batch loader to prevent N+1 queries
 */
export class BatchLoader<K, V> {
  private options: Required<BatchLoaderOptions<K, V>>;
  private cache = new Map<string, { value: V; expires: number }>();
  private pendingBatches = new Map<string, Promise<Map<K, V>>>();

  constructor(options: BatchLoaderOptions<K, V>) {
    this.options = {
      maxBatchSize: 100,
      cacheTtl: 0,
      ...options,
    };
  }

  /**
   * Load a single value by key
   */
  async load(key: K, req?: FastifyRequest): Promise<V | null> {
    const results = await this.loadMany([key], req);
    return results.get(key) || null;
  }

  /**
   * Load multiple values by keys (batched)
   */
  async loadMany(keys: K[], req?: FastifyRequest): Promise<Map<K, V>> {
    if (keys.length === 0) {
      return new Map();
    }

    const results = new Map<K, V>();
    const keysToLoad: K[] = [];

    // Check cache first
    for (const key of keys) {
      const cacheKey = this.getCacheKey(key);
      const cached = this.cache.get(cacheKey);
      
      if (cached && cached.expires > Date.now()) {
        results.set(key, cached.value);
      } else {
        keysToLoad.push(key);
      }
    }

    if (keysToLoad.length === 0) {
      return results;
    }

    // Batch load remaining keys
    const batches = this.createBatches(keysToLoad);
    const batchPromises = batches.map(batch => this.loadBatch(batch, req));
    const batchResults = await Promise.all(batchPromises);

    // Merge results
    for (const batchResult of batchResults) {
      for (const [key, value] of batchResult) {
        results.set(key, value);
        
        // Cache the result
        if (this.options.cacheTtl > 0) {
          const cacheKey = this.getCacheKey(key);
          this.cache.set(cacheKey, {
            value,
            expires: Date.now() + this.options.cacheTtl,
          });
        }
      }
    }

    return results;
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Load a batch of keys
   */
  private async loadBatch(keys: K[], req?: FastifyRequest): Promise<Map<K, V>> {
    const batchKey = JSON.stringify(keys.sort());
    
    // Check if this batch is already being loaded
    const existingPromise = this.pendingBatches.get(batchKey);
    if (existingPromise) {
      return existingPromise;
    }

    // Create new batch promise
    const batchPromise = this.executeBatch(keys, req);
    this.pendingBatches.set(batchKey, batchPromise);

    try {
      const result = await batchPromise;
      return result;
    } finally {
      this.pendingBatches.delete(batchKey);
    }
  }

  /**
   * Execute the actual batch load
   */
  private async executeBatch(keys: K[], req?: FastifyRequest): Promise<Map<K, V>> {
    const values = await this.options.batchLoadFn(keys, req);
    const resultMap = new Map<K, V>();

    for (const value of values) {
      const key = this.options.keyFn(value);
      resultMap.set(key, value);
    }

    return resultMap;
  }

  /**
   * Create batches from keys
   */
  private createBatches(keys: K[]): K[][] {
    const batches: K[][] = [];
    for (let i = 0; i < keys.length; i += this.options.maxBatchSize) {
      batches.push(keys.slice(i, i + this.options.maxBatchSize));
    }
    return batches;
  }

  /**
   * Generate cache key
   */
  private getCacheKey(key: K): string {
    return JSON.stringify(key);
  }
}

/**
 * Pre-configured batch loaders for common use cases
 */
export class CommonBatchLoaders {
  private static readerPool = getReader();

  /**
   * Batch loader for companies by IDs
   */
  static companies = new BatchLoader<number, { id: number; name: string; logo_url: string | null }>({
    batchLoadFn: async (companyIds: number[], req?: FastifyRequest) => {
      const placeholders = companyIds.map(() => '?').join(',');
      const [rows] = await trackDatabaseQuery('SELECT', 'companies', async () => {
        return CommonBatchLoaders.readerPool.execute<any[]>(
          `SELECT id, name, logo_url FROM companies WHERE id IN (${placeholders}) AND deleted_at IS NULL`,
          companyIds
        );
      }, req);
      return rows;
    },
    keyFn: (company) => company.id,
    cacheTtl: 300000, // 5 minutes
  });

  /**
   * Batch loader for users by IDs
   */
  static users = new BatchLoader<number, { id: number; name: string; email: string; role: string }>({
    batchLoadFn: async (userIds: number[], req?: FastifyRequest) => {
      const placeholders = userIds.map(() => '?').join(',');
      const [rows] = await trackDatabaseQuery('SELECT', 'users', async () => {
        return CommonBatchLoaders.readerPool.execute<any[]>(
          `SELECT id, name, email, role FROM users WHERE id IN (${placeholders}) AND deleted_at IS NULL`,
          userIds
        );
      }, req);
      return rows;
    },
    keyFn: (user) => user.id,
    cacheTtl: 300000, // 5 minutes
  });

  /**
   * Batch loader for job application counts by job IDs
   */
  static jobApplicationCounts = new BatchLoader<number, { job_id: number; count: number }>({
    batchLoadFn: async (jobIds: number[], req?: FastifyRequest) => {
      const placeholders = jobIds.map(() => '?').join(',');
      const [rows] = await trackDatabaseQuery('SELECT', 'applications', async () => {
        return CommonBatchLoaders.readerPool.execute<any[]>(
          `SELECT job_id, COUNT(*) as count 
           FROM applications 
           WHERE job_id IN (${placeholders}) AND deleted_at IS NULL 
           GROUP BY job_id`,
          jobIds
        );
      }, req);
      return rows;
    },
    keyFn: (result) => result.job_id,
    cacheTtl: 60000, // 1 minute
  });

  /**
   * Batch loader for user application counts by user IDs
   */
  static userApplicationCounts = new BatchLoader<number, { user_id: number; count: number }>({
    batchLoadFn: async (userIds: number[], req?: FastifyRequest) => {
      const placeholders = userIds.map(() => '?').join(',');
      const [rows] = await trackDatabaseQuery('SELECT', 'applications', async () => {
        return CommonBatchLoaders.readerPool.execute<any[]>(
          `SELECT user_id, COUNT(*) as count 
           FROM applications 
           WHERE user_id IN (${placeholders}) AND deleted_at IS NULL 
           GROUP BY user_id`,
          userIds
        );
      }, req);
      return rows;
    },
    keyFn: (result) => result.user_id,
    cacheTtl: 60000, // 1 minute
  });
}

/**
 * Example usage patterns
 */
export class BatchLoaderExamples {
  /**
   * ✅ GOOD: Load jobs with companies using batch loader
   */
  static async loadJobsWithCompanies(jobs: Array<{ id: number; company_id: number; title: string }>, req?: FastifyRequest) {
    // Extract unique company IDs
    const companyIds = [...new Set(jobs.map(job => job.company_id))];
    
    // Batch load all companies in one query
    const companies = await CommonBatchLoaders.companies.loadMany(companyIds, req);
    
    // Attach company data to jobs
    return jobs.map(job => ({
      ...job,
      company: companies.get(job.company_id) || null,
    }));
  }

  /**
   * ❌ BAD: Load jobs with companies one by one (N+1)
   */
  static async loadJobsWithCompaniesInefficient(jobs: Array<{ id: number; company_id: number; title: string }>, req?: FastifyRequest) {
    const result = [];
    
    // This creates N+1 queries!
    for (const job of jobs) {
      const company = await CommonBatchLoaders.companies.load(job.company_id, req);
      result.push({
        ...job,
        company,
      });
    }
    
    return result;
  }

  /**
   * ✅ GOOD: Load applications with user and job data
   */
  static async loadApplicationsWithRelations(
    applications: Array<{ id: number; user_id: number; job_id: number; status: string }>,
    req?: FastifyRequest
  ) {
    // Extract unique IDs
    const userIds = [...new Set(applications.map(app => app.user_id))];
    const jobIds = [...new Set(applications.map(app => app.job_id))];
    
    // Batch load all related data
    const [users, jobApplicationCounts] = await Promise.all([
      CommonBatchLoaders.users.loadMany(userIds, req),
      CommonBatchLoaders.jobApplicationCounts.loadMany(jobIds, req),
    ]);
    
    // Attach related data
    return applications.map(app => ({
      ...app,
      user: users.get(app.user_id) || null,
      job_application_count: jobApplicationCounts.get(app.job_id)?.count || 0,
    }));
  }
}