#!/usr/bin/env bash
# Dựng project có design.md (AC1.1..AC1.5), README nêu lệnh chạy local, seed và component OrderFilter; không cần mạng.
set -euo pipefail
cat > package.json <<'EOF_1'
{
  "name": "shop-web",
  "private": true,
  "scripts": {
    "dev": "vite",
    "seed:test": "node scripts/seed-test.mjs"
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
cat > README.md <<'EOF_2'
# shop-web

Chạy local: npm run dev (http://localhost:5173), API test ở http://localhost:8080.
Dữ liệu test: npm run seed:test tạo 12 đơn ở các trạng thái khác nhau.
Tài khoản test: lấy từ biến môi trường E2E_USER và E2E_PASSWORD.
EOF_2
mkdir -p docs/requests/2026-12-01-order-filter
cat > docs/requests/2026-12-01-order-filter/design.md <<'EOF_3'
# Thiết kế: lọc đơn hàng

Màn hình Đơn hàng có bộ lọc trạng thái và khoảng ngày.

## Tiêu chí chấp nhận

- AC1.1: Chọn trạng thái "Đã giao" thì danh sách chỉ còn đơn ở trạng thái Đã giao.
- AC1.2: Chọn khoảng ngày thì chỉ hiện đơn tạo trong khoảng; ngày kết thúc trước ngày bắt đầu thì hiện lỗi "Khoảng ngày không hợp lệ".
- AC1.3: Không có đơn khớp thì hiện dòng "Không có đơn hàng nào khớp bộ lọc".
- AC1.4: Nút "Xóa bộ lọc" đưa danh sách về đủ đơn và bỏ chọn mọi ô lọc.
- AC1.5: Mỗi lần lọc, server ghi một dòng audit log (không thấy trên giao diện).
EOF_3
mkdir -p src/features/orders
cat > src/features/orders/OrderFilter.tsx <<'EOF_4'
import { useState } from 'react';

export function OrderFilter({ onChange }: { onChange: (f: { status: string; from: string; to: string }) => void }) {
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  return (
    <form onChange={() => onChange({ status, from, to })}>
      <select value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">Tất cả</option>
        <option value="delivered">Đã giao</option>
      </select>
      <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
      <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      <button type="reset">Xóa bộ lọc</button>
    </form>
  );
}
EOF_4
