# Skill: API Design & Architecture

> **Source:** Backend Skills Architecture Map & API Security Testing Plan

## 🏛️ Design Principles

### 1. RESTful Standards
- Sử dụng đúng HTTP Methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`).
- Resource naming: Số nhiều, phân tách bằng gạch ngang (ví dụ: `/api/v1/job-postings`).
- Versioning: Luôn có prefix version (ví dụ: `/api/v1/...`).

### 2. Data Modeling
- Tuân thủ chuẩn **3NF** cho database schema.
- Sử dụng UUID hoặc BIGINT UNSIGNED cho IDs.
- Luôn có các trường audit: `created_at`, `updated_at`, `deleted_at`.

### 3. Security by Design (OWASP)
- **Input Validation**: Luôn dùng Zod/Joi để validate toàn bộ request body, params và query.
- **Output Sanitization**: Không trả về dữ liệu thừa hoặc nhạy cảm. Sử dụng Response Envelope.
- **Rate Limiting**: Thiết lập giới hạn request theo vai trò người dùng.

## ✅ Architectural Review
Mọi thiết kế mới phải được kiểm tra khả năng mở rộng (Scalability) và tính nhất quán với các service hiện có.