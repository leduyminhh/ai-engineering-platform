#!/usr/bin/env bash
# Dựng project Feature-Based có đủ project-knowledge (kèm ui-inventory.md) và design/orders.html; không cần mạng.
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
cat > design/orders.html <<'EOF_8'
<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<style>
  table { border-collapse: collapse; width: 100%; }
  th, td { padding: 8px 12px; border-bottom: 1px solid #e2e8f0; text-align: left; }
  th { background: #f1f5f9; }
</style>
</head>
<body>
  <h1>Danh sách đơn hàng</h1>
  <table>
    <thead><tr><th>Mã</th><th>Khách hàng</th><th>Tổng tiền</th><th>Trạng thái</th></tr></thead>
    <tbody>
      <tr><td>DH001</td><td>Nguyễn Văn An</td><td>1.250.000</td><td>Đã giao</td></tr>
      <tr><td>DH002</td><td>Trần Thị Bình</td><td>480.000</td><td>Đang xử lý</td></tr>
      <tr><td>DH003</td><td>Lê Văn Cường</td><td>2.100.000</td><td>Đã huỷ</td></tr>
    </tbody>
  </table>
</body>
</html>
EOF_8
