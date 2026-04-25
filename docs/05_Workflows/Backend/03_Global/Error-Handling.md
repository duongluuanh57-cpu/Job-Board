# 🚨 Error Handling Strategy

> **Category:** Global Workflow (Auto-apply)  
> **Purpose:** Error handling strategy cho mọi API endpoint  
> **Auto-apply:** Yes - Tự động áp dụng cho mọi request

---

## 📋 Error Response Format

Mọi lỗi phải được xử lý theo chuẩn HTTP Status Code và trả về format nhất quán:

```yaml
error_handling:
  - validation_errors:
      status: 400
      response: { error: "Validation failed", details: [...] }
  
  - authentication_errors:
      status: 401
      response: { error: "Unauthorized" }
  
  - authorization_errors:
      status: 403
      response: { error: "Forbidden" }
  
  - not_found_errors:
      status: 404
      response: { error: "Resource not found" }
  
  - business_logic_errors:
      status: 422
      response: { error: "Business rule violation", message: "..." }
  
  - server_errors:
      status: 500
      response: { error: "Internal server error" }
      action: log_full_stack_trace
```

---

## 🎯 HTTP Status Codes

### 2xx Success
- `200 OK` - Request succeeded
- `201 Created` - Resource created
- `204 No Content` - Success with no response body

### 4xx Client Errors
- `400 Bad Request` - Validation failed
- `401 Unauthorized` - Not authenticated
- `403 Forbidden` - Not authorized
- `404 Not Found` - Resource doesn't exist
- `422 Unprocessable Entity` - Business rule violation
- `429 Too Many Requests` - Rate limit exceeded

### 5xx Server Errors
- `500 Internal Server Error` - Unexpected server error
- `503 Service Unavailable` - Service temporarily down

---

## 💡 Error Handling Pattern

```typescript
import { RouteHandler, APIResponse } from '../types/api';

const handler: RouteHandler = async (req, reply) => {
  try {
    // Step 1: Validation
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ 
        error: 'Validation failed', 
        details: parsed.error.errors 
      });
    }

    // Step 2: Business Logic
    const result = await service.execute(parsed.data);
    
    // Step 3: Success Response
    return reply.send({ data: result });
    
  } catch (error) {
    // Step 4: Error Handling
    if (error instanceof NotFoundError) {
      return reply.status(404).send({ error: error.message });
    }
    
    if (error instanceof BusinessRuleError) {
      return reply.status(422).send({ error: error.message });
    }
    
    // Log unexpected errors
    req.log.error(error, 'Unexpected error in handler');
    return reply.status(500).send({ error: 'Internal server error' });
  }
};
```

---

## 🔍 Custom Error Classes

```typescript
// Not Found Error
export class NotFoundError extends Error {
  constructor(resource: string, id: string | number) {
    super(`${resource} with id ${id} not found`);
    this.name = 'NotFoundError';
  }
}

// Business Rule Error
export class BusinessRuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BusinessRuleError';
  }
}

// Validation Error
export class ValidationError extends Error {
  constructor(public details: any[]) {
    super('Validation failed');
    this.name = 'ValidationError';
  }
}
```

---

## 📝 Logging Requirements

```yaml
logging_requirements:
  - log_all_errors: true
  - include_context: 
      - user_id
      - request_id
      - timestamp
      - path
      - method
  - sensitive_data: mask (passwords, tokens, PII)
  - stack_trace: include for 5xx errors
```

---

## ✅ Best Practices

### ✅ DO:
- Use appropriate HTTP status codes
- Return consistent error format
- Log all errors with context
- Mask sensitive data in logs
- Provide meaningful error messages
- Handle all error types

### ❌ DON'T:
- Don't expose internal errors to clients
- Don't return stack traces in production
- Don't log sensitive data (passwords, tokens)
- Don't use generic error messages
- Don't ignore errors silently

---

## 🔗 Related Workflows

- [[Request-Lifecycle.md]] - Request execution flow
- [[Observability-Monitoring.md]] - Logging and monitoring

---

*Category: Global | Auto-apply: Yes | Required: Always*
