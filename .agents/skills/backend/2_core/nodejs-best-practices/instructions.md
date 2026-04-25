# Skill: Node.js Best Practices

> **Source:** Node.js Best Practices Plan

## 🟢 Implementation Rules

### 1. Asynchronous Handling
- Luôn sử dụng `async/await`. Tránh callback hell.
- Không bao giờ để chặn Event Loop (ví dụ: các vòng lặp CPU intensive lớn).
- Sử dụng `Promise.all` cho các tác vụ độc lập để chạy song song.

### 2. Project Structure
- Phân tách rõ ràng: **Routes -> Handlers -> Services -> Repositories**.
- Sử dụng **ES Modules (.js / .ts)** và quy trình build hiện đại.

### 3. Resource Management
- **Graceful Shutdown**: Lắng nghe `SIGTERM`/`SIGINT` để đóng database pools và server sạch sẽ.
- **Environment Variables**: Luôn dùng `env` schema validation (Zod) để tránh lỗi cấu hình lúc runtime.

### 4. Error Handling
- Không dùng `try-catch` rỗng. Luôn log lỗi với context.
- Tạo các Custom Error classes để phân loại lỗi (ValidationError, AuthError, NotFoundError).

## ✅ Verification
- Chạy `npm run type-check` và `npm run lint` trước khi commit.
- Đảm bảo 0 memory leaks (kiểm tra heap usage định kỳ).