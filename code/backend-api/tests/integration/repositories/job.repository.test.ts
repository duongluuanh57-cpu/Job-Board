import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { JobRepository } from '../../../src/repositories/job.repository.js';
import { setupTestDb, cleanupTestDb, getTestDb } from '../../helpers/test-db.js';
import type { JobRow } from '../../../src/types/job.js';

describe('JobRepository', () => {
  let repository: JobRepository;
  let testCompanyId: number;

  beforeAll(async () => {
    await setupTestDb();
    const pool = getTestDb();
    repository = new JobRepository(pool);
    
    // Create test company (user with employer role)
    const [result] = await pool.execute(
      'INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?)',
      ['company@example.com', 'hashed_password', 'Test Company', 'admin']
    );
    testCompanyId = (result as any).insertId;
  });

  afterAll(async () => {
    await cleanupTestDb();
  });

  beforeEach(async () => {
    const pool = getTestDb();
    await pool.execute('DELETE FROM jobs WHERE company_id = ?', [testCompanyId]);
  });

  describe('findBySlug', () => {
    it('should find job by slug', async () => {
      await repository.create({
        title: 'Software Engineer',
        slug: 'software-engineer-test',
        company_id: testCompanyId,
        location: 'Remote',
        description: 'Test job',
        status: 'published'
      });

      const job = await repository.findBySlug('software-engineer-test');
      
      expect(job).toBeDefined();
      expect(job?.title).toBe('Software Engineer');
      expect(job?.slug).toBe('software-engineer-test');
    });

    it('should return null for non-existent slug', async () => {
      const job = await repository.findBySlug('non-existent-slug');
      expect(job).toBeNull();
    });

    it('should not return soft-deleted jobs', async () => {
      const createResult = await repository.create({
        title: 'Software Engineer',
        slug: 'software-engineer-deleted',
        company_id: testCompanyId,
        location: 'Remote',
        description: 'Test job',
        status: 'published'
      });

      await repository.softDelete(createResult.insertId);
      const job = await repository.findBySlug('software-engineer-deleted');
      
      expect(job).toBeNull();
    });
  });

  describe('findByIdWithCompany', () => {
    it('should find job with company details', async () => {
      const createResult = await repository.create({
        title: 'Backend Developer',
        slug: 'backend-developer',
        company_id: testCompanyId,
        location: 'San Francisco',
        description: 'Backend position',
        status: 'published'
      });

      const job = await repository.findByIdWithCompany(createResult.insertId);
      
      expect(job).toBeDefined();
      expect(job?.title).toBe('Backend Developer');
      expect(job?.company_name).toBe('Test Company');
      // company_logo is null in mock environment (no real companies table)
      expect(job?.company_logo).toBeNull();
    });

    it('should return null for non-existent job', async () => {
      const job = await repository.findByIdWithCompany(99999);
      expect(job).toBeNull();
    });
  });

  describe('list with filters', () => {
    beforeEach(async () => {
      // Create test jobs with different attributes
      await repository.create({
        title: 'Senior Frontend Developer',
        slug: 'senior-frontend-dev',
        company_id: testCompanyId,
        location: 'New York',
        description: 'React expert needed',
        status: 'published',
        work_type: 'remote',
        experience_level: 'senior',
        job_type: 'full-time',
        badge: 'hot'
      });

      await repository.create({
        title: 'Junior Backend Developer',
        slug: 'junior-backend-dev',
        company_id: testCompanyId,
        location: 'San Francisco',
        description: 'Node.js developer',
        status: 'published',
        work_type: 'onsite',
        experience_level: 'junior',
        job_type: 'full-time',
        badge: 'new'
      });

      await repository.create({
        title: 'Mid-level Full Stack',
        slug: 'mid-fullstack',
        company_id: testCompanyId,
        location: 'Remote',
        description: 'Full stack position',
        status: 'draft',
        work_type: 'hybrid',
        experience_level: 'mid',
        job_type: 'contract'
      });
    });

    it('should filter by status', async () => {
      const result = await repository.list(
        { limit: 10 },
        { status: 'published' }
      );

      expect(result.data.length).toBe(2);
      expect(result.data.every(job => job.status === 'published')).toBe(true);
    });

    it('should filter by location', async () => {
      const result = await repository.list(
        { limit: 10 },
        { location: 'New York' }
      );

      expect(result.data.length).toBe(1);
      expect(result.data[0].location).toBe('New York');
    });

    it('should filter by work_type', async () => {
      const result = await repository.list(
        { limit: 10 },
        { work_type: 'remote' }
      );

      expect(result.data.length).toBe(1);
      expect(result.data[0].work_type).toBe('remote');
    });

    it('should filter by experience_level', async () => {
      const result = await repository.list(
        { limit: 10 },
        { experience_level: 'senior' }
      );

      expect(result.data.length).toBe(1);
      expect(result.data[0].experience_level).toBe('senior');
    });

    it('should filter by job_type', async () => {
      const result = await repository.list(
        { limit: 10 },
        { job_type: 'full-time' }
      );

      expect(result.data.length).toBe(2);
      expect(result.data.every(job => job.job_type === 'full-time')).toBe(true);
    });

    it('should filter by badge', async () => {
      const result = await repository.list(
        { limit: 10 },
        { badge: 'hot' }
      );

      expect(result.data.length).toBe(1);
      expect(result.data[0].badge).toBe('hot');
    });

    it('should filter by company_id', async () => {
      const result = await repository.list(
        { limit: 10 },
        { company_id: testCompanyId }
      );

      expect(result.data.length).toBe(3);
      expect(result.data.every(job => job.company_id === testCompanyId)).toBe(true);
    });

    it('should search in title and description', async () => {
      const result = await repository.list(
        { limit: 10 },
        { search: 'React' }
      );

      expect(result.data.length).toBe(1);
      expect(result.data[0].title).toContain('Frontend');
    });

    it('should combine multiple filters', async () => {
      const result = await repository.list(
        { limit: 10 },
        {
          status: 'published',
          work_type: 'remote',
          experience_level: 'senior'
        }
      );

      expect(result.data.length).toBe(1);
      expect(result.data[0].title).toBe('Senior Frontend Developer');
    });

    it('should handle pagination', async () => {
      const page1 = await repository.list({ limit: 2 });
      
      expect(page1.data.length).toBe(2);
      expect(page1.has_next).toBe(true);
      expect(page1.next_cursor).toBeDefined();

      const page2 = await repository.list({
        limit: 2,
        cursor: page1.next_cursor
      });

      expect(page2.data.length).toBe(1);
      expect(page2.has_next).toBe(false);
    });
  });

  describe('incrementViews', () => {
    it('should increment views count', async () => {
      const createResult = await repository.create({
        title: 'Test Job',
        slug: 'test-job-views',
        company_id: testCompanyId,
        location: 'Remote',
        description: 'Test',
        status: 'published',
        views_count: 0
      });

      await repository.incrementViews(createResult.insertId);
      await repository.incrementViews(createResult.insertId);

      const job = await repository.findById(createResult.insertId);
      expect(job?.views_count).toBe(2);
    });
  });

  describe('incrementApplications', () => {
    it('should increment applications count', async () => {
      const createResult = await repository.create({
        title: 'Test Job',
        slug: 'test-job-apps',
        company_id: testCompanyId,
        location: 'Remote',
        description: 'Test',
        status: 'published',
        applications_count: 0
      });

      await repository.incrementApplications(createResult.insertId);
      await repository.incrementApplications(createResult.insertId);
      await repository.incrementApplications(createResult.insertId);

      const job = await repository.findById(createResult.insertId);
      expect(job?.applications_count).toBe(3);
    });
  });

  describe('updateStatus', () => {
    it('should update job status to published', async () => {
      const createResult = await repository.create({
        title: 'Test Job',
        slug: 'test-job-status',
        company_id: testCompanyId,
        location: 'Remote',
        description: 'Test',
        status: 'draft'
      });

      await repository.updateStatus(createResult.insertId, 'published');

      const job = await repository.findById(createResult.insertId);
      expect(job?.status).toBe('published');
      expect(job?.published_at).toBeDefined();
    });

    it('should update job status to closed', async () => {
      const createResult = await repository.create({
        title: 'Test Job',
        slug: 'test-job-closed',
        company_id: testCompanyId,
        location: 'Remote',
        description: 'Test',
        status: 'published'
      });

      await repository.updateStatus(createResult.insertId, 'closed');

      const job = await repository.findById(createResult.insertId);
      expect(job?.status).toBe('closed');
    });
  });

  describe('getPublishedJobs', () => {
    beforeEach(async () => {
      // Create published jobs
      await repository.create({
        title: 'Published Job 1',
        slug: 'published-1',
        company_id: testCompanyId,
        location: 'Remote',
        description: 'Test',
        status: 'published',
        published_at: new Date()
      });

      await repository.create({
        title: 'Published Job 2',
        slug: 'published-2',
        company_id: testCompanyId,
        location: 'Remote',
        description: 'Test',
        status: 'published',
        published_at: new Date()
      });

      // Create draft job (should not appear)
      await repository.create({
        title: 'Draft Job',
        slug: 'draft-1',
        company_id: testCompanyId,
        location: 'Remote',
        description: 'Test',
        status: 'draft'
      });
    });

    it('should return only published jobs', async () => {
      const jobs = await repository.getPublishedJobs(10);
      
      expect(jobs.length).toBe(2);
      expect(jobs.every(job => job.status === 'published')).toBe(true);
    });

    it('should respect limit parameter', async () => {
      const jobs = await repository.getPublishedJobs(1);
      expect(jobs.length).toBe(1);
    });

    it('should include company details', async () => {
      const jobs = await repository.getPublishedJobs(10);
      
      expect(jobs[0].company_name).toBe('Test Company');
      // company_logo is null in mock environment (no real companies table)
      expect(jobs[0].company_logo).toBeNull();
    });
  });

  describe('getTrendingJobs', () => {
    beforeEach(async () => {
      await repository.create({
        title: 'Popular Job',
        slug: 'popular-job',
        company_id: testCompanyId,
        location: 'Remote',
        description: 'Test',
        status: 'published',
        views_count: 1000,
        applications_count: 50
      });

      await repository.create({
        title: 'Less Popular Job',
        slug: 'less-popular',
        company_id: testCompanyId,
        location: 'Remote',
        description: 'Test',
        status: 'published',
        views_count: 100,
        applications_count: 5
      });
    });

    it('should return jobs ordered by popularity', async () => {
      const jobs = await repository.getTrendingJobs(10);
      
      expect(jobs.length).toBe(2);
      expect(jobs[0].title).toBe('Popular Job');
      expect(jobs[0].views_count).toBeGreaterThan(jobs[1].views_count);
    });

    it('should respect limit parameter', async () => {
      const jobs = await repository.getTrendingJobs(1);
      expect(jobs.length).toBe(1);
      expect(jobs[0].title).toBe('Popular Job');
    });
  });

  describe('getJobsByBadge', () => {
    beforeEach(async () => {
      await repository.create({
        title: 'Hot Job',
        slug: 'hot-job',
        company_id: testCompanyId,
        location: 'Remote',
        description: 'Test',
        status: 'published',
        badge: 'hot'
      });

      await repository.create({
        title: 'New Job',
        slug: 'new-job',
        company_id: testCompanyId,
        location: 'Remote',
        description: 'Test',
        status: 'published',
        badge: 'new'
      });

      await repository.create({
        title: 'Urgent Job',
        slug: 'urgent-job',
        company_id: testCompanyId,
        location: 'Remote',
        description: 'Test',
        status: 'published',
        badge: 'urgent'
      });
    });

    it('should return jobs with hot badge', async () => {
      const jobs = await repository.getJobsByBadge('hot', 10);
      
      expect(jobs.length).toBe(1);
      expect(jobs[0].badge).toBe('hot');
    });

    it('should return jobs with new badge', async () => {
      const jobs = await repository.getJobsByBadge('new', 10);
      
      expect(jobs.length).toBe(1);
      expect(jobs[0].badge).toBe('new');
    });

    it('should return jobs with urgent badge', async () => {
      const jobs = await repository.getJobsByBadge('urgent', 10);
      
      expect(jobs.length).toBe(1);
      expect(jobs[0].badge).toBe('urgent');
    });

    it('should respect limit parameter', async () => {
      const jobs = await repository.getJobsByBadge('hot', 1);
      expect(jobs.length).toBeLessThanOrEqual(1);
    });
  });
});
