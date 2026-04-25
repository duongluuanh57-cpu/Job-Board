import { describe, it, expect, beforeEach, vi } from 'vitest';
import { JobService } from '../../src/services/job.service.js';
import { JobRepository } from '../../src/repositories/job.repository.js';
import { NotFoundError, ConflictError } from '../../src/utils/errors.js';
import type { CreateJobData, UpdateJobData } from '../../src/types/job.js';

// Mock the repository
vi.mock('../../src/repositories/job.repository.js');

describe('JobService', () => {
  let jobService: JobService;
  let mockJobRepo: vi.Mocked<JobRepository>;

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Create mock repository
    mockJobRepo = {
      findBySlug: vi.fn(),
      findById: vi.fn(),
      findByIdWithCompany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      softDelete: vi.fn(),
      incrementViews: vi.fn(),
      incrementApplications: vi.fn(),
      updateStatus: vi.fn(),
      getPublishedJobs: vi.fn(),
      getTrendingJobs: vi.fn(),
      getJobsByBadge: vi.fn(),
    } as any;

    // Replace the repository in service
    jobService = new JobService();
    (jobService as any).jobRepo = mockJobRepo;
  });

  describe('create', () => {
    const mockCreateData: CreateJobData = {
      company_id: 1,
      title: 'Senior Developer',
      slug: 'senior-developer',
      description: 'We are looking for a senior developer with 5+ years experience',
      location: 'Hà Nội',
      work_type: 'hybrid',
      experience_level: 'senior',
      job_type: 'full-time',
    };

    it('should create job successfully', async () => {
      // Mock repository responses
      mockJobRepo.findBySlug.mockResolvedValue(null); // Slug doesn't exist
      mockJobRepo.create.mockResolvedValue({ insertId: 1 } as any);
      mockJobRepo.findByIdWithCompany.mockResolvedValue({
        id: 1,
        company_id: 1,
        company_name: 'Test Company',
        title: 'Senior Developer',
        slug: 'senior-developer',
        description: 'We are looking for a senior developer',
        location: 'Hà Nội',
        work_type: 'hybrid',
        experience_level: 'senior',
        job_type: 'full-time',
        status: 'draft',
        views_count: 0,
        applications_count: 0,
        created_at: new Date(),
        updated_at: new Date(),
      } as any);

      const result = await jobService.create(mockCreateData);

      expect(mockJobRepo.findBySlug).toHaveBeenCalledWith('senior-developer');
      expect(mockJobRepo.create).toHaveBeenCalledWith(mockCreateData);
      expect(result.title).toBe('Senior Developer');
      expect(result.slug).toBe('senior-developer');
    });

    it('should throw ConflictError if slug exists', async () => {
      mockJobRepo.findBySlug.mockResolvedValue({ id: 1 } as any);

      await expect(jobService.create(mockCreateData)).rejects.toThrow(ConflictError);
      expect(mockJobRepo.create).not.toHaveBeenCalled();
    });
  });

  describe('getById', () => {
    it('should return job without incrementing views by default', async () => {
      const mockJob = {
        id: 1,
        title: 'Test Job',
        status: 'published',
        views_count: 10,
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockJobRepo.findByIdWithCompany.mockResolvedValue(mockJob as any);

      const result = await jobService.getById(1);

      expect(mockJobRepo.findByIdWithCompany).toHaveBeenCalledWith(1);
      expect(mockJobRepo.incrementViews).not.toHaveBeenCalled();
      expect(result.id).toBe(1);
    });

    it('should increment views when requested for published job', async () => {
      const mockJob = {
        id: 1,
        title: 'Test Job',
        status: 'published',
        views_count: 10,
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockJobRepo.findByIdWithCompany.mockResolvedValue(mockJob as any);

      const result = await jobService.getById(1, true);

      expect(mockJobRepo.incrementViews).toHaveBeenCalledWith(1);
      expect(result.views_count).toBe(11); // Should be incremented in response
    });

    it('should not increment views for draft job', async () => {
      const mockJob = {
        id: 1,
        title: 'Test Job',
        status: 'draft',
        views_count: 10,
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockJobRepo.findByIdWithCompany.mockResolvedValue(mockJob as any);

      await jobService.getById(1, true);

      expect(mockJobRepo.incrementViews).not.toHaveBeenCalled();
    });

    it('should throw NotFoundError if job not found', async () => {
      mockJobRepo.findByIdWithCompany.mockResolvedValue(null);

      await expect(jobService.getById(999)).rejects.toThrow(NotFoundError);
    });
  });

  describe('update', () => {
    const mockUpdateData: UpdateJobData = {
      title: 'Updated Title',
      description: 'Updated description',
    };

    it('should update job successfully', async () => {
      const existingJob = { id: 1, slug: 'existing-slug' };
      const updatedJob = {
        id: 1,
        title: 'Updated Title',
        slug: 'existing-slug',
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockJobRepo.findById.mockResolvedValue(existingJob as any);
      mockJobRepo.update.mockResolvedValue(undefined);
      mockJobRepo.findByIdWithCompany.mockResolvedValue(updatedJob as any);

      const result = await jobService.update(1, mockUpdateData);

      expect(mockJobRepo.update).toHaveBeenCalledWith(1, mockUpdateData);
      expect(result.title).toBe('Updated Title');
    });

    it('should check slug uniqueness when updating slug', async () => {
      const updateDataWithSlug = { ...mockUpdateData, slug: 'new-slug' };
      const existingJob = { id: 1, slug: 'old-slug' };

      mockJobRepo.findById.mockResolvedValue(existingJob as any);
      mockJobRepo.findBySlug.mockResolvedValue({ id: 2 } as any); // Different job has this slug

      await expect(jobService.update(1, updateDataWithSlug)).rejects.toThrow(ConflictError);
    });

    it('should throw NotFoundError if job not found', async () => {
      mockJobRepo.findById.mockResolvedValue(null);

      await expect(jobService.update(999, mockUpdateData)).rejects.toThrow(NotFoundError);
    });
  });

  describe('delete', () => {
    it('should soft delete job successfully', async () => {
      mockJobRepo.findById.mockResolvedValue({ id: 1 } as any);
      mockJobRepo.softDelete.mockResolvedValue(undefined);

      await jobService.delete(1);

      expect(mockJobRepo.softDelete).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundError if job not found', async () => {
      mockJobRepo.findById.mockResolvedValue(null);

      await expect(jobService.delete(999)).rejects.toThrow(NotFoundError);
    });
  });

  describe('getPublishedJobs', () => {
    it('should return published jobs with default limit', async () => {
      const mockJobs = [
        { 
          id: 1, 
          title: 'Job 1', 
          status: 'published',
          created_at: new Date(),
          updated_at: new Date(),
        },
        { 
          id: 2, 
          title: 'Job 2', 
          status: 'published',
          created_at: new Date(),
          updated_at: new Date(),
        },
      ];

      mockJobRepo.getPublishedJobs.mockResolvedValue(mockJobs as any);

      const result = await jobService.getPublishedJobs();

      expect(mockJobRepo.getPublishedJobs).toHaveBeenCalledWith(20);
      expect(result).toHaveLength(2);
    });

    it('should return published jobs with custom limit', async () => {
      mockJobRepo.getPublishedJobs.mockResolvedValue([]);

      await jobService.getPublishedJobs(5);

      expect(mockJobRepo.getPublishedJobs).toHaveBeenCalledWith(5);
    });
  });
});