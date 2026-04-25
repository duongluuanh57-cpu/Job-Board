# 🔄 Transaction Management

> **Category:** Core Workflow (Bắt buộc)  
> **Purpose:** Database transaction patterns cho multi-table operations

---

## 📋 When to Use Transactions

```yaml
use_transactions_when:
  - multi_table_inserts: Creating related records across tables
  - multi_table_updates: Updating multiple tables atomically
  - complex_operations: Operations that must succeed or fail together
  - data_consistency: Ensuring data integrity

dont_use_transactions_for:
  - single_table_operations: Simple CRUD on one table
  - read_only_operations: SELECT queries
  - independent_operations: Operations that can fail independently
```

---

## 🔒 Transaction Pattern

```typescript
import { db } from '../config/database';

async function createJobWithRelations(data: CreateJobInput) {
  return await db.transaction(async (trx) => {
    // Step 1: Insert main entity
    const [job] = await trx('jobs').insert({
      title: data.title,
      description: data.description,
      company_id: data.company_id,
      created_at: new Date(),
      updated_at: new Date(),
    }).returning('*');

    // Step 2: Insert related entities
    if (data.skills?.length) {
      await trx('job_skills').insert(
        data.skills.map(skill_id => ({ 
          job_id: job.id, 
          skill_id 
        }))
      );
    }

    if (data.categories?.length) {
      await trx('job_categories').insert(
        data.categories.map(category_id => ({ 
          job_id: job.id, 
          category_id 
        }))
      );
    }

    // Step 3: Return result
    return job;
  });
}
```

---

## 💡 Common Patterns

### 1. Create with Relations
```typescript
async function createJobWithSkills(jobData, skillIds) {
  return await db.transaction(async (trx) => {
    const [job] = await trx('jobs').insert(jobData).returning('*');
    
    await trx('job_skills').insert(
      skillIds.map(skill_id => ({ job_id: job.id, skill_id }))
    );
    
    return job;
  });
}
```

### 2. Update with Relations
```typescript
async function updateJobWithSkills(jobId, jobData, skillIds) {
  return await db.transaction(async (trx) => {
    // Update job
    const [job] = await trx('jobs')
      .where({ id: jobId })
      .update({ ...jobData, updated_at: new Date() })
      .returning('*');
    
    // Delete old skills
    await trx('job_skills').where({ job_id: jobId }).del();
    
    // Insert new skills
    if (skillIds.length) {
      await trx('job_skills').insert(
        skillIds.map(skill_id => ({ job_id: jobId, skill_id }))
      );
    }
    
    return job;
  });
}
```

### 3. Delete with Cascade
```typescript
async function deleteJobWithRelations(jobId) {
  return await db.transaction(async (trx) => {
    // Delete related records first
    await trx('job_skills').where({ job_id: jobId }).del();
    await trx('job_categories').where({ job_id: jobId }).del();
    await trx('applications').where({ job_id: jobId }).del();
    
    // Soft delete job
    await trx('jobs')
      .where({ id: jobId })
      .update({ deleted_at: new Date() });
  });
}
```

### 4. Transfer with Balance Check
```typescript
async function transferCredits(fromUserId, toUserId, amount) {
  return await db.transaction(async (trx) => {
    // Check balance
    const [fromUser] = await trx('users')
      .where({ id: fromUserId })
      .forUpdate(); // Lock row
    
    if (fromUser.credits < amount) {
      throw new Error('Insufficient credits');
    }
    
    // Deduct from sender
    await trx('users')
      .where({ id: fromUserId })
      .decrement('credits', amount);
    
    // Add to receiver
    await trx('users')
      .where({ id: toUserId })
      .increment('credits', amount);
    
    // Log transaction
    await trx('credit_transactions').insert({
      from_user_id: fromUserId,
      to_user_id: toUserId,
      amount,
      created_at: new Date(),
    });
  });
}
```

---

## ⚠️ Error Handling

```typescript
async function createJobSafely(data) {
  try {
    return await db.transaction(async (trx) => {
      // Your transaction logic here
      const job = await trx('jobs').insert(data).returning('*');
      return job;
    });
  } catch (error) {
    // Transaction automatically rolled back
    logger.error('Transaction failed', error);
    
    if (error.code === '23505') {
      throw new Error('Duplicate entry');
    }
    
    throw new Error('Failed to create job');
  }
}
```

---

## 📝 Best Practices

### ✅ DO:
- Use transactions for multi-table operations
- Keep transactions short and focused
- Handle errors properly (auto-rollback)
- Use `forUpdate()` for row locking when needed
- Log transaction failures
- Return meaningful error messages

### ❌ DON'T:
- Don't use transactions for single-table operations
- Don't make external API calls inside transactions
- Don't clear/invalidate cache INSIDE transactions (Wait for commit success)
- Don't keep transactions open too long
- Don't nest transactions (use savepoints if needed)
- Don't ignore transaction errors

---

## 🔍 Testing Transactions

```typescript
describe('Job Creation with Relations', () => {
  it('should create job with skills atomically', async () => {
    const jobData = { title: 'Test Job', company_id: 1 };
    const skillIds = [1, 2, 3];
    
    const job = await createJobWithSkills(jobData, skillIds);
    
    expect(job).toHaveProperty('id');
    
    const skills = await db('job_skills')
      .where({ job_id: job.id });
    
    expect(skills).toHaveLength(3);
  });
  
  it('should rollback on error', async () => {
    const jobData = { title: 'Test Job', company_id: 999 }; // Invalid
    const skillIds = [1, 2, 3];
    
    await expect(
      createJobWithSkills(jobData, skillIds)
    ).rejects.toThrow();
    
    // Verify nothing was created
    const jobs = await db('jobs').where({ title: 'Test Job' });
    expect(jobs).toHaveLength(0);
  });
});
```

---

## 🔗 Related Workflows

- [[CRUD-Operations.md]] - Standard CRUD patterns
- [[Feature-Build-Flow.md]] - Feature development
- [[Error-Handling.md]] - Error handling

---

*Category: Core | Auto-apply: For multi-table operations | Required: When needed*
