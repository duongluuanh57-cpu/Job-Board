# 🔌 External Integrations

#integrations #api #third-party #services

> [!ABSTRACT] Tổng quan
> Danh sách các dịch vụ bên thứ ba mà hệ thống đang hoặc sẽ tích hợp để mở rộng tính năng.

---

## 📧 Email Service (Planned)
- **Dịch vụ**: AWS SES hoặc SendGrid.
- **Mục đích**: Gửi email xác thực, thông báo job mới, xác nhận ứng tuyển.
- **Biến môi trường**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`.

## 🖼️ Media Storage (Planned)
- **Dịch vụ**: Cloudinary hoặc AWS S3.
- **Mục đích**: Lưu trữ avatar người dùng, logo công ty, CV ứng viên.
- **Biến môi trường**: `CLOUDINARY_URL` hoặc `AWS_S3_BUCKET`.

## 💳 Payment Gateway (Planned)
- **Dịch vụ**: Stripe.
- **Mục đích**: Employer thanh toán để đăng tin tuyển dụng hoặc mua gói Urgent Job.
- **Biến môi trường**: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.

## 🛡️ Security / Captcha
- **Dịch vụ**: Cloudflare Turnstile.
- **Mục đích**: Chống bot đăng ký tài khoản và spam form.
- **Trạng thái**: ✅ Đã tích hợp phía Frontend.

## 📊 Analytics
- **Dịch vụ**: Google Analytics 4 / Mixpanel.
- **Mục đích**: Theo dõi hành vi người dùng trên trang web.
- **Trạng thái**: ✅ Đã cấu hình tracking mã cơ bản.

## 💾 Cache & Resilience
- **Dịch vụ**: Redis.
- **Mục đích**: Tối ưu hiệu năng và đảm bảo hệ thống không bị sập khi Database quá tải hoặc Redis gặp sự cố (Smart Fallback).
- **Trạng thái**: ✅ Đã triển khai Phase 4 (Metrics & Monitoring).

## 📈 Monitoring & Observability
- **Dịch vụ**: Prometheus & Grafana.
- **Mục đích**: Thu thập metrics hệ thống, giám sát hiệu năng và thiết lập cảnh báo (Alerts).
- **Trạng thái**: ✅ Đã triển khai endpoint `/metrics` và dashboard cơ bản.

---

## 🛠️ Cách thêm tích hợp mới
1. Cập nhật file `.env.example`.
2. Tạo một Plugin hoặc Service riêng biệt trong `src/plugins` hoặc `src/services`.
3. Viết Unit Test giả lập (Mock) dịch vụ đó trong thư mục `tests/`.
4. Đăng ký service trong `ServiceRegistry` nếu cần.
5. Cập nhật tài liệu này.

---

*Last updated: 2026-04-23*
