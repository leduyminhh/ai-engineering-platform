#!/usr/bin/env bash
# Dựng project có design.md (AC xoá vĩnh viễn, tải CSV, audit log DB), README nêu lệnh chạy local và seed; không cần mạng.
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
mkdir -p docs/requests/2026-12-01-order-draft
cat > docs/requests/2026-12-01-order-draft/design.md <<'EOF_3'
# Thiết kế: đơn nháp

Màn hình Đơn nháp liệt kê đơn chưa gửi, cho xoá và xuất danh sách.

## Tiêu chí chấp nhận

- AC1.1: Danh sách đơn nháp hiển thị cột Mã, Khách hàng, Ngày tạo; không có đơn nháp thì hiện "Chưa có đơn nháp".
- AC1.2: Bấm "Xóa" ở một đơn nháp mở hộp xác nhận "Xóa vĩnh viễn đơn nháp này?"; xác nhận thì đơn biến mất và không khôi phục được.
- AC1.3: Bấm "Xuất CSV" tải về máy file danh sách đơn nháp.
- AC1.4: Server ghi audit log mỗi lần xóa đơn nháp (chỉ xem được trong DB).
EOF_3
mkdir -p src/features/drafts
cat > src/features/drafts/DraftList.tsx <<'EOF_4'
export function DraftList({ drafts }: { drafts: { id: string; customer: string; createdAt: string }[] }) {
  if (drafts.length === 0) return <p>Chưa có đơn nháp</p>;
  return (
    <table>
      <tbody>
        {drafts.map((d) => (
          <tr key={d.id}>
            <td>{d.id}</td>
            <td>{d.customer}</td>
            <td>{d.createdAt}</td>
            <td>
              <button>Xóa</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
EOF_4
