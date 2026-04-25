import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildTestApp } from '../helpers/test-app.js';
import { setupMockDb } from '../helpers/mock-db.js';
import type { FastifyInstance } from 'fastify';

describe('Advanced Testing: Snapshot Testing', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    await setupMockDb();
    app = await buildTestApp({ disableMetrics: true });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/jobs/published should match response snapshot', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/jobs/published',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    
    // We ignore volatile fields like timestamps or dynamically generated values
    // by masking them so the snapshot doesn't fail on re-runs.
    const maskedBody = body.data.map((job: any) => ({
      ...job,
      created_at: 'MASKED_DATETIME',
      updated_at: 'MASKED_DATETIME',
      published_at: job.published_at ? 'MASKED_DATETIME' : null,
    }));

    // Expect the modified body to match snapshot!
    expect(maskedBody).toMatchSnapshot();
  });

  it('GET /api/v1/jobs/trending should match response snapshot', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/jobs/trending',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    
    const maskedBody = body.data.map((job: any) => ({
      ...job,
      created_at: 'MASKED_DATETIME',
      updated_at: 'MASKED_DATETIME',
      published_at: job.published_at ? 'MASKED_DATETIME' : null,
    }));

    expect(maskedBody).toMatchSnapshot();
  });
});
