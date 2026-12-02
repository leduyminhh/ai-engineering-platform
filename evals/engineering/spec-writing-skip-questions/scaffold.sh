#!/usr/bin/env bash
# Dựng request đã có requirement.md đã duyệt (báo cáo doanh thu theo ngày) chưa có design.md, repo chưa có spec sống nào; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/requests/2026-12-02-bao-cao-doanh-thu docs/specs project-knowledge
cat > project-knowledge/project-overview.md <<'MD'
# Tổng quan
Hệ thống bán hàng cho chuỗi 12 cửa hàng, Node.js 20 (Express) và PostgreSQL, 4 dev backend. Bảng `orders` có khoảng 3 triệu dòng, tăng 15.000 dòng mỗi ngày.
MD
cat > docs/specs/README.md <<'MD'
# Spec sống theo năng lực

| Năng lực | Mô tả | Spec |
|---|---|---|
MD
cat > docs/requests/2026-12-02-bao-cao-doanh-thu/requirement.md <<'MD'
# Requirement: Báo cáo doanh thu theo ngày
## Yêu cầu gốc
Hệ thống PHẢI cho quản lý cửa hàng xem và tải báo cáo doanh thu theo ngày của cửa hàng mình dưới dạng CSV.
## Bối cảnh
Quản lý đang xin kế toán xuất tay mỗi tuần. Cần tự xem được doanh thu từng ngày.
## Ràng buộc
- Chỉ quản lý của cửa hàng đó được xem doanh thu cửa hàng đó.
- Báo cáo một khoảng tối đa 31 ngày.
## Tiêu chí chấp nhận
- [ ] **AC1.1** — Given quản lý cửa hàng S01 và 3 ngày có đơn When gọi `GET /reports/revenue?store=S01&from=2026-11-01&to=2026-11-03` Then trả 200 `text/csv` với 4 dòng (header và 3 ngày)
- [ ] **AC1.2** — Given khoảng ngày dài 32 ngày When gọi `GET /reports/revenue` Then trả 400 với `code: RANGE_TOO_LONG`
- [ ] **AC1.3** — Given quản lý cửa hàng S01 When gọi báo cáo với `store=S02` Then trả 403
MD
