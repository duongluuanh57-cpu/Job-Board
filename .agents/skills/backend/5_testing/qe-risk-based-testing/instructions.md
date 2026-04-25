# Skill: QE Risk-Based Testing

> **Source:** Risk-Based Testing Plan

## 🧪 Risk-Based Strategy

### 1. Risk Factors Assessment
Đánh giá mọi component dựa trên 4 yếu tố (Weight 1-5):
- **Complexity**: Độ phức tạp của code.
- **Business Criticality**: Tầm quan trọng đối với nghiệp vụ.
- **User Impact**: Số lượng người dùng bị ảnh hưởng.
- **Security Sensitivity**: Mức độ nhạy cảm về bảo mật.

### 2. Test Prioritization Levels
| Level | Score | Effort % | Coverage Target | Test Types |
| :--- | :--- | :--- | :--- | :--- |
| **Critical** | 75-100 | 60% | 95% | Unit, Integration, E2E, Security, Perf |
| **High** | 50-74 | 25% | 85% | Unit, Integration, E2E, Property |
| **Medium** | 25-49 | 10% | 70% | Unit, Integration |
| **Low** | 0-24 | 5% | 50% | Smoke tests |

### 3. Dynamic Selection
- Khi có thay đổi trong PR, ưu tiên chạy test cho các component có **Risk Score** cao nhất.
- Sử dụng `TestSelector` để tự động chọn bộ test dựa trên danh sách file thay đổi.

## ✅ Verification
- Mọi thành phần **Critical** phải đạt độ bao phủ trên 95%.
- Báo cáo **Coverage Gap** phải được review trong mỗi chu kỳ phát triển.