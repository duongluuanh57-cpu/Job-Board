import type { RowDataPacket } from 'mysql2/promise';

export interface JobRow extends RowDataPacket {
  id: number;
  company_id: number;
  title: string;
  slug: string;
  description: string;
  requirements: string | null;
  benefits: string | null;
  
  // Salary
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  salary_period: 'hour' | 'day' | 'month' | 'year';
  salary_negotiable: boolean;
  
  // Location
  location: string;
  work_type: 'onsite' | 'remote' | 'hybrid';
  
  // Experience
  experience_min: number | null;
  experience_max: number | null;
  experience_level: 'fresher' | 'junior' | 'middle' | 'senior' | 'all';
  
  // Job Details
  job_type: 'full-time' | 'part-time' | 'contract' | 'internship';
  positions_available: number;
  deadline: Date | null;
  
  // Status & Badges
  status: 'draft' | 'published' | 'closed' | 'expired';
  badge: 'hot' | 'new' | 'urgent' | null;
  
  // Analytics
  views_count: number;
  applications_count: number;
  
  // Timestamps
  published_at: Date | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
  
  // Company info (from JOIN)
  company_name?: string;
  company_logo?: string;
}

export interface CreateJobData {
  company_id: number;
  title: string;
  slug: string;
  description: string;
  requirements?: string;
  benefits?: string;
  salary_min?: number;
  salary_max?: number;
  salary_currency?: string;
  salary_period?: 'hour' | 'day' | 'month' | 'year';
  salary_negotiable?: boolean;
  location: string;
  work_type?: 'onsite' | 'remote' | 'hybrid';
  experience_min?: number;
  experience_max?: number;
  experience_level?: 'fresher' | 'junior' | 'middle' | 'senior' | 'all';
  job_type?: 'full-time' | 'part-time' | 'contract' | 'internship';
  positions_available?: number;
  deadline?: Date;
  status?: 'draft' | 'published' | 'closed' | 'expired';
  badge?: 'hot' | 'new' | 'urgent' | null;
}

export interface UpdateJobData {
  title?: string;
  slug?: string;
  description?: string;
  requirements?: string;
  benefits?: string;
  salary_min?: number;
  salary_max?: number;
  salary_currency?: string;
  salary_period?: 'hour' | 'day' | 'month' | 'year';
  salary_negotiable?: boolean;
  location?: string;
  work_type?: 'onsite' | 'remote' | 'hybrid';
  experience_min?: number;
  experience_max?: number;
  experience_level?: 'fresher' | 'junior' | 'middle' | 'senior' | 'all';
  job_type?: 'full-time' | 'part-time' | 'contract' | 'internship';
  positions_available?: number;
  deadline?: Date;
  status?: 'draft' | 'published' | 'closed' | 'expired';
  badge?: 'hot' | 'new' | 'urgent' | null;
}

export interface JobFilters {
  status?: string;
  location?: string;
  work_type?: string;
  experience_level?: string;
  job_type?: string;
  badge?: string;
  company_id?: number;
  search?: string;
}

export interface JobResponse {
  id: number;
  company_id: number;
  company_name: string | null;
  company_logo: string | null;
  title: string;
  slug: string;
  description: string;
  requirements: string | null;
  benefits: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  salary_period: string;
  salary_negotiable: boolean;
  location: string;
  work_type: string;
  experience_min: number | null;
  experience_max: number | null;
  experience_level: string;
  job_type: string;
  positions_available: number;
  deadline: string | null;
  status: string;
  badge: string | null;
  views_count: number;
  applications_count: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}
