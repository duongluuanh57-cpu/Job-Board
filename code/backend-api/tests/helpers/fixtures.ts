import { getTestDb } from './test-db';
import { TestUser } from './auth-helper';

export interface TestJob {
  id?: number;
  company_id: number;
  title: string;
  slug: string;
  description: string;
  location: string;
  work_type: 'remote' | 'hybrid' | 'onsite';
  experience_level: 'junior' | 'middle' | 'senior' | 'lead';
  job_type: 'full-time' | 'part-time' | 'contract' | 'internship';
  salary_min?: number;
  salary_max?: number;
  currency?: string;
  status?: 'draft' | 'published' | 'closed' | 'archived';
  badge?: 'hot' | 'new' | 'urgent' | null;
  views_count?: number;
  applications_count?: number;
  published_at?: Date | null;
  expires_at?: Date | null;
}

export async function createTestJob(jobData: Partial<TestJob> = {}, companyUser?: TestUser): Promise<TestJob> {
  const db = getTestDb();
  
  const defaultJob: TestJob = {
    company_id: companyUser?.id || 1,
    title: `Test Job ${Date.now()}`,
    slug: `test-job-${Date.now()}`,
    description: 'This is a comprehensive test job description that meets the minimum length requirements for job postings. It includes detailed information about the role, responsibilities, and requirements.',
    location: 'Remote',
    work_type: 'remote',
    experience_level: 'middle',
    job_type: 'full-time',
    salary_min: 50000,
    salary_max: 80000,
    currency: 'USD',
    status: 'draft',
    badge: null,
    views_count: 0,
    applications_count: 0,
    published_at: null,
    expires_at: null
  };

  const job = { ...defaultJob, ...jobData };

  const [result] = await db.execute(
    `INSERT INTO jobs (
      company_id, title, slug, description, location, work_type, 
      experience_level, job_type, salary_min, salary_max, currency, 
      status, badge, views_count, applications_count, published_at, expires_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      job.company_id, job.title, job.slug, job.description, job.location,
      job.work_type, job.experience_level, job.job_type, job.salary_min,
      job.salary_max, job.currency, job.status, job.badge, job.views_count,
      job.applications_count, job.published_at, job.expires_at
    ]
  ) as any;

  return {
    ...job,
    id: result.insertId
  };
}

export async function createPublishedJob(jobData: Partial<TestJob> = {}, companyUser?: TestUser): Promise<TestJob> {
  return createTestJob({
    ...jobData,
    status: 'published',
    published_at: new Date()
  }, companyUser);
}

export async function createHotJob(jobData: Partial<TestJob> = {}, companyUser?: TestUser): Promise<TestJob> {
  return createTestJob({
    ...jobData,
    status: 'published',
    badge: 'hot',
    published_at: new Date(),
    views_count: 150
  }, companyUser);
}

export async function createTrendingJobs(count: number = 5, companyUser?: TestUser): Promise<TestJob[]> {
  const jobs: TestJob[] = [];
  
  for (let i = 0; i < count; i++) {
    const job = await createPublishedJob({
      title: `Trending Job ${i + 1}`,
      slug: `trending-job-${i + 1}-${Date.now()}`,
      views_count: 100 - (i * 10), // Descending view counts
      applications_count: 20 - (i * 2)
    }, companyUser);
    
    jobs.push(job);
  }
  
  return jobs;
}

export function createJobPayload(overrides: Partial<TestJob> = {}): Partial<TestJob> {
  return {
    title: 'Software Engineer',
    slug: `software-engineer-${Date.now()}`,
    description: 'We are looking for a talented software engineer to join our team. This role involves developing high-quality applications and working with modern technologies.',
    location: 'San Francisco, CA',
    work_type: 'hybrid',
    experience_level: 'middle',
    job_type: 'full-time',
    salary_min: 80000,
    salary_max: 120000,
    currency: 'USD',
    ...overrides
  };
}

export function createInvalidJobPayload(): Partial<TestJob> {
  return {
    title: '', // Invalid: empty title
    description: 'Short', // Invalid: too short description
    location: '',
    work_type: 'invalid' as any, // Invalid work type
    experience_level: 'invalid' as any, // Invalid experience level
    job_type: 'invalid' as any // Invalid job type
  };
}

export async function seedTestJobs(count: number = 10, companyUser?: TestUser): Promise<TestJob[]> {
  const jobs: TestJob[] = [];
  
  for (let i = 0; i < count; i++) {
    const status = i % 3 === 0 ? 'published' : 'draft';
    const badge = i % 5 === 0 ? 'hot' : i % 7 === 0 ? 'new' : null;
    
    const job = await createTestJob({
      title: `Seeded Job ${i + 1}`,
      slug: `seeded-job-${i + 1}-${Date.now()}`,
      status: status as any,
      badge: badge as any,
      views_count: Math.floor(Math.random() * 200),
      applications_count: Math.floor(Math.random() * 50),
      published_at: status === 'published' ? new Date() : null
    }, companyUser);
    
    jobs.push(job);
  }
  
  return jobs;
}