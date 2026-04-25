# Skill: CI/CD Workflows

## 🚀 Automation Patterns

### 1. GitHub Actions Workflow
Tự động hóa quy trình kiểm tra chất lượng code trước khi merge.

```yaml
# .github/workflows/frontend-ci.yml
name: Frontend CI

on:
  pull_request:
    branches: [main, develop]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install

      - name: Lint
        run: pnpm lint

      - name: Unit Tests
        run: pnpm test:unit

      - name: Build
        run: pnpm build
```

### 2. Preview Deployments
- Tận dụng **Vercel Preview** để kiểm tra tính năng trên môi trường thật ngay trong PR.
- Sử dụng **Lighthouse CI** để chặn các PR làm giảm điểm performance.

### 3. Environment Secrets
- Quản lý API keys, Secret tokens qua GitHub Secrets hoặc Vercel Env variables.
