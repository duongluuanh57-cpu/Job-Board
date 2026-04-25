import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { createJobSchema } from '../../src/routes/jobs.js';

describe('Advanced Testing: Property-based testing', () => {
  it('should validate valid job inputs', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1 }), // company_id
        fc.string({ minLength: 5, maxLength: 255 }), // title
        fc.string({ minLength: 3, maxLength: 255 }), // slug
        fc.string({ minLength: 20 }), // description
        fc.string({ minLength: 2, maxLength: 255 }), // location
        (company_id, title, slug, description, location) => {
          const result = createJobSchema.safeParse({
            company_id,
            title,
            slug,
            description,
            location,
            salary_currency: 'VND',
            salary_period: 'month',
            salary_negotiable: false,
            work_type: 'onsite',
            experience_level: 'all',
            job_type: 'full-time',
            positions_available: 1,
            status: 'draft'
          });
          
          expect(result.success).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should reject inputs with long string lengths for bounded fields', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1 }), 
        fc.string({ minLength: 256 }), // Over title limit
        fc.string({ minLength: 3, maxLength: 255 }), 
        fc.string({ minLength: 20 }), 
        fc.string({ minLength: 2, maxLength: 255 }), 
        (company_id, title, slug, description, location) => {
          const result = createJobSchema.safeParse({
            company_id,
            title,
            slug,
            description,
            location
          });
          
          expect(result.success).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });
});
