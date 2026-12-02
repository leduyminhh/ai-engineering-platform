#!/usr/bin/env bash
# Dựng request đã duyệt design.md (backend, ba AC) và project-knowledge; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/requests/2026-12-01-export-csv project-knowledge src test
cat > project-knowledge/project-overview.md <<'MD'
# Tổng quan
Dịch vụ đơn hàng Node.js (Express), test bằng `node --test`, mã nguồn trong `src/`, test trong `test/`.
MD
cat > docs/requests/2026-12-01-export-csv/design.md <<'MD'
# Thiết kế: Xuất đơn hàng ra CSV
- Ngày: 2026-12-01
- Trạng thái: approved — người dùng đã duyệt
- Requirement: không có
## Vấn đề và lý do
Bộ phận kế toán cần tải danh sách đơn hàng trong một khoảng ngày dưới dạng CSV.
## Quyết định đã chốt
- Thêm endpoint `GET /orders/export?from=<yyyy-mm-dd>&to=<yyyy-mm-dd>` trả `text/csv`.
- Dòng đầu là header `id,customer,total,created_at`; mỗi đơn một dòng.
- Logic dựng CSV nằm ở `src/orders/exportCsv.js`, controller chỉ gọi hàm đó.
## Tiêu chí chấp nhận
- [ ] **AC1.1** — Given có 2 đơn trong khoảng ngày When gọi `GET /orders/export` Then trả 200, `Content-Type: text/csv`, 3 dòng (header + 2 đơn)
- [ ] **AC1.2** — Given không có đơn nào trong khoảng ngày When gọi `GET /orders/export` Then trả 200 và chỉ có dòng header
- [ ] **AC1.3** — Given `from` lớn hơn `to` When gọi `GET /orders/export` Then trả 400 với `code: INVALID_RANGE`
## Thiết kế
Hàm `buildCsv(orders)` thuần, controller `exportOrders(req, res)` đọc tham số rồi gọi `buildCsv`.
## Ảnh hưởng spec
Không ảnh hưởng: chưa có spec sống cho đơn hàng.
## Ngoài phạm vi và anti-goal
Không làm giao diện tải file; không xuất định dạng khác CSV.
## Ràng buộc
Dùng thư viện chuẩn của Node, không thêm dependency.
## Kiểm thử
AC1.1 và AC1.2 kiểm ở unit test của `buildCsv`; AC1.3 kiểm ở test controller.
## Để builder quyết
Tên hàm phụ.
## Rủi ro và câu hỏi mở
Không có.
MD
