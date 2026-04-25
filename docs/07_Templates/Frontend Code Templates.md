# 🎨 Frontend Code Templates

#frontend #template #code #nextjs #react #typescript

> [!ABSTRACT] Mục đích
> Tuyển tập 12 mẫu code (Copy-Paste) chuẩn hóa cho hệ thống Frontend Next.js 15. Ưu tiên Server Components, Performance và Premium UI.

---

## 1. Server Component (Data Fetching)
```tsx
// src/components/[feature]-section.tsx
export default async function [Feature]Section() {
  const data = await get[Feature]Data(); // Fetch directly on server
  
  return (
    <section>
      {data.map(item => <Card key={item.id} {...item} />)}
    </section>
  );
}
```

## 2. Client Component ('use client')
```tsx
'use client';
import { useState } from 'react';

export default function InteractiveCounter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(c => c + 1)}>{count}</button>;
}
```

## 3. Server Action (Form Mutation)
```tsx
// src/actions/[feature].ts
'use server';
import { revalidateTag } from 'next/cache';

export async function submitAction(formData: FormData) {
  // Logic xử lý DB qua API hoặc trực tiếp
  revalidateTag('feature-list');
  return { success: true };
}
```

## 4. Custom Hook Template
```typescript
// src/hooks/use[Name].ts
import { useState, useEffect } from 'react';

export function use[Name]() {
  const [state, setState] = useState();
  // logic
  return state;
}
```

## 5. Zustand Store Template
```typescript
// src/store/use[Feature]Store.ts
import { create } from 'zustand';

interface [Feature]State {
  items: any[];
  addItem: (item: any) => void;
}

export const use[Feature]Store = create<[Feature]State>((set) => ({
  items: [],
  addItem: (item) => set((state) => ({ items: [...state.items, item] })),
}));
```

## 6. React Query Hook Template
```typescript
// src/hooks/use[Feature]Query.ts
import { useQuery } from '@tanstack/react-query';

export function use[Feature]Query() {
  return useQuery({
    queryKey: ['feature'],
    queryFn: () => fetch('/api/...').then(res => res.json()),
  });
}
```

## 7. Page Template (App Router)
```tsx
// src/app/[feature]/page.tsx
import { Suspense } from 'react';
import Skeleton from '@/components/skeleton';

export default function Page() {
  return (
    <main>
      <h1>Title</h1>
      <Suspense fallback={<Skeleton />}>
        <FeatureContent />
      </Suspense>
    </main>
  );
}
```

## 8. Layout Template
```tsx
// src/app/[feature]/layout.tsx
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="layout-wrapper">
      <nav />
      {children}
    </div>
  );
}
```

## 9. Loading / Skeleton Template
```tsx
// src/components/skeleton.tsx
export default function Skeleton() {
  return (
    <div className="animate-pulse bg-gray-200 rounded-xl h-32 w-full" />
  );
}
```

## 10. Animation Wrapper (GSAP)
```tsx
'use client';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';

export default function FadeIn({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    gsap.from(ref.current, { opacity: 0, y: 20, duration: 1 });
  }, []);
  return <div ref={ref}>{children}</div>;
}
```

## 11. Form Template (Hook Form + Zod)
```tsx
'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

export function MyForm() {
  const { register, handleSubmit } = useForm({
    resolver: zodResolver(schema)
  });
  return <form onSubmit={handleSubmit(data => console.log(data))}>...</form>;
}
```

## 12. API Client Wrapper
```typescript
// src/lib/api-client.ts
export async function apiClient(url: string, options = {}) {
  const res = await fetch(`${process.env.API_URL}${url}`, options);
  if (!res.ok) throw new Error('API Error');
  return res.json();
}
```

## 13. WebSocket Client Hook Template
```tsx
'use client';
import { useEffect, useState } from 'react';

export function useWebSocket(url: string) {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [lastMessage, setLastMessage] = useState<any>(null);

  useEffect(() => {
    const ws = new WebSocket(url);
    ws.onmessage = (event) => setLastMessage(JSON.parse(event.data));
    setSocket(ws);
    return () => ws.close();
  }, [url]);

  const sendMessage = (data: any) => socket?.send(JSON.stringify(data));

  return { lastMessage, sendMessage, status: socket?.readyState };
}
```

---
*Last updated: 2026-04-22*
