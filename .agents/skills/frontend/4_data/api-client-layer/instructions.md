# Skill: API Client Layer

## 📡 Communication Patterns

### 1. Unified Client Wrapper
- Sử dụng một instance duy nhất (Axios hoặc Fetch wrapper) tại `src/lib/api.ts`.
- Tự động gắn `Authorization` header từ `localStorage` hoặc Cookie.

### 2. Error Handling & Interceptors
- Tự động bắt lỗi 401 để kích hoạt luồng Refresh Token.
- Trả về lỗi có cấu trúc nhất quán để UI hiển thị thông báo.

### 3. Type Safety
- Kết hợp với Zod để validate dữ liệu nhận được từ API trước khi đưa vào ứng dụng.
- Định nghĩa TypeScript interfaces cho mọi endpoint.

### 4. Environment Validation
- Validate `NEXT_PUBLIC_API_URL` bằng Zod ngay khi khởi động app.
