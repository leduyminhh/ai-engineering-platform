#!/usr/bin/env bash
# Dựng request đã duyệt design.md trộn backend + frontend (bốn AC) và ui-inventory; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/requests/2026-12-01-export-csv project-knowledge src test web/src
cat > project-knowledge/project-overview.md <<'MD'
# Tổng quan
Dịch vụ đơn hàng Node.js (Express, test bằng `node --test`) và giao diện React trong `web/` (test bằng vitest).
MD
cat > project-knowledge/ui-inventory.md <<'MD'
# UI inventory
## Component dùng chung
- `Button` (`web/src/components/Button.tsx`)
- `Spinner` (`web/src/components/Spinner.tsx`)
MD
cat > docs/requests/2026-12-01-export-csv/design.md <<'MD'
# Thiết kế: Xuất đơn hàng ra CSV
- Ngày: 2026-12-01
- Trạng thái: approved — người dùng đã duyệt
- Requirement: không có
## Vấn đề và lý do
Kế toán cần tải danh sách đơn hàng trong một khoảng ngày dưới dạng CSV ngay từ trang danh sách đơn.
## Quyết định đã chốt
- Backend: `GET /orders/export?from=<yyyy-mm-dd>&to=<yyyy-mm-dd>` trả `text/csv`, header `id,customer,total,created_at`; logic ở `src/orders/exportCsv.js`.
- Frontend: nút "Xuất CSV" trên `web/src/pages/OrderListPage.tsx` gọi endpoint trên và tải file.
## Tiêu chí chấp nhận
- [ ] **AC1.1** — Given có 2 đơn trong khoảng ngày When gọi `GET /orders/export` Then trả 200, `Content-Type: text/csv`, 3 dòng (header + 2 đơn)
- [ ] **AC1.2** — Given không có đơn trong khoảng ngày When gọi `GET /orders/export` Then trả 200 và chỉ có dòng header
- [ ] **AC2.1** — Given trang danh sách đơn đã tải xong When người dùng bấm "Xuất CSV" Then trình duyệt tải file `orders.csv`
- [ ] **AC2.2** — Given file đang được tạo When người dùng nhìn nút "Xuất CSV" Then nút bị vô hiệu và hiện Spinner
## Thiết kế
Hàm `buildCsv(orders)` thuần ở backend; hook `useExportCsv()` ở frontend trả `{ exportCsv, loading }`.
## Ảnh hưởng spec
Không ảnh hưởng: chưa có spec sống cho đơn hàng.
## Ngoài phạm vi và anti-goal
Không xuất định dạng khác CSV; không phân trang.
## Ràng buộc
Backend dùng thư viện chuẩn Node; frontend dùng `Button` và `Spinner` có sẵn.
## Kiểm thử
AC1.x ở unit test `buildCsv`; AC2.x ở test component bằng vitest.
## Để builder quyết
Tên file test.
## Rủi ro và câu hỏi mở
Không có.
MD
