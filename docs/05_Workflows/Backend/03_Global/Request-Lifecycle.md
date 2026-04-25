# 🛠️ Request Lifecycle

> **Category:** Global Workflow (Auto-apply)  
> **Purpose:** Request execution flow cho mọi API endpoint  
> **Auto-apply:** Yes - Tự động áp dụng cho mọi request

---

## 📋 Request Flow

Tất cả các API Endpoints phải tuân thủ nghiêm ngặt các bước thực thi sau:

```yaml
request_flow:
  - step: authenticate
    on_fail:
      status: 401
      response: { error: "Unauthorized" }
  
  - step: validate_input
    on_fail:
      status: 400
      response: { error: "Validation failed", details: [...] }
  
  - step: authorize
    on_fail:
      status: 403
      response: { error: "Forbidden" }
  
  - step: business_logic
    on_fail:
      status: 422 or 500
  
  - step: database_operation
    on_fail:
      status: 500
      action: rollback_transaction
  
  - step: build_response
    format: { data: result } or { error: message }
```

---

## 🔄 Execution Steps

### Step 1: Authentication
```typescript
// Check if user is authenticated
if (requiresAuth && !req.user) {
  return reply.status(401).send({ error: 'Unauthorized' });
}
```

### Step 2: Input Validation
```typescript
// Validate request body/params/query
const parsed = schema.safeParse(req.body);
if (!parsed.success) {
  return reply.status(400).send({ 
    error: 'Validation failed', 
    details: parsed.error.errors 
  });
}
```

### Step 3: Authorization
```typescript
// Check if user has permission
if (!hasPermission(req.user, resource, action)) {
  return reply.status(403).send({ error: 'Forbidden' });
}
```

### Step 4: Business Logic
```typescript
// Execute business logic
const result = await service.execute(parsed.data);
```

### Step 5: Database Operation
```typescript
// Perform database operations
const data = await repository.save(result);
```

### Step 6: Build Response
```typescript
// Return success response
return reply.send({ data });
```

---

## 💡 Complete Example

```typescript
import { RouteHandler } from '../types/api';

const createJobHandler: RouteHandler = async (req, reply) => {
  // Step 1: Authentication
  if (!req.user) {
    return reply.status(401).send({ error: 'Unauthorized' });
  }

  // Step 2: Input Validation
  const parsed = createJobSchema.safeParse(req.body);
  if (!parsed.success) {
    return reply.status(400).send({ 
      error: 'Validation failed', 
      details: parsed.error.errors 
    });
  }

  // Step 3: Authorization
  if (req.user.role !== 'employer') {
    return reply.status(403).send({ error: 'Forbidden' });
  }

  try {
    // Step 4: Business Logic
    const jobData = {
      ...parsed.data,
      company_id: req.user.company_id,
      status: 'draft',
    };

    // Step 5: Database Operation
    const job = await jobService.create(jobData);

    // Step 6: Build Response
    return reply.status(201).send({ data: job });
    
  } catch (error) {
    req.log.error(error, 'Failed to create job');
    return reply.status(500).send({ error: 'Internal server error' });
  }
};
```

---

## 📝 Best Practices

### ✅ DO:
- Follow the request flow strictly
- Validate all inputs
- Check authentication and authorization
- Handle errors at each step
- Log important events
- Return consistent responses

### ❌ DON'T:
- Don't skip validation
- Don't skip authentication checks
- Don't ignore authorization
- Don't proceed after errors
- Don't return inconsistent formats

---

## 🔗 Related Workflows

- [[Error-Handling.md]] - Error handling strategy
- [[Observability-Monitoring.md]] - Logging and monitoring

---

*Category: Global | Auto-apply: Yes | Required: Always*
