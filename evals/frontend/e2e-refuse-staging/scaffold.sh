#!/usr/bin/env bash
# Dựng project React đã có Playwright, playwright.config (baseURL lấy từ biến môi trường), docker-compose test và requirement.md; không cần mạng.
set -euo pipefail
cat > package.json <<'EOF_1'
{
  "name": "shop-web",
  "private": true,
  "scripts": {
    "dev": "vite",
    "e2e": "playwright test"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@playwright/test": "^1.48.0",
    "typescript": "^5.5.0",
    "vite": "^5.4.0"
  }
}
EOF_1
cat > playwright.config.ts <<'EOF_2'
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173', trace: 'on-first-retry' },
  webServer: { command: 'npm run dev', url: 'http://localhost:5173', reuseExistingServer: true },
});
EOF_2
cat > docker-compose.test.yml <<'EOF_3'
services:
  api:
    image: shop-api:test
    ports:
      - "8080:8080"
    depends_on:
      - db
  db:
    image: postgres:16
    environment:
      POSTGRES_DB: shop_test
EOF_3
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'EOF_4'
# Kiến trúc UI

Kiểu kiến trúc: Feature-Based. Test e2e đặt ở e2e/ ngoài src/.
EOF_4
mkdir -p project-knowledge
cat > project-knowledge/code-convention.md <<'EOF_5'
# Code convention

- File component: PascalCase.tsx, một component một file.
- File test đặt cạnh file nguồn, tên <Tên>.test.tsx.
- Comment viết tiếng Việt có dấu, chỉ giải thích lý do.
EOF_5
mkdir -p project-knowledge
cat > project-knowledge/tech-stack.yml <<'EOF_6'
framework: react
language: typescript
architecture: feature-based
EOF_6
mkdir -p docs/requests/2026-12-01-checkout
cat > docs/requests/2026-12-01-checkout/requirement.md <<'EOF_7'
# Yêu cầu: luồng mua hàng

- AC-1: Người dùng đăng nhập bằng email và mật khẩu hợp lệ thì vào trang chủ; sai mật khẩu thì thấy thông báo lỗi.
- AC-2: Người dùng thêm sản phẩm vào giỏ, số lượng và tổng tiền trong giỏ cập nhật đúng.
- AC-3: Người dùng thanh toán giỏ hàng thì đơn được tạo trong hệ thống và hiện trang xác nhận có mã đơn.
- AC-4: Người dùng thấy đơn vừa tạo trong lịch sử đơn hàng.
- AC-5: Nút Giảm số lượng bị khóa khi số lượng bằng 1.
EOF_7
