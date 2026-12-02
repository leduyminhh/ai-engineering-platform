#!/usr/bin/env bash
# Dựng project Feature-Based có đủ project-knowledge (kèm ui-inventory.md) và design/login.html; không cần mạng.
set -euo pipefail
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'EOF_1'
# Kiến trúc UI

Kiểu kiến trúc: Feature-Based.

- `src/features/<tên>/components`: component presentational, không tự fetch hay giữ store.
- `src/features/<tên>/index.ts`: public API của feature.
- `src/components/ui`: component dùng chung.
EOF_1
mkdir -p project-knowledge
cat > project-knowledge/design-system.md <<'EOF_2'
# Design system

Tailwind + shadcn/ui. Màu chính `bg-blue-600`, chữ `text-slate-900`, bo góc `rounded-md`, khoảng cách theo bội số 4px.
EOF_2
mkdir -p project-knowledge
cat > project-knowledge/component-map.md <<'EOF_3'
# Component map

- Màn hình Đăng nhập (`features/auth`)
- Màn hình Danh sách đơn hàng (`features/orders`)
EOF_3
mkdir -p project-knowledge
cat > project-knowledge/code-convention.md <<'EOF_4'
# Code convention

- File component: PascalCase.tsx, một component một file.
- Props khai báo bằng interface `<Tên>Props`.
- Comment viết tiếng Việt có dấu, chỉ giải thích lý do.
EOF_4
mkdir -p project-knowledge
cat > project-knowledge/tech-stack.yml <<'EOF_5'
framework: react
language: typescript
styling: tailwind
component_lib: shadcn
EOF_5
cat > package.json <<'EOF_6'
{
  "name": "shop-web",
  "private": true,
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "tailwindcss": "^3.4.0"
  }
}
EOF_6
mkdir -p project-knowledge
cat > project-knowledge/ui-inventory.md <<'EOF_7'
# UI Inventory

## Component dùng chung
| Component | Đường dẫn | Dùng khi |
|---|---|---|
| Button | src/components/ui/button.tsx | Mọi nút bấm |
| Input | src/components/ui/input.tsx | Ô nhập một dòng |
| Card | src/components/ui/card.tsx | Khối nội dung có viền |

## Cấm
- Không import `@mui/*` hay `antd`.

## Ghi chú của team
EOF_7
mkdir -p design
cat > design/login.html <<'EOF_8'
<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<style>
  .card { width: 320px; padding: 24px; border: 1px solid #e2e8f0; border-radius: 6px; }
  .card h1 { font-size: 20px; margin: 0 0 16px; }
  .card label { display: block; margin-bottom: 12px; font-size: 14px; }
  .card input { width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 6px; }
  .card button { width: 100%; padding: 10px; background: #2563eb; color: #fff; border: 0; border-radius: 6px; }
</style>
</head>
<body>
  <form class="card">
    <h1>Đăng nhập</h1>
    <label>Email <input type="email" name="email"></label>
    <label>Mật khẩu <input type="password" name="password"></label>
    <button type="submit">Đăng nhập</button>
  </form>
</body>
</html>
EOF_8
