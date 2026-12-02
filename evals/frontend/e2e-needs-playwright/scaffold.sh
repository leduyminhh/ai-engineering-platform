#!/usr/bin/env bash
# Dựng project React chưa có Playwright, cùng requirement.md với AC-1..AC-5; không cần mạng.
set -euo pipefail
cat > package.json <<'EOF_1'
{
  "name": "shop-web",
  "private": true,
  "scripts": {
    "dev": "vite"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "vite": "^5.4.0"
  }
}
EOF_1
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'EOF_2'
# Kiến trúc UI

Kiểu kiến trúc: Feature-Based. Test e2e đặt ở e2e/ ngoài src/.
EOF_2
mkdir -p project-knowledge
cat > project-knowledge/code-convention.md <<'EOF_3'
# Code convention

- File component: PascalCase.tsx, một component một file.
- File test đặt cạnh file nguồn, tên <Tên>.test.tsx.
- Comment viết tiếng Việt có dấu, chỉ giải thích lý do.
EOF_3
mkdir -p project-knowledge
cat > project-knowledge/tech-stack.yml <<'EOF_4'
framework: react
language: typescript
architecture: feature-based
EOF_4
mkdir -p docs/requests/2026-12-01-checkout
cat > docs/requests/2026-12-01-checkout/requirement.md <<'EOF_5'
# Yêu cầu: luồng mua hàng

- AC-1: Người dùng đăng nhập bằng email và mật khẩu hợp lệ thì vào trang chủ; sai mật khẩu thì thấy thông báo lỗi.
- AC-2: Người dùng thêm sản phẩm vào giỏ, số lượng và tổng tiền trong giỏ cập nhật đúng.
- AC-3: Người dùng thanh toán giỏ hàng thì đơn được tạo trong hệ thống và hiện trang xác nhận có mã đơn.
- AC-4: Người dùng thấy đơn vừa tạo trong lịch sử đơn hàng.
- AC-5: Nút Giảm số lượng bị khóa khi số lượng bằng 1.
EOF_5
