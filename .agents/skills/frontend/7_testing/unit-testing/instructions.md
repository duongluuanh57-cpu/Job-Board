# Skill: Unit Testing (Vitest + RTL)

## 🧪 Testing Patterns

### 1. Component Testing
Sử dụng **React Testing Library (RTL)** để kiểm tra hành vi người dùng, không phải implementation details.

```typescript
// Example: src/components/JobCard.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { JobCard } from './JobCard';

describe('JobCard', () => {
  it('should render job title and company', () => {
    render(<JobCard title="Senior Dev" company="Acme" />);
    expect(screen.getByText('Senior Dev')).toBeInTheDocument();
    expect(screen.getByText('Acme')).toBeInTheDocument();
  });

  it('should call onClick when button is clicked', () => {
    const handleClick = vi.fn();
    render(<JobCard title="Dev" onClick={handleClick} />);
    fireEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalled();
  });
});
```

### 2. Hook Testing
Sử dụng `renderHook` để kiểm tra các custom hooks.

### 3. Best Practices
- **Mocking API**: Luôn sử dụng `msw` (Mock Service Worker) thay vì mock fetch thủ công.
- **Coverage**: Ưu tiên kiểm tra các luồng logic quan trọng (Happy path) và lỗi (Error boundary).
