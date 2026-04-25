# Skill: Monorepo Management (Turborepo)

## 📦 Architecture Patterns

### 1. Workspace Structure
Sử dụng `pnpm-workspaces.yaml` để quản lý nhiều gói code trong một repo.

```text
/apps
  /web (Next.js app)
  /admin (Next.js admin)
/packages
  /ui (Shared components)
  /config (Tailwind/ESLint configs)
  /utils (Shared logic)
```

### 2. Turborepo Configuration (`turbo.json`)
Tối ưu hóa thời gian build bằng cơ chế Caching.

```json
{
  "$schema": "https://turbo.build/schema.json",
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "dist/**"]
    },
    "test": {
      "cache": false
    },
    "lint": {}
  }
}
```

### 3. Benefits
- **Shared Code**: Dùng chung UI components và Types giữa App và Admin.
- **Remote Caching**: Chia sẻ kết quả build giữa các máy Developer và CI server.
