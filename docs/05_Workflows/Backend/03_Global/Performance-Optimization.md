# 🚀 Performance Optimization

> **Category:** Global Workflow (Auto-apply)  
> **Purpose:** Performance best practices cho mọi operation  
> **Auto-apply:** Yes - Tự động áp dụng khi có thể

---

## 📋 Performance Targets

```yaml
performance_targets:
  - api_response_time:
      p50: < 100ms
      p95: < 500ms
      p99: < 1000ms
      
  - database_query_time:
      p50: < 10ms
      p95: < 50ms
      p99: < 100ms ✅ (Target ms)
      slow_query_rate: < 1%
      
  - cache_operation_time:
      p95: < 10ms
      
  - throughput:
      target: > 1000 req/s
```

---

## 🎯 Optimization Strategies

### 1. Caching Strategy
```yaml
caching:
  - frequently_accessed_data:
      strategy: Cache-Aside
      ttl: 300s (5 minutes)
      example: Job details, user profiles
      
  - expensive_queries:
      strategy: Cache-Aside
      ttl: 3600s (1 hour)
      example: Job statistics, aggregations
      
  - rate_limiting:
      strategy: Counter
      ttl: 3600s (1 hour)
      example: API request counts
```

### 2. Database Optimization
```yaml
database:
  - advanced_indexing: ✅ Complete
      action: Create indexes on frequently queried columns
      standard: [id, user_id, created_at, status]
      advanced:
        - composite: (status, published_at) for filtering + sorting
        - functional: LOWER(email) for case-insensitive search
        - prefix: location(50), query(50) to save space on long text
      implementation:
        - migration: 016_advanced_indexing.sql
        - composite_indexes: jobs, applications, user_activity
        - prefix_indexes: jobs.location, search_history.query
        - functional_indexes: users.email (LOWER)
      
  - table_partitioning: ✅ Complete
      strategy: Range Partitioning by YEAR(created_at)
      threshold: Tables > 1,000,000 rows (e.g., user_activity, search_history, job_views)
      benefit: Pruning (scans only relevant year), easier maintenance
      implementation:
        - migration: 017_implement_partitioning.sql
        - partitioned_tables: [user_activity, search_history, job_views]
        - partition_scheme: p2024, p2025, p2026, p_future
        - maintenance: Automatic partition creation job active
      
  - json_optimization: ✅ Complete
      strategy: Generated columns + indexes for JSON fields
      implementation:
        - migration: 018_advanced_json_fts.sql
        - json_columns: user_activity.metadata, jobs.attributes
        - generated_columns: search_history (min_salary, max_salary, job_type from JSON)
        - indexed: All generated columns for fast filtering
      
  - query_optimization:
      action: Use EXPLAIN to verify Partition Pruning and Index usage
      avoid: N+1 queries, SELECT *
      patterns:
        - N+1 elimination: Use `BatchLoader` (src/utils/batch-loader.ts)
        - Pagination: Use cursor-based pagination (paginateByCursor)
        - Aggregation: Use conditional aggregation (SUM(CASE WHEN...))
      tools:
        - Analysis: `npm run analyze:slow-queries`
        - Explain: `npm run explain "SQL"`
        - Audit: `npm run audit:indexes`
        - Suggestions: `npm run optimize:queries`
      
  - connection_pooling: ✅ Complete
      writer_pool:
        connectionLimit: 50
        maxIdle: 10
        idleTimeout: 60000
        enableKeepAlive: true
        keepAliveInitialDelay: 10000
      reader_pools:
        strategy: Random load balancing
        fallback: Writer pool if no replicas
      implementation:
        - file: src/config/database.ts
        - pattern: getWriter() for writes, getReader() for reads
        - monitoring: pool-monitor.ts (optional)
        - detailed_workflow: [[Database-Scaling-Workflow.md]]
```

### 3. Search Optimization

```yaml
search_strategies:
  - small_dataset (< 10k rows):
      strategy: ILIKE with indexes
      implementation: WHERE title ILIKE '%search%'
  
  - medium_dataset (10k - 100k rows): ✅ Complete
      strategy: Full-text search (MySQL FULLTEXT)
      implementation: |
        -- MySQL FULLTEXT Implementation
        ALTER TABLE jobs ADD FULLTEXT idx_jobs_title_desc_fts (title, description);
        ALTER TABLE jobs ADD FULLTEXT idx_jobs_location_fts (location);
        
        -- Natural Language Mode
        SELECT * FROM jobs 
        WHERE MATCH(title, description) AGAINST(? IN NATURAL LANGUAGE MODE);
        
        -- Boolean Mode (with operators: +, -, *, ~)
        SELECT * FROM jobs 
        WHERE MATCH(title, description) AGAINST('+developer -junior' IN BOOLEAN MODE);
      
      features:
        - natural_language_mode: Relevance scoring
        - boolean_mode: Operators (+required, -exclude, *wildcard, ~reduce)
        - search_with_filters: Location, work_type, salary, experience
        - search_history: Tracking with JSON filters
        - autocomplete: Popular/trending searches
      
      repository: src/repositories/search.repository.ts
      migration: 018_advanced_json_fts.sql
  
  - large_dataset (> 100k rows):
      strategy: Dedicated search service (Elasticsearch/Meilisearch)
      note: Consider when FULLTEXT performance degrades
```

### 4. Rate Limiting

```yaml
rate_limiting_strategy:
  - implementation: @fastify/rate-limit
  - limits:
      global: 1000 req/min/ip
      login: 5 req/min/ip
      search: 100 req/min/user
```

### 5. Resilience Patterns

```yaml
resilience_patterns:
  - retry:
      use_for: Transient failures (network, timeout)
      strategy: Exponential backoff (1s, 2s, 4s)
  
  - fallback:
      use_for: Service degradation
      strategy: Return cached or default data
  
  - circuit_breaker:
      use_for: Prevent cascading failures
      threshold: 5 failures
      timeout: 60s
```

### 6. CPU & Security Optimization
```yaml
crypto_optimization:
  - high_entropy_tokens:
      strategy: SHA-256 (instead of Bcrypt)
      use_case: Refresh tokens, session tokens
      benefit: 90%+ CPU reduction on auth hot-path
      security: Use crypto.timingSafeEqual for comparison
  
  - password_hashing:
      strategy: Argon2id or Bcrypt (Cost 10-12)
      use_case: User passwords
      benefit: Security against brute-force (CPU-intensive by design)
```

---

## 💡 Code Examples

### Search Optimization (MySQL FULLTEXT) ✅
```typescript
// Natural Language Mode (relevance scoring)
async function searchJobs(query: string, options: SearchOptions = {}) {
  const { mode = 'natural', limit = 20 } = options;
  
  const searchMode = mode === 'boolean' 
    ? 'IN BOOLEAN MODE' 
    : 'IN NATURAL LANGUAGE MODE';
  
  return await db.raw(`
    SELECT
      id,
      title,
      description,
      location,
      MATCH(title, description) AGAINST(? ${searchMode}) as relevance
    FROM jobs
    WHERE MATCH(title, description) AGAINST(? ${searchMode})
    ORDER BY relevance DESC
    LIMIT ?
  `, [query, query, limit]);
}

// Boolean Mode (with operators)
async function advancedSearch(query: string) {
  // Example: "+developer -junior *script" 
  // (+required, -exclude, *wildcard)
  return await searchJobs(query, { mode: 'boolean' });
}

// Search with filters (location, salary, etc.)
async function searchWithFilters(query: string, filters: JobFilters) {
  let sql = `
    SELECT
      id,
      title,
      description,
      MATCH(title, description) AGAINST(? IN NATURAL LANGUAGE MODE) as relevance
    FROM jobs
    WHERE MATCH(title, description) AGAINST(? IN NATURAL LANGUAGE MODE)
  `;
  
  const params: any[] = [query, query];
  
  if (filters.location) {
    sql += ` AND location = ?`;
    params.push(filters.location);
  }
  
  if (filters.minSalary) {
    sql += ` AND salary_min >= ?`;
    params.push(filters.minSalary);
  }
  
  sql += ` ORDER BY relevance DESC LIMIT 20`;
  
  return await db.raw(sql, params);
}
```

### Rate Limiting (Fastify)
```typescript
app.register(rateLimit, {
  max: 100,
  timeWindow: '1 minute',
  keyGenerator: (req) => req.user?.id || req.ip,
});
```

### Resilience Pattern (Circuit Breaker)
```typescript
try {
  return await breaker.execute(async () => {
    return await externalService.getData();
  });
} catch (error) {
  return fallbackData;
}
```

---

## 📊 Performance Monitoring

### Key Metrics
```yaml
monitor:
  - response_time:
      metric: http_request_duration_ms
      alert: p95 > 200ms for 5m ✅
      
  - database_performance:
      metric: db_query_duration_seconds
      alert: p95 > 50ms for 5m ✅
      
  - slow_queries:
      metric: db_slow_queries_total
      alert: rate > 0.01 (1%) ✅
      
  - cache_hit_rate:
      metric: cache_hit_rate
      alert: < 80% for 10m
      
  - latency_budget_violations:
      metric: latency_budget_violations_total
      alert: budget_type="p99" > 0 ✅
```

---

## ✅ Best Practices

### ✅ DO:
- Cache frequently accessed data
- Create database indexes (including FULLTEXT for search)
- Use pagination for large datasets
- Perform async operations when possible
- Monitor performance metrics
- Implement rate limiting and resilience patterns
- Use connection pooling

### ❌ DON'T:
- Don't return all data without pagination
- Don't use SELECT * in queries
- Don't skip caching for expensive operations
- Don't block requests for non-critical operations
- Don't ignore slow query logs
- Don't forget to create indexes

---

## 🔗 Related Workflows

- [[Caching-Workflow.md]] - Caching strategies
- [[SQL-Optimization-Workflow.md]] - Query & Index optimization
- [[Observability-Monitoring.md]] - Performance monitoring
- [[Search-Analytics-Workflow.md]] - Full-text search implementation

---

*Category: Global | Auto-apply: When applicable | Required: Always consider*
*Last Updated: 24/04/2026 | MySQL Advanced Optimizations Complete ✅*

