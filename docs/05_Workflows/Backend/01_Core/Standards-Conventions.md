# 📜 Backend Standards & Conventions

> **Category:** Core Workflow (Bắt buộc)  
> **Purpose:** Quy chuẩn về đặt tên, cấu trúc thư mục, và các "gotchas" kỹ thuật.
> **Status:** ✅ Complete & Production Ready

---

## 📂 Project Structure

Mọi Agent phải tuân thủ cấu trúc thư mục sau để đảm bảo tính nhất quán:

```yaml
structure:
  src/:
    - routes/: "Fastify routes & handlers. Tách file theo entity (e.g., jobs.ts, users.ts)"
    - services/: "Business logic layer. Nơi xử lý các quy tắc phức tạp."
    - repositories/: "Data access layer. Tương tác trực tiếp với Database."
    - schemas/: "Zod validation schemas. Tách file theo entity."
    - types/: "TypeScript interfaces & types."
    - config/: "Configuration files (DB, Redis, Logger)."
    - middleware/: "Fastify plugins & hooks."
    - utils/: "Helper functions & utilities."
    - jobs/: "Cron jobs & background tasks."
  migrations/: "SQL migration files (nnn_description.sql)"
  tests/:
    - unit/: "Isolated tests for logic/services."
    - integration/: "API & Database interaction tests."
    - performance/: "Load & stress tests."
```

---

## 🏷️ Naming Conventions

### 1. Files & Directories
- **Files**: `kebab-case.ts` (e.g., `job-repository.ts`, `create-job.schema.ts`)
- **Directories**: `kebab-case` (e.g., `user-activity`)

### 2. Code (TypeScript)
- **Classes**: `PascalCase` (e.g., `JobRepository`)
- **Interfaces/Types**: `PascalCase` (e.g., `JobMetadata`)
- **Functions/Variables**: `camelCase` (e.g., `getJobById`)
- **Constants**: `UPPER_SNAKE_CASE` (e.g., `MAX_RETRY_ATTEMPTS`)

### 3. Database
- **Tables**: `snake_case` (plural) (e.g., `jobs`, `user_activities`)
- **Columns**: `snake_case` (e.g., `created_at`, `company_id`)
- **Indexes**: `idx_table_columns` (e.g., `idx_jobs_status_created`)

---

## ⚠️ Technical Gotchas (MUST READ)

> [!IMPORTANT]
> **BigInt Serialization Rule**: MySQL `BIGINT` (thường dùng cho ID, Count lớn) trả về kiểu `bigint` trong JS. `JSON.stringify` sẽ gây lỗi 500 nếu gặp `bigint`.
> - **Hành động bắt buộc**: Luôn convert sang `string` hoặc `number` tại tầng Repository hoặc Service trước khi dữ liệu chạm tới Response.
> - **Code Pattern**: `id: String(row.id)` hoặc `total: Number(row.total_count)`.

### 2. Dependency Initialization
Chúng ta sử dụng **Singleton Pattern** cho Repositories và Services.
- **Do**: `export const jobRepository = new JobRepository();`
- **Don't**: Tạo instance mới trong mỗi request.

### 3. Database Migrations
- **Create**: `npm run migrate:create <description>`
- **Up**: `npm run migrate:up`
- **Down**: `npm run migrate:down`
- **Lưu ý**: Luôn cung cấp cả `up` và `down` logic.

### 4. Zod Schema Placement
- Lưu trữ tại: `src/schemas/[entity].schema.ts`
- Export riêng `createSchema`, `updateSchema`, `querySchema`.

---

## 🛡️ Error Standard Table

| Error Type | HTTP Status | Use Case |
|------------|-------------|----------|
| Validation | 400 | Zod parsing failed |
| Unauth | 401 | Missing/Invalid Token |
| Forbidden | 403 | Authenticated but no permission |
| Not Found | 404 | Record not in DB |
| Conflict | 409 | Duplicate entry (Email, etc.) |
| Business | 422 | Logic valid but rule violated (e.g., Insufficient balance) |
| Server | 500 | Crash, DB down, logic bug |

---

## ✅ Best Practices Checklist for Agents

- [ ] File nằm đúng thư mục quy định.
- [ ] Tên file/biến tuân thủ convention.
- [ ] Sử dụng Singleton cho Service/Repository.
- [ ] Đã handle BigInt serialization (nếu có).
- [ ] Migration có đủ file SQL up/down.
- [ ] Schema Zod được đặt trong `src/schemas`.
- [ ] Error codes sử dụng đúng chuẩn.

---

*Last Updated: 24/04/2026 | Agent-Native Standards v1.0 ✅*
