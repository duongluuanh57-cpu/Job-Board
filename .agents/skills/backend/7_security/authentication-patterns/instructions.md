# Skill: Authentication Patterns

> **Source:** Authentication Patterns Plan

## 🔐 Core Principles

### 1. Token Strategy
- **Access Token**: JWT ngắn hạn (15m), chứa `user_id` và `role`.
- **Refresh Token**: Lưu trữ trong Database, hash bằng **SHA-256** (không dùng Bcrypt cho token để tiết kiệm CPU).
- **Rotation**: Refresh Token phải được xoay vòng (Rotate) sau mỗi lần sử dụng.

### 2. Password Security
- Hash bằng **Argon2id** (nếu có thể) hoặc Bcrypt (cost 12+).
- Luôn sử dụng Salt duy nhất cho mỗi user.

### 3. Session Management
- Sử dụng `request_id` để track toàn bộ lifecycle của session.
- Triển khai **Graceful Logout**: Thu hồi toàn bộ Refresh Tokens của user khi logout hoặc đổi mật khẩu.

## 🚫 Anti-Patterns
- Đưa thông tin nhạy cảm (PII) vào JWT Payload.
- Sử dụng thuật toán hash yếu (MD5, SHA1).
- Lưu trữ password dưới dạng plain-text hoặc reversible encryption.