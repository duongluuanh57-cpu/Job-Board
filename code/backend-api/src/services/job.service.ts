import { JobRepository } from '../repositories/job.repository.js';
import type { CreateJobData, UpdateJobData, JobFilters, JobResponse, JobRow } from '../types/job.ts';
import { NotFoundError, ConflictError } from '../utils/errors.js';
import type { PaginationQuery } from '../types/api.js';
import type { RowDataPacket } from 'mysql2/promise';
import { cacheService } from './cache.service.js';

export class JobService {
  private jobRepo: JobRepository;

  constructor() {
    this.jobRepo = new JobRepository();
  }

  private toJobResponse(job: JobRow & RowDataPacket): JobResponse {
    return {
      id: job.id,
      company_id: job.company_id,
      company_name: job.company_name || null,
      company_logo: job.company_logo || null,
      title: job.title,
      slug: job.slug,
      description: job.description,
      requirements: job.requirements,
      benefits: job.benefits,
      salary_min: job.salary_min,
      salary_max: job.salary_max,
      salary_currency: job.salary_currency,
      salary_period: job.salary_period,
      salary_negotiable: !!job.salary_negotiable,
      location: job.location,
      work_type: job.work_type,
      experience_min: job.experience_min,
      experience_max: job.experience_max,
      experience_level: job.experience_level,
      job_type: job.job_type,
      positions_available: job.positions_available,
      deadline: job.deadline ? new Date(job.deadline).toISOString().split('T')[0] : null,
      status: job.status,
      badge: job.badge,
      views_count: job.views_count,
      applications_count: job.applications_count,
      published_at: job.published_at ? new Date(job.published_at).toISOString() : null,
      created_at: new Date(job.created_at).toISOString(),
      updated_at: new Date(job.updated_at).toISOString(),
    };
  }

  async create(data: CreateJobData): Promise<JobResponse> {
    // Check if slug already exists
    const existing = await this.jobRepo.findBySlug(data.slug);
    if (existing) {
      throw new ConflictError('Slug đã tồn tại');
    }

    const result = await this.jobRepo.create(data as Partial<JobRow>);
    const job = await this.jobRepo.findByIdWithCompany(result.insertId);
    
    if (!job) {
      throw new Error('Không thể tạo job');
    }

    return this.toJobResponse(job);
  }

  async getById(id: number, incrementView: boolean = false): Promise<JobResponse> {
    const cacheKey = `job:${id}`;
    
    if (incrementView) {
      const job = await this.jobRepo.findByIdWithCompany(id);
      if (!job) throw new NotFoundError('Không tìm thấy job');
      
      if (job.status === 'published') {
        await this.jobRepo.incrementViews(id);
        job.views_count += 1;
      }
      
      const response = this.toJobResponse(job);
      await cacheService.set(cacheKey, response, 300);
      return response;
    }

    return cacheService.getOrSetX(cacheKey, async () => {
      const job = await this.jobRepo.findByIdWithCompany(id);
      if (!job) throw new NotFoundError('Không tìm thấy job');
      return this.toJobResponse(job);
    }, 300);
  }

  async getBySlug(slug: string, incrementView: boolean = false): Promise<JobResponse> {
    const cacheKey = `job:slug:${slug}`;
    
    if (incrementView) {
      const job = await this.jobRepo.findBySlug(slug);
      if (!job) throw new NotFoundError('Không tìm thấy job');
      
      const fullJob = await this.jobRepo.findByIdWithCompany(job.id);
      if (!fullJob) throw new NotFoundError('Không tìm thấy job');

      if (fullJob.status === 'published') {
        await this.jobRepo.incrementViews(fullJob.id);
        fullJob.views_count += 1;
      }

      const response = this.toJobResponse(fullJob);
      await cacheService.set(cacheKey, response, 300);
      await cacheService.set(`job:${fullJob.id}`, response, 300);
      return response;
    }

    return cacheService.getOrSetX(cacheKey, async () => {
      const job = await this.jobRepo.findBySlug(slug);
      if (!job) throw new NotFoundError('Không tìm thấy job');

      const fullJob = await this.jobRepo.findByIdWithCompany(job.id);
      if (!fullJob) throw new NotFoundError('Không tìm thấy job');

      return this.toJobResponse(fullJob);
    }, 300);
  }

  async list(pagination: PaginationQuery, filters: JobFilters) {
    const result = await this.jobRepo.list(pagination, filters);
    return {
      ...result,
      data: result.data.map(job => this.toJobResponse(job)),
    };
  }

  async update(id: number, data: UpdateJobData): Promise<JobResponse> {
    const job = await this.jobRepo.findById(id);
    
    if (!job) {
      throw new NotFoundError('Không tìm thấy job');
    }

    // Check slug uniqueness if updating slug
    if (data.slug && data.slug !== job.slug) {
      const existing = await this.jobRepo.findBySlug(data.slug);
      if (existing) {
        throw new ConflictError('Slug đã tồn tại');
      }
    }

    await this.jobRepo.update(id, data as Partial<JobRow>);
    
    // Invalidate cache
    await cacheService.del(`job:${id}`);
    if (job.slug) {
      await cacheService.del(`job:slug:${job.slug}`);
    }
    
    const updated = await this.jobRepo.findByIdWithCompany(id);
    return this.toJobResponse(updated!);
  }

  async delete(id: number): Promise<void> {
    const job = await this.jobRepo.findById(id);
    
    if (!job) {
      throw new NotFoundError('Không tìm thấy job');
    }

    await this.jobRepo.softDelete(id);
    
    // Invalidate cache
    await cacheService.del(`job:${id}`);
    if (job.slug) {
      await cacheService.del(`job:slug:${job.slug}`);
    }
  }

  async updateStatus(id: number, status: 'draft' | 'published' | 'closed' | 'expired'): Promise<JobResponse> {
    const job = await this.jobRepo.findById(id);
    
    if (!job) {
      throw new NotFoundError('Không tìm thấy job');
    }

    await this.jobRepo.updateStatus(id, status);
    
    // Invalidate cache
    await cacheService.del(`job:${id}`);
    if (job.slug) {
      await cacheService.del(`job:slug:${job.slug}`);
    }
    
    const updated = await this.jobRepo.findByIdWithCompany(id);
    if (!updated) {
      throw new NotFoundError('Không tìm thấy job');
    }
    return this.toJobResponse(updated);
  }

  async getPublishedJobs(limit: number = 20) {
    const jobs = await this.jobRepo.getPublishedJobs(limit);
    return jobs.map(job => this.toJobResponse(job));
  }

  async getTrendingJobs(limit: number = 10) {
    const jobs = await this.jobRepo.getTrendingJobs(limit);
    return jobs.map(job => this.toJobResponse(job));
  }

  async getJobsByBadge(badge: 'hot' | 'new' | 'urgent', limit: number = 10) {
    const jobs = await this.jobRepo.getJobsByBadge(badge, limit);
    return jobs.map(job => this.toJobResponse(job));
  }

  async incrementApplications(id: number): Promise<void> {
    const job = await this.jobRepo.findById(id);
    
    if (!job) {
      throw new NotFoundError('Không tìm thấy job');
    }

    await this.jobRepo.incrementApplications(id);
    // Invalidate cache to reflect application count
    await cacheService.del(`job:${id}`);
    if (job.slug) {
      await cacheService.del(`job:slug:${job.slug}`);
    }
  }
}
