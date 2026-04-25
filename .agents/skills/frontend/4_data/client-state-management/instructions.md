# Skill: Client State Management

## 🔄 Patterns & Decisions

### 1. Decision Matrix: Context vs Zustand

| Tiêu chí | React Context API | Zustand |
|:---|:---|:---|
| **Độ phức tạp** | Thấp (Built-in) | Trung bình (Library) |
| **Performance** | Thấp (Re-render toàn bộ tree) | Cao (Atomic updates) |
| **Sử dụng cho** | Theme, Auth, Settings đơn giản | Cart, Complex Filters, Multistep Forms |

### 2. Zustand Pattern Example
```typescript
import { create } from 'zustand';

interface CartState {
  items: string[];
  addItem: (item: string) => void;
}

export const useCartStore = create<CartState>((set) => ({
  items: [],
  addItem: (item) => set((state) => ({ items: [...state.items, item] })),
}));
```

### 3. State Persistence
Sử dụng middleware `persist` của Zustand để tự động lưu state vào `localStorage`.

## 🚫 Anti-Patterns
- Lưu **Server State** (Data từ API) vào global store; hãy dùng **TanStack Query**.
- Sử dụng Context API cho các state thay đổi liên tục (như Mouse position, Timer).
