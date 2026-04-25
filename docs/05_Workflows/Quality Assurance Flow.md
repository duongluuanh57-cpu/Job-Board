# 🧪 Quality Assurance (QA) Flow

#workflow #qa #testing #standards

> **Standard**: "Code is only done when it's verified."

---

## 🔄 The QA Lifecycle

### 1. Development (Pre-commit)
Trước khi tạo Pull Request, lập trình viên PHẢI chạy:
- `npm run lint`: Không được còn lỗi format/logic cơ bản.
- `npm run type-check`: Không được còn lỗi TypeScript.
- `npm run test:unit`: Đảm bảo các logic nhỏ hoạt động đúng.

### 2. Pull Request (PR Review)
- **Automated Check**: GitHub Actions chạy lại toàn bộ test suite.
- **Code Review**: Tối nhất 1 Senior dev review về Kiến trúc & Security.
- **Performance Audit**: Chạy Lighthouse report cho các trang bị ảnh hưởng.

### 3. Staging (Integration Testing)
- Triển khai code lên môi trường Staging.
- Chạy **Playwright E2E Tests** trên các luồng nghiệp vụ chính (Login, Post Job, Apply).
- Kiểm tra độ tương thích trên mobile/tablet thực tế.

### 4. Release (Production)
- **Smoke Test**: Kiểm tra nhanh các tính năng quan trọng ngay sau khi deploy.
- **Monitoring**: Theo dõi Sentry Dashboard trong 30 phút đầu tiên để phát hiện lỗi mới.

---

## 📊 Quality Targets

| Chỉ số | Target | Công cụ đo |
|:---|:---|:---|
| **Unit Test Coverage** | > 80% | Vitest / Jest |
| **API Latency (P95)** | < 200ms | K6 / Prometheus |
| **Lighthouse Perf** | > 90 | Lighthouse CI |
| **Critical Bugs** | 0 | Sentry |

---

## 🚫 Defect Management
- **P0 (Critical)**: Hệ thống sập, mất dữ liệu -> Sửa ngay lập tức (Hotfix).
- **P1 (High)**: Tính năng chính lỗi -> Sửa trong vòng 24h.
- **P2 (Normal)**: UI/UX lỗi nhẹ -> Đưa vào sprint tiếp theo.
