# Skill: QE Risk-Based Testing & Vitest

> **Source:** Risk-Based Testing Plan

## 🧪 Testing Strategy

### 1. Risk-Based Approach
- Tập trung test vào các module có rủi ro cao (Auth, Payment, Search).
- Ưu tiên các luồng "Happy Path" trước, sau đó đến "Edge Cases" và "Negative Tests".

### 2. Vitest Implementation
- **Unit Tests**: Test logic cô lập (Service/Utils). Sử dụng Mocking cho dependencies.
- **Integration Tests**: Test API thực tế với Database (sử dụng `tests/setup.ts` để khởi tạo database test sạch).
- **Snapshot Testing**: Sử dụng cho cấu hình hoặc dữ liệu trả về của API để phát hiện thay đổi ngoài ý muốn.

### 3. Coverage Requirements
- **Total Coverage**: Phải đạt trên **80%**.
- **Critical Logic**: Phải đạt trên **95%** (Auth, Permissions).

## ✅ Execution
```bash
npm run test           # Chạy toàn bộ test
npm run test:unit      # Chỉ unit test
npm run test:coverage  # Kiểm tra độ bao phủ
```