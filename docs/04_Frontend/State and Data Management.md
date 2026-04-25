# 🔄 State and Data Management

#frontend #state #data #react-query #zustand #api

> **Status**: Production Ready | **Last Updated**: 21/04/2026

## 1. Global UI State (React Context)

Hiện tại, các trạng thái giao diện toàn cục đơn giản (như Sidebar toggle) được quản lý thông qua **React Context API** để giữ cho ứng dụng nhẹ nhàng và không phụ thuộc vào thư viện bên ngoài khi không cần thiết.

### Context Pattern (`src/contexts/SidebarContext.tsx`)
```typescript
export const SidebarProvider = ({ children }) => {
  const [isOpen, setIsOpen] = useState(true);
  const toggle = () => setIsOpen(!isOpen);
  // ... providers logic
};
```

### Zustand (Optional - Not Currently Used)

**Status:** Zustand chưa được cài đặt trong dự án hiện tại. Nếu ứng dụng phát triển phức tạp hơn và cần global state management mạnh mẽ hơn, có thể cài đặt Zustand:

```bash
npm install zustand
```

**Khi nào nên dùng Zustand:**
- Khi có nhiều components cần share state phức tạp
- Khi cần performance tốt hơn Context API (tránh re-render không cần thiết)
- Khi cần middleware (persist, devtools, immer)

**Example Zustand Store (nếu cần):**
```typescript
// src/store/useAuthStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      setAuth: (user, token) => set({ user, token }),
      clearAuth: () => set({ user: null, token: null }),
    }),
    { name: 'auth-storage' }
  )
);
```

---

## 2. Server State (React Query)

Sản phẩm dùng `@tanstack/react-query` để quản lý caching, synchronization và fetching logic.

### API Client (`src/lib/api.ts`)
- Wrapper quanh `fetch` tích hợp `API_URL` và `Authorization` header.
- Tự động handle refresh token khi gặp lỗi 401.

### Mutation Patterns
- Sử dụng `useMutation` cho các hành động CREATE/UPDATE/DELETE.
- Invalidation: `queryClient.invalidateQueries({ queryKey: [...] })` sau khi thành công.

---

## 3. Form Management (React Hook Form)

- **Library**: `react-hook-form`.
- **Validation**: `zod` với `zodResolver`.
- **Pattern**: Controlled components khi cần thiết, Uncontrolled mặc định để đạt hiệu suất cao nhất.

---

## 4. Environment Validation

Dùng Zod để validate `.env` ở cả Client và Server:
```typescript
const envSchema = z.object({
  NEXT_PUBLIC_API_URL: z.string().url(),
  NEXT_PUBLIC_SENTRY_DSN: z.string().optional(),
});
```

---
> Xem thêm: [[Frontend Architecture]] | [[Frontend Security]]
