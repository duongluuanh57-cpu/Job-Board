# Search & Analytics Guide

Complete guide for implementing and using the Search & Analytics features in the Fastify Backend API.

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Search Features](#search-features)
- [Analytics Features](#analytics-features)
- [API Reference](#api-reference)
- [Caching Strategy](#caching-strategy)
- [Performance Optimization](#performance-optimization)
- [Cron Jobs](#cron-jobs)
- [Best Practices](#best-practices)

---

## Overview

Phase 3.3 introduces advanced search and analytics capabilities:

### Search Features
- **Full-Text Search** - MySQL FULLTEXT index for fast job search
- **Advanced Filtering** - Location, salary, experience, work type
- **Search Suggestions** - Autocomplete based on popular searches
- **Popular Searches** - Track and display trending searches
- **Search History** - User search history tracking

### Analytics Features
- **Job View Tracking** - Track every job view with metadata
- **User Activity Tracking** - Track all user actions
- **Performance Metrics** - Daily aggregated metrics per job
- **Conversion Analytics** - View-to-application conversion rates
- **Platform Analytics** - System-wide metrics

---

## Architecture

### Database Schema

```sql
-- Search History
search_history
  - id, user_id, search_query, search_type
  - filters (JSON), results_count, clicked_job_id
  - session_id, ip_address, user_agent

-- Popular Searches (Aggregated)
popular_searches
  - search_query, search_count, click_count
  - last_searched_at

-- Job Views
job_views
  - id, job_id, user_id, session_id
  - ip_address, referrer, user_agent
  - view_duration, created_at

-- User Activity
user_activity
  - id, user_id, activity_type
  - entity_type, entity_id, metadata (JSON)
  - ip_address, user_agent

-- Job Performance (Aggregated Daily)
job_performance
  - job_id, date
  - views_total, views_unique, views_anonymous
  - applications_count, saves_count, shares_count
  - view_to_apply_rate, avg_view_duration
  - source_search, source_direct, source_referral
```

### Layer Architecture

```
┌─────────────────────────────────────────┐
│           API Routes Layer              │
│  /search, /analytics                    │
└─────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────┐
│         Service Layer                   │
│  searchService, analyticsService        │
│  - Business logic                       │
│  - Caching                              │
│  - Async operations                     │
└─────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────┐
│       Repository Layer                  │
│  searchRepository, analyticsRepository  │
│  - Database queries                     │
│  - Data aggregation                     │
└─────────────────────────────────────────┘
                  ↓
┌─────────────────────────────────────────┐
│         Cache Layer (Redis)             │
│  - Search results caching               │
│  - Analytics caching                    │
│  - View count batching                  │
└─────────────────────────────────────────┘
```

---

## Search Features

### 1. Full-Text Search

**MySQL FULLTEXT Index:**
```sql
-- Already exists in jobs table
FULLTEXT idx_search (title, description)
```

**Search Query:**
```typescript
// Natural language search
const results = await searchService.search({
  query: 'senior nodejs developer',
  filters: {
    location: 'Ho Chi Minh',
    work_type: 'remote',
    salary_min: 20000000,
  },
  page: 1,
  limit: 20,
});
```

**Relevance Scoring:**
```sql
-- Automatic relevance scoring
MATCH(title, description) AGAINST('query' IN NATURAL LANGUAGE MODE)
-- Results ordered by: relevance_score DESC, published_at DESC
```

### 2. Advanced Filtering

**Available Filters:**
```typescript
interface SearchFilters {
  location?: string;              // LIKE search
  work_type?: 'onsite' | 'remote' | 'hybrid';
  job_type?: 'full-time' | 'part-time' | 'contract' | 'internship';
  experience_level?: 'fresher' | 'junior' | 'middle' | 'senior' | 'all';
  salary_min?: number;            // Minimum expected salary
  salary_max?: number;            // Maximum expected salary
  company_id?: number;            // Filter by company
}
```

**Example:**
```bash
POST /api/v1/search?q=developer&location=Hanoi&work_type=remote&salary_min=15000000
```

### 3. Search Suggestions (Autocomplete)

**Implementation:**
```typescript
// Get suggestions based on job titles
const suggestions = await searchService.getSuggestions('node', 10);
// Returns: ['Node.js Developer', 'Node.js Backend Engineer', ...]
```

**API Endpoint:**
```bash
GET /api/v1/search/suggestions?q=node&limit=10
```

**Caching:**
- Cache TTL: 1 hour
- Cache key: `search:suggestions:{query}`

### 4. Popular & Trending Searches

**Popular Searches:**
```typescript
// All-time popular searches
const popular = await searchService.getPopularSearches(10);
```

**Trending Searches:**
```typescript
// Last 7 days trending
const trending = await searchService.getTrendingSearches(10);
```

**API Endpoints:**
```bash
GET /api/v1/search/popular?limit=10
GET /api/v1/search/trending?limit=10
```

### 5. Search History

**Automatic Tracking:**
```typescript
// Automatically tracked on every search
{
  user_id: 123,
  search_query: 'nodejs developer',
  search_type: 'advanced',
  filters: { location: 'Hanoi' },
  results_count: 45,
  session_id: 'abc123',
  ip_address: '1.2.3.4',
}
```

**User History:**
```bash
GET /api/v1/search/history?limit=20
Authorization: Bearer {token}
```

---

## Analytics Features

### 1. Job View Tracking

**Track View:**
```typescript
// Public endpoint - no auth required
await analyticsService.trackJobView({
  jobId: 123,
  userId: 456,           // Optional
  sessionId: 'abc123',
  ipAddress: '1.2.3.4',
  referrer: 'https://google.com',
  userAgent: 'Mozilla/5.0...',
  viewDuration: 45,      // seconds
});
```

**API Endpoint:**
```bash
POST /api/v1/analytics/track/view
Content-Type: application/json

{
  "job_id": 123,
  "session_id": "abc123",
  "referrer": "https://google.com",
  "view_duration": 45
}
```

**Batching Strategy:**
```typescript
// Views are batched using Redis counters
// Every 10 views → Write to database
// Authenticated users → Immediate write
```

### 2. User Activity Tracking

**Track Activity:**
```typescript
// Authenticated endpoint
await analyticsService.trackActivity({
  userId: 123,
  activityType: 'apply',
  entityType: 'job',
  entityId: 456,
  metadata: { source: 'search' },
  ipAddress: '1.2.3.4',
});
```

**Activity Types:**
- `search` - User performed a search
- `view` - User viewed an entity
- `apply` - User applied to a job
- `save` - User saved a job
- `share` - User shared a job
- `login` - User logged in
- `profile_update` - User updated profile

**API Endpoint:**
```bash
POST /api/v1/analytics/track/activity
Authorization: Bearer {token}
Content-Type: application/json

{
  "activity_type": "apply",
  "entity_type": "job",
  "entity_id": 456,
  "metadata": { "source": "search" }
}
```

### 3. Job Analytics Summary

**Get Summary:**
```typescript
const summary = await analyticsService.getJobAnalytics(jobId, 30);

// Returns:
{
  total_views: 1250,
  unique_views: 890,
  total_applications: 45,
  conversion_rate: 3.6,
  avg_view_duration: 67,
  top_referrers: [
    { referrer: 'google.com', count: 450 },
    { referrer: 'Direct', count: 300 },
  ],
  views_by_date: [
    { date: '2026-04-01', views: 42 },
    { date: '2026-04-02', views: 38 },
  ]
}
```

**API Endpoint:**
```bash
GET /api/v1/analytics/jobs/123?days=30
Authorization: Bearer {token}
```

### 4. Job Performance Metrics

**Daily Aggregated Metrics:**
```typescript
const performance = await analyticsService.getJobPerformance(
  jobId,
  startDate,
  endDate
);

// Returns array of daily metrics:
[
  {
    job_id: 123,
    date: '2026-04-22',
    views_total: 42,
    views_unique: 35,
    views_anonymous: 20,
    views_authenticated: 15,
    avg_view_duration: 67.5,
    applications_count: 3,
    saves_count: 8,
    shares_count: 2,
    view_to_apply_rate: 7.14,
    source_search: 25,
    source_direct: 10,
    source_referral: 5,
    source_social: 2,
  }
]
```

**API Endpoint:**
```bash
GET /api/v1/analytics/jobs/123/performance?start_date=2026-04-01&end_date=2026-04-22
Authorization: Bearer {token}
```

### 5. Top Performing Jobs

**Get Top Jobs:**
```typescript
const topJobs = await analyticsService.getTopPerformingJobs(
  'views',    // or 'applications', 'conversion'
  30,         // days
  10          // limit
);

// Returns:
[
  { job_id: 123, title: 'Senior Node.js Developer', value: 1250 },
  { job_id: 456, title: 'React Frontend Engineer', value: 980 },
]
```

**API Endpoint:**
```bash
GET /api/v1/analytics/top-jobs?metric=views&days=30&limit=10
Authorization: Bearer {token}
```

### 6. Platform Analytics

**System-Wide Metrics:**
```typescript
const analytics = await analyticsService.getPlatformAnalytics(30);

// Returns:
{
  total_jobs: 1250,
  total_views: 45000,
  total_applications: 1800,
  total_users: 3500,
  avg_conversion_rate: 4.0,
  active_jobs: 890,
}
```

**API Endpoint:**
```bash
GET /api/v1/analytics/platform?days=30
Authorization: Bearer {token}
# Admin only
```

---

## API Reference

### Search Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/v1/search` | Optional | Full-text search |
| GET | `/api/v1/search/suggestions` | No | Autocomplete suggestions |
| GET | `/api/v1/search/popular` | No | Popular searches |
| GET | `/api/v1/search/trending` | No | Trending searches |
| POST | `/api/v1/search/click` | No | Record search click |
| GET | `/api/v1/search/history` | Yes | User search history |
| DELETE | `/api/v1/search/cache` | Admin | Clear search cache |

### Analytics Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/v1/analytics/track/view` | No | Track job view |
| POST | `/api/v1/analytics/track/activity` | Yes | Track user activity |
| GET | `/api/v1/analytics/jobs/:id` | Employer/Admin | Job analytics summary |
| GET | `/api/v1/analytics/jobs/:id/performance` | Employer/Admin | Job performance metrics |
| GET | `/api/v1/analytics/users/:id/activity` | User/Admin | User activity history |
| GET | `/api/v1/analytics/top-jobs` | Employer/Admin | Top performing jobs |
| GET | `/api/v1/analytics/platform` | Admin | Platform analytics |
| POST | `/api/v1/analytics/aggregate` | Admin | Trigger aggregation |
| DELETE | `/api/v1/analytics/cache` | Admin | Clear analytics cache |

---

## Caching Strategy

### Search Caching

```typescript
// Search results - 5 minutes
CacheKeys.searchResults(query, filters, page, limit)
TTL: 300 seconds

// Search suggestions - 1 hour
CacheKeys.searchSuggestions(query)
TTL: 3600 seconds

// Popular/Trending - 30-60 minutes
'search:popular' → 3600 seconds
'search:trending' → 1800 seconds
```

### Analytics Caching

```typescript
// Job analytics - 1 hour
CacheKeys.jobAnalytics(jobId, days)
TTL: 3600 seconds

// View counts - Batched writes
'analytics:views:job:{id}' → 3600 seconds
Write to DB every 10 views

// User activity - 5 minutes
'analytics:activity:user:{id}' → 300 seconds
```

### Cache Invalidation

```typescript
// On new search
await cacheService.del('search:popular');
await cacheService.del('search:trending');

// On new view
await cacheService.del(CacheKeys.jobAnalytics(jobId));

// On daily aggregation
await cacheService.delPattern('analytics:*');
```

---

## Performance Optimization

### 1. Database Indexes

```sql
-- Search performance
FULLTEXT idx_search (title, description)
INDEX idx_location (location)
INDEX idx_published_at (published_at)

-- Analytics performance
INDEX idx_job_id (job_id)
INDEX idx_user_id (user_id)
INDEX idx_created_at (created_at)
INDEX idx_job_user (job_id, user_id)
```

### 2. Batched Writes

```typescript
// View tracking - batch every 10 views
const viewCount = await cacheService.incr(`analytics:views:job:${jobId}`);
if (viewCount % 10 === 0) {
  await analyticsRepository.recordJobView(entry);
}
```

### 3. Async Operations

```typescript
// Don't wait for analytics
this.recordSearchAsync(entry).catch(err => {
  logger.error('Failed to record search', err);
});
```

### 4. Query Optimization

```typescript
// Use parallel queries
const [results, total] = await Promise.all([
  searchRepository.searchJobs(query, filters, limit, offset),
  searchRepository.countSearchResults(query, filters),
]);
```

---

## Cron Jobs

### Daily Analytics Aggregation

**Schedule:** Run daily at 2:00 AM

```bash
# Crontab entry
0 2 * * * cd /path/to/app && npm run aggregate:analytics

# Manual run
npm run aggregate:analytics

# Specific date
npm run aggregate:analytics 2026-04-22
```

**What it does:**
1. Aggregates all job views for the previous day
2. Calculates unique views, conversion rates
3. Tracks traffic sources
4. Updates `job_performance` table
5. Clears analytics cache

**Script:**
```typescript
// src/scripts/aggregate-analytics.ts
await analyticsService.aggregateDailyMetrics(targetDate);
```

### View Count Flush (Optional)

**Schedule:** Every 5 minutes

```bash
# Flush cached view counts to database
*/5 * * * * cd /path/to/app && npm run flush:views
```

---

## Best Practices

### 1. Search Implementation

✅ **DO:**
- Use FULLTEXT search for text queries
- Cache search results for common queries
- Track search history for analytics
- Implement pagination (limit max 100)
- Use relevance scoring

❌ **DON'T:**
- Use LIKE '%query%' for full-text search
- Return all results without pagination
- Ignore search analytics
- Allow unlimited result sets

### 2. Analytics Implementation

✅ **DO:**
- Track views asynchronously
- Batch write operations
- Use cache counters for high-frequency events
- Aggregate metrics daily
- Invalidate cache after aggregation

❌ **DON'T:**
- Block user requests for analytics
- Write every view immediately to DB
- Query raw analytics tables for reports
- Keep stale cache indefinitely

### 3. Performance

✅ **DO:**
- Use database indexes
- Cache frequently accessed data
- Batch database writes
- Run aggregations off-peak hours
- Monitor query performance

❌ **DON'T:**
- Run complex queries on every request
- Aggregate in real-time
- Skip caching for expensive queries
- Ignore slow query logs

### 4. Privacy & Security

✅ **DO:**
- Anonymize IP addresses (optional)
- Respect user privacy settings
- Limit data retention (GDPR)
- Secure analytics endpoints
- Rate limit tracking endpoints

❌ **DON'T:**
- Store sensitive user data
- Expose analytics to unauthorized users
- Keep analytics data forever
- Allow public access to detailed analytics

---

## Testing

### Unit Tests

```typescript
// Search service tests
describe('SearchService', () => {
  it('should search jobs with filters', async () => {
    const results = await searchService.search({
      query: 'nodejs',
      filters: { location: 'Hanoi' },
    });
    expect(results.results).toBeDefined();
  });

  it('should cache search results', async () => {
    // First call - cache miss
    await searchService.search({ query: 'nodejs' });
    
    // Second call - cache hit
    const cached = await searchService.search({ query: 'nodejs' });
    expect(cached).toBeDefined();
  });
});

// Analytics service tests
describe('AnalyticsService', () => {
  it('should track job view', async () => {
    await analyticsService.trackJobView({
      jobId: 123,
      userId: 456,
    });
    // Verify tracking
  });

  it('should batch view counts', async () => {
    // Track 10 views
    for (let i = 0; i < 10; i++) {
      await analyticsService.trackJobView({ jobId: 123 });
    }
    // Verify batch write
  });
});
```

### Integration Tests

```typescript
// Search API tests
describe('POST /api/v1/search', () => {
  it('should return search results', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/search?q=nodejs',
    });
    
    expect(response.statusCode).toBe(200);
    expect(response.json().data).toBeInstanceOf(Array);
  });
});

// Analytics API tests
describe('POST /api/v1/analytics/track/view', () => {
  it('should track job view', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/analytics/track/view',
      payload: { job_id: 123 },
    });
    
    expect(response.statusCode).toBe(200);
  });
});
```

---

## Troubleshooting

### Search Issues

**Problem:** Slow search queries
```sql
-- Check FULLTEXT index
SHOW INDEX FROM jobs WHERE Key_name = 'idx_search';

-- Analyze query performance
EXPLAIN SELECT * FROM jobs 
WHERE MATCH(title, description) AGAINST('query' IN NATURAL LANGUAGE MODE);
```

**Problem:** No search results
- Check if FULLTEXT index exists
- Verify search query is not empty
- Check job status (must be 'published')
- Verify deleted_at IS NULL

### Analytics Issues

**Problem:** View counts not updating
- Check Redis connection
- Verify cache counter increments
- Check batch write threshold (10 views)
- Review error logs

**Problem:** Aggregation fails
- Check database connection
- Verify date format
- Check for missing foreign keys
- Review aggregation query

---

## Migration

### Run Migration

```bash
# Run migration
npm run migrate:up

# Check status
npm run migrate:status
```

### Verify Tables

```sql
-- Check tables created
SHOW TABLES LIKE '%search%';
SHOW TABLES LIKE '%analytics%';

-- Verify indexes
SHOW INDEX FROM search_history;
SHOW INDEX FROM job_views;
SHOW INDEX FROM job_performance;
```

---

## Monitoring

### Key Metrics

```typescript
// Search metrics
- search_queries_total
- search_results_count
- search_cache_hit_rate
- search_duration_seconds

// Analytics metrics
- job_views_total
- user_activity_total
- analytics_aggregation_duration
- analytics_cache_hit_rate
```

### Logs

```typescript
// Search logs
logger.info('Search cache hit', { query, page });
logger.info('Search recorded', { searchId, query });

// Analytics logs
logger.info('Job view recorded to DB', { jobId, userId, viewCount });
logger.info('Daily analytics aggregated', { date });
```

---

## Next Steps

1. **Elasticsearch Integration** (Optional)
   - For advanced search features
   - Better performance at scale
   - Faceted search

2. **A/B Testing Framework**
   - Test search algorithms
   - Optimize conversion rates
   - Track experiment results

3. **Machine Learning**
   - Personalized search results
   - Job recommendations
   - Predictive analytics

---

*Last updated: 2026-04-22*  
*Phase: 3.3 - Search & Analytics*
