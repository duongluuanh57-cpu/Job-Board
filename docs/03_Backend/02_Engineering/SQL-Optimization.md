# SQL Optimization & Query Performance

#backend #database #sql #performance #mysql #optimization

> **Status:** ✅ All optimization phases implemented (2026-04-24)

---

## 🚀 Optimization Strategy

Hệ thống áp dụng chiến lược tối ưu hóa 4 giai đoạn để đảm bảo database luôn hoạt động ổn định dưới tải cao.

### 1. Phân tích Truy vấn (Query Analysis)
Chúng ta sử dụng công cụ phân tích tự động để phát hiện các truy vấn không hiệu quả.
- **EXPLAIN Analysis**: Sử dụng `EXPLAIN` và `EXPLAIN ANALYZE` để kiểm tra kế hoạch thực thi.
- **Scoring System**: Mỗi truy vấn được chấm điểm (Good/Warning/Critical) dựa trên số lượng rows scan, index usage, và các yếu tố như `Filesort` hay `Using temporary`.
- **Slow Query Monitoring**: Tự động log và cảnh báo các truy vấn vượt ngưỡng 1s.

### 2. Chiến lược Đánh Index (Indexing Strategy)
- **Composite Indexes**: Tuân thủ quy tắc **Equality → Range → Sort**.
- **Covering Indexes**: Đưa các cột hay SELECT vào index để tránh Bookmark Lookup.
- **Functional Indexes**: Sử dụng cho các truy vấn case-insensitive (e.g., `LOWER(email)`).
- **Prefix Indexes**: Giảm kích thước index cho các cột text dài.
- **Full-Text Search**: Thay thế `LIKE '%...%'` bằng `MATCH() AGAINST()` cho hiệu suất tìm kiếm văn bản cao.

### 3. Các Pattern Tối ưu hóa Code (Implementation Patterns)
- **N+1 Elimination**: Sử dụng `BatchLoader` (Dataloader pattern) để gộp các truy vấn đơn lẻ.
- **Cursor Pagination**: Sử dụng `paginateByCursor` thay vì `OFFSET` để tránh performance degrade trên tập dữ liệu lớn.
- **Conditional Aggregation**: Sử dụng `SUM(CASE WHEN...)` để tính toán nhiều thống kê trong một truy vấn duy nhất, giảm số lần round-trip tới DB.

### 4. Kiểm thử & Giám sát (Testing & Monitoring)
- **Performance Baselines**: Đảm bảo P95 < 50ms cho các truy vấn chính.
- **Automated Audit**: Script `audit-indexes.ts` tự động phát hiện index thừa hoặc trùng lặp.
- **Automated Optimizer**: Script `optimize-queries.ts` đưa ra gợi ý cấu hình MySQL và index dựa trên dữ liệu thực tế từ Performance Schema.

---

## 📊 Target Metrics

| Query Type | P50 | P95 | P99 |
|------------|-----|-----|-----|
| Simple SELECT | < 10ms | < 50ms | < 100ms |
| JOIN (2-3 tables) | < 20ms | < 100ms | < 200ms |
| Aggregation | < 50ms | < 200ms | < 500ms |
| Pagination | < 10ms | < 50ms | < 100ms |

---

## 🛠️ Optimization Tools

| Công cụ | Mô tả | Lệnh thực thi |
|---------|-------|---------------|
| **Explain Runner** | Phân tích kế hoạch thực thi SQL | `npm run explain "SQL"` |
| **Index Auditor** | Tìm index thừa/trùng lặp | `npm run audit:indexes` |
| **Query Optimizer** | Gợi ý tối ưu hóa tự động | `npm run optimize:queries` |
| **Performance Test** | Chạy benchmark hiệu suất | `npm run test:performance` |

---

## 🔗 Related Documentation

- [[Database.md]] - Schema & Architecture
- [[Database-Maintenance.md]] - Maintenance tasks
- [[Monitoring.md]] - Performance metrics
- [[05_Workflows/Backend/02_Optional/SQL-Optimization-Workflow.md]] - Step-by-step implementation guide

---

*Last updated: 24/04/2026 | SQL Optimization Plan Phases 1-4 Complete ✅*
