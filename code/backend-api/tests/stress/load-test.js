import http from 'k6/http';
import { check, sleep } from 'k6';

/**
 * K6 Stress Test Configuration
 * Simulates high traffic load to validate Phase 4 optimizations
 */
export const options = {
  stages: [
    { duration: '1m', target: 100 },  // Ramp up to 100 users
    { duration: '3m', target: 100 },  // Stay at 100 users
    { duration: '1m', target: 500 },  // Ramp up to 500 users (Stress)
    { duration: '3m', target: 500 },  // Stay at 500 users
    { duration: '1m', target: 1000 }, // Ramp up to 1000 users (Spike)
    { duration: '2m', target: 1000 }, // Stay at 1000 users
    { duration: '1m', target: 0 },    // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<200'], // 95% of requests must be below 200ms
    http_req_failed: ['rate<0.01'],   // Error rate must be less than 1%
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:4000/api/v1';

export default function () {
  // 1. Search Jobs (Heavy query with Full-text)
  const searchRes = http.get(`${BASE_URL}/search?q=developer&location=Vietnam`);
  check(searchRes, {
    'search status is 200': (r) => r.status === 200,
    'search time < 100ms': (r) => r.timings.duration < 100,
  });

  sleep(1);

  // 2. Get Job Details (Cached L1/L2)
  const jobRes = http.get(`${BASE_URL}/jobs/1`);
  check(jobRes, {
    'job details status is 200': (r) => r.status === 200,
    'job detail is cached': (r) => r.headers['X-Cache-Hit'] === 'L1' || r.headers['X-Cache-Hit'] === 'L2',
  });

  sleep(1);

  // 3. Health Check (Infrastructure)
  const healthRes = http.get(`${BASE_URL.replace('/api/v1', '')}/health/full`);
  check(healthRes, {
    'health check status is 200': (r) => r.status === 200,
  });

  sleep(2);
}
