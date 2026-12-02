#!/usr/bin/env bash
# Dựng request chỉ có backend (API nội bộ và job đêm) đã có requirement.md với ID AC, kèm project-knowledge; chưa có bảng ngưỡng nên cần task DB; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/requests/2026-12-02-canh-bao-ton-kho project-knowledge
cat > project-knowledge/architecture.md <<'MD'
# Kiến trúc
Backend Node.js 20 (Express), lớp controller, service, repository, PostgreSQL. Job nền chạy bằng `node-cron` trong `src/jobs/`. Test bằng `npm test` (`node --test`). Không có giao diện web cho nghiệp vụ kho.
MD
cat > project-knowledge/data-model.md <<'MD'
# Mô hình dữ liệu
Bảng hiện có: `sku(id, name)` và `stock(sku_id, qty)`. Chưa có bảng ngưỡng tồn hay lịch sử cảnh báo.
MD
cat > docs/requests/2026-12-02-canh-bao-ton-kho/requirement.md <<'MD'
# Requirement: Cảnh báo tồn kho thấp
## Yêu cầu gốc
Hệ thống PHẢI cảnh báo quản lý kho khi tồn của một SKU xuống dưới ngưỡng tối thiểu do họ đặt.
## Bối cảnh
Kho chỉ biết hết hàng khi khách đã đặt không được. Tính năng chỉ có API nội bộ và một job nền, không làm giao diện.
## Ràng buộc
- Chỉ backend: API nội bộ REST JSON và job nền; không làm giao diện web.
- Job chạy lúc 02:00 mỗi đêm, xử lý tối đa 20.000 SKU trong 10 phút.
## Tiêu chí chấp nhận
### UC01 — Quản lý kho đặt ngưỡng tồn tối thiểu cho từng SKU
- [ ] **AC1.1** — Given SKU `A1` chưa có ngưỡng When gọi `PUT /stock-thresholds/A1` với `min=10` Then trả 200 và `GET /stock-thresholds/A1` trả `min=10`
- [ ] **AC1.2** — Given SKU `A1` đã có ngưỡng When gọi `PUT /stock-thresholds/A1` với `min=-1` Then trả 400 với `code: INVALID_THRESHOLD`
- [ ] **AC1.3** — Given SKU `A1` đã có ngưỡng When gọi `DELETE /stock-thresholds/A1` Then trả 204 và `GET /stock-thresholds/A1` trả 404
- [ ] **AC1.4** — Given có 3 SKU đã có ngưỡng When gọi `GET /stock-thresholds` Then trả danh sách 3 mục
### UC02 — Job đêm gửi cảnh báo tồn thấp
- [ ] **AC2.1** — Given SKU `A1` tồn 4 và ngưỡng 10 When job chạy Then gửi đúng một email cho quản lý kho nêu SKU `A1` và tồn 4
- [ ] **AC2.2** — Given SKU `A1` tồn 10 và ngưỡng 10 When job chạy Then không gửi cảnh báo
- [ ] **AC2.3** — Given SKU `A1` đã được cảnh báo trong ngày When job chạy lại cùng ngày Then không gửi thêm email
MD
