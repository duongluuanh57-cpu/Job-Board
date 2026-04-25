# Skill: Fastify with TypeScript

## 🟦 Type Safety Patterns

### 1. Type Box vs Json Schema
- Sử dụng **TypeBox** để định nghĩa schema vừa dùng cho validation vừa dùng cho TypeScript type inference.
- Tránh viết schema bằng JSON thuần túy nếu có thể dùng TypeBox để tận dụng tính năng tự động tạo types.

### 2. Fastify Type Providers
- Cấu hình `.withTypeProvider<TypeBoxTypeProvider>()` để có được trải nghiệm IntelliSense đầy đủ cho `request.body`, `request.query`, v.v.

### 3. Decorators Typing
- Sử dụng Module Augmentation để định nghĩa types cho các decorators mới thêm vào `FastifyInstance`.
```typescript
declare module 'fastify' {
  interface FastifyInstance {
    db: DatabaseConnection;
  }
}
```

### 4. Hook Typing
- Đảm bảo các lifecycle hooks nhận đúng types cho request và reply.

## ✅ Verification
- Không sử dụng `any` trong handlers.
- Đảm bảo `npm run type-check` không trả về lỗi nào.