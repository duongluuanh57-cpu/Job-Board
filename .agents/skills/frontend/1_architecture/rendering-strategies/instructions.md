# Skill: Rendering Strategies

## 🚀 Patterns

### 1. Server Components (RSC) - Default
- Sử dụng cho: Fetching data, SEO, Static content.
- Ưu điểm: Giảm Bundle JS, bảo mật API keys, truy cập database trực tiếp.

### 2. Client Components ('use client')
- Sử dụng cho: Interactivity (onClick, onChange), Hooks (useState, useEffect), Browser APIs.
- Lưu ý: Luôn đẩy 'use client' xuống lá (leaf) thấp nhất có thể.

### 3. Streaming & Suspense
- Sử dụng `Suspense` để bao bọc các component chậm.
- Cho phép render phần UI chính ngay lập tức trong khi chờ data.

### 4. Static vs Dynamic Rendering
- **Static**: Mặc định cho các route không dùng dữ liệu động.
- **Dynamic**: Tự động kích hoạt khi dùng `cookies()`, `headers()`, hoặc searchParams.
