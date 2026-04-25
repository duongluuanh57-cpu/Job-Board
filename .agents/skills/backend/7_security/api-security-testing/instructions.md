# Skill: API Security Testing

> **Source:** API Security Testing Plan

## 🛡️ Testing Workflows

### 1. OWASP API Top 10 Testing
- **BOLA (Broken Object Level Authorization)**: Kiểm tra user A không thể truy cập đơn hàng của user B.
- **Broken Authentication**: Thử nghiệm các token hết hạn, sai chữ ký, hoặc thuật toán `none`.
- **Resource Consumption**: Kiểm tra Rate Limiting có hoạt động khi bị spam request.
- **SSRF**: Kiểm tra các endpoint webhook không cho phép truy cập vào IP nội bộ (`localhost`, `127.0.0.1`).

### 2. Injection Testing
- **SQL Injection**: Thử nghiệm các payloads `' OR 1=1--` trên các form input và search.
- **XSS**: Thử nghiệm chèn thẻ `<script>` vào các trường dữ liệu người dùng.

### 3. Automated Scanning
- **ZAP Scan**: Tích hợp OWASP ZAP vào CI/CD để quét lỗ hổng định kỳ.
- **Dependency Audit**: Chạy `npm audit` hoặc `Snyk` hàng ngày để phát hiện thư viện có lỗ hổng.

## ✅ Verification
- Mọi API endpoint mới phải có bộ test case về bảo mật (Auth/Authz).
- Kết quả quét bảo mật phải đạt mức **Zero Critical Vulnerabilities** trước khi deploy.