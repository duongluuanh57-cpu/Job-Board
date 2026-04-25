# Skill: Data Management & Server State

> **Source:** Frontend Development WorkFlow.md

## 🔄 Data Handling Patterns

### 1. Client-side Caching (React Query)
- Sử dụng **TanStack Query** cho dữ liệu cần polling hoặc cập nhật thường xuyên.
- **StaleTime**: Mặc định 5 phút cho dữ liệu ít thay đổi.
- **Retry Logic**: Tự động thử lại 3 lần với exponential backoff khi gặp lỗi network.

### 2. Form Management
- Kết hợp **React Hook Form** + **Zod** để xử lý validation.
- Hiển thị lỗi inline ngay dưới field và disable submit button khi đang processing.

### 3. Server Actions & Cache Invalidation
- Sử dụng Server Actions cho Mutations.
- **Invalidation**: Sau khi thành công, gọi `queryClient.invalidateQueries()` (client) hoặc `revalidatePath()` (server).

## ✅ Best Practices
- Tránh "Waterfall fetching" (nhiều request nối tiếp nhau làm chậm load trang).
- Sử dụng `SWR` hoặc `React Query` để deduping các request trùng lặp.