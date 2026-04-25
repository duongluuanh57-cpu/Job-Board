# 🔄 Standard CRUD Operations

> **Category:** Core Workflow (Bắt buộc)  
> **Purpose:** Standard patterns cho Create, Read, Update, Delete operations

---

## 📋 CRUD Flow

```yaml
crud_operations:
  - CREATE:
      steps: [validate_input, set_defaults, insert_db, return_created]
      status: 201
  
  - READ:
      steps: [validate_params, query_db, transform_response]
      status: 200
  
  - UPDATE:
      steps: [validate_input, check_exists, update_db, return_updated]
      status: 200
  
  - DELETE:
      steps: [check_exists, soft_delete, return_success]
      status: 200
```

---

## 1️⃣ CREATE Operation

```typescript
// POST /api/v1/jobs
async function createJob(req: FastifyRequest, reply: FastifyReply) {
  // Step 1: Validate input
  const parsed = createJobSchema.safeParse(req.body);
  if (!parsed.success) {
    return reply.status(400).send({ 
      error: 'Validation failed', 
      details: parsed.error.errors 
    });
  }

  // Step 2: Set defaults
  const data = {
    ...parsed.data,
    status: 'draft',
    created_at: new Date(),
    updated_at: new Date(),
  };

  // Step 3: Insert to database
  const job = await jobRepository.create(data, req); // <--- Pass req for timing

  // Step 4: Return created resource
  return reply.status(201).send({ data: job });
}
```

**Status Codes:**
- `201 Created` - Resource created successfully
- `400 Bad Request` - Validation failed
- `401 Unauthorized` - Not authenticated
- `403 Forbidden` - Not authorized
- `422 Unprocessable Entity` - Business rule violation

---

## 2️⃣ READ Operation

```typescript
// GET /api/v1/jobs/:id
async function getJob(req: FastifyRequest, reply: FastifyReply) {
  // Step 1: Validate params
  const { id } = req.params;

  // Step 2: Query database with caching (L1/L2)
  const job = await cacheService.getOrSet(
    CacheKeys.job(id),
    () => jobRepository.findById(id),
    300, // TTL 5 minutes
    req // <--- Pass request for sub-timing tracking
  );

  // Step 3: Check if exists
  if (!job) {
    return reply.status(404).send({ error: 'Job not found' });
  }

  // Step 4: Transform and return
  return reply.send({ data: job });
}
```

**Status Codes:**
- `200 OK` - Resource found
- `404 Not Found` - Resource doesn't exist

---

## 3️⃣ UPDATE Operation

```typescript
// PATCH /api/v1/jobs/:id
async function updateJob(req: FastifyRequest, reply: FastifyReply) {
  // Step 1: Validate input
  const parsed = updateJobSchema.safeParse(req.body);
  if (!parsed.success) {
    return reply.status(400).send({ 
      error: 'Validation failed', 
      details: parsed.error.errors 
    });
  }

  // Step 2: Check if exists
  const existing = await jobRepository.findById(req.params.id);
  if (!existing) {
    return reply.status(404).send({ error: 'Job not found' });
  }

  // Step 3: Update database
  const data = {
    ...parsed.data,
    updated_at: new Date(),
  };
  const job = await jobRepository.update(req.params.id, data, req); // <--- Pass req for timing

  // Step 4: Invalidate cache
  await cacheService.del(CacheKeys.job(req.params.id), req);
  await cacheService.delPattern('job:list:*');

  // Step 5: Return updated resource
  return reply.send({ data: job });
}
```

**Status Codes:**
- `200 OK` - Resource updated
- `400 Bad Request` - Validation failed
- `404 Not Found` - Resource doesn't exist
- `422 Unprocessable Entity` - Business rule violation

---

## 4️⃣ DELETE Operation

```typescript
// DELETE /api/v1/jobs/:id
async function deleteJob(req: FastifyRequest, reply: FastifyReply) {
  // Step 1: Check if exists
  const existing = await jobRepository.findById(req.params.id);
  if (!existing) {
    return reply.status(404).send({ error: 'Job not found' });
  }

  // Step 2: Soft delete (set deleted_at)
  await jobRepository.softDelete(req.params.id);

  // Step 3: Invalidate cache
  await cacheService.del(CacheKeys.job(req.params.id), req);
  await cacheService.delPattern('job:list:*');

  // Step 4: Return success
  return reply.send({ 
    message: 'Job deleted successfully' 
  });
}
```

**Status Codes:**
- `200 OK` - Resource deleted
- `404 Not Found` - Resource doesn't exist

---

## 📝 Best Practices

### ✅ DO:
- Always validate input with Zod schemas
- Use soft delete (set `deleted_at`) instead of hard delete
- Return consistent response format
- Set `updated_at` on every update
- Use appropriate HTTP status codes
- Handle errors gracefully
- **[CRITICAL]** Luôn convert BigInt sang string/number trước khi trả về API response (để tránh lỗi JSON serialization 500).

### ❌ DON'T:
- Don't skip validation
- Don't hard delete data
- Don't return inconsistent formats
- Don't forget to update timestamps
- Don't use wrong status codes

---

## 🔗 Related Workflows

- [[Feature-Build-Flow.md]] - Feature development
- [[Transaction-Management.md]] - Multi-table operations
- [[Error-Handling.md]] - Error handling patterns

---

*Category: Core | Auto-apply: When applicable | Required: For CRUD features*
