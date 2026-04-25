# Skill: MySQL & SQL Optimization

> **Source:** MySQL Advanced Plan & SQL Optimization Plan

## 🛠️ Core Patterns

### 1. Advanced Indexing
- **Composite Indexes**: Luôn ưu tiên index đa cột cho các câu query có nhiều điều kiện `WHERE` (ví dụ: `status` + `published_at`).
- **Functional Indexes**: Sử dụng cho các trường cần biến đổi dữ liệu (ví dụ: `INDEX (LOWER(email))`).
- **Prefix Indexes**: Sử dụng cho các cột `VARCHAR` dài (ví dụ: `query(50)`) để giảm dung lượng index.

### 2. Table Partitioning
- Mọi bảng Analytics (>1M rows) phải được phân vùng bằng **Range Partitioning** theo thời gian (`YEAR(created_at)` hoặc `TO_DAYS()`).
- Sử dụng cơ chế tự động bảo trì phân vùng (`partition-maintenance.job.ts`).

### 3. Read-Write Splitting
- Sử dụng `getReader()` cho các tác vụ `SELECT` để tận dụng Slaves.
- Sử dụng `getWriter()` cho `INSERT`, `UPDATE`, `DELETE`.
- **Lưu ý**: Luôn kiểm tra lỗi fallback nếu Slave không sẵn sàng.

### 4. JSON & Full-Text Search
- Sử dụng `MATCH() AGAINST()` cho tìm kiếm văn bản thay vì `LIKE %...%`.
- Sử dụng `Generated Columns` để index dữ liệu bên trong trường JSON.

## 🚫 Anti-Patterns
- Không sử dụng `SELECT *` trong các bảng lớn.
- Tránh `OR` trong câu query; hãy sử dụng `UNION` hoặc `IN` nếu có thể.
- Không để dữ liệu Analytics chung với bảng nghiệp vụ chính.

---
*Follow these patterns to ensure 100M+ rows scalability.*