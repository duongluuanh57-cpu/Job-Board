# 📝 Backend Coding Templates

> **Category:** Reference
> **Purpose:** Standard templates for common Backend tasks (Fastify + TypeScript)
> **Status:** Complete

---

## 1. Typed Route Handler Template

Sử dụng template này cho mọi API endpoints để đảm bảo type safety.

```typescript
import { RouteHandler, APIResponse } from '../types/api';

const handler: RouteHandler<Params, Query, Body, APIResponse<Data>> = async (req, reply) => {
  // Step 1: Validation (Zod)
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return reply.status(400).send({ 
      error: 'Validation failed', 
      details: parsed.error.errors 
    });
  }

  // Step 2: Business Logic (with error handling)
  try {
    const result = await service.execute(parsed.data);
    
    // Step 3: Success Response
    return reply.send({ data: result });
  } catch (error) {
    // Step 4: Error Handling (Centralized)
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

## 2. Database Transaction Template

Sử dụng cho các operations cần tính nguyên tử (atomic) trên nhiều bảng.

```typescript
import { db } from '../config/database';

async function createJobWithRelations(data: CreateJobInput) {
  return await db.transaction(async (trx) => {
    // Insert main entity
    const [job] = await trx('jobs').insert({
      title: data.title,
      description: data.description,
      company_id: data.company_id,
      created_at: new Date(),
      updated_at: new Date(),
    }).returning('*');

    // Insert related entities
    if (data.skills?.length) {
      await trx('job_skills').insert(
        data.skills.map(skill_id => ({ job_id: job.id, skill_id }))
      );
    }

    if (data.categories?.length) {
      await trx('job_categories').insert(
        data.categories.map(category_id => ({ job_id: job.id, category_id }))
      );
    }

    return job;
  });
}
```

---

## 3. Repository Pattern with Metrics

Template cho repository layer tích hợp tracking performance.

```typescript
import { BaseRepository } from './base.repository';
import { Job } from '../types/job';

export class JobRepository extends BaseRepository<Job> {
  constructor() {
    super('jobs');
  }

  async findPublished(cursor?: string, limit = 20) {
    const startTime = Date.now();
    
    try {
      const query = this.db(this.tableName)
        .where('deleted_at', null)
        .where('status', 'published')
        .orderBy('created_at', 'desc')
        .limit(limit);

      if (cursor) {
        query.where('id', '<', cursor);
      }

      const results = await query;
      
      // Track metrics
      this.metrics.queryDuration.observe(
        { operation: 'findPublished', table: this.tableName },
        Date.now() - startTime
      );

      return results;
    } catch (error) {
      this.metrics.errorCount.inc({ operation: 'findPublished' });
      throw error;
    }
  }
}
```

---

## 4. WebSocket Real-Time Notification Template

```typescript
import { notificationService } from '../services/notification.service';
import { wsManager } from '../services/websocket.manager';

// 1. Send notification with real-time delivery
async function notifyUser(userId: number, notification: NotificationInput) {
  // Create notification in database
  const created = await notificationService.create({
    user_id: userId,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    data: notification.data,
  });

  // Real-time delivery happens automatically via WebSocket if user is online
  return created;
}
```

---

*Category: Reference | Status: Complete*
