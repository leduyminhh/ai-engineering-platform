#!/usr/bin/env bash
# Dựng request đã có cả design.md và plan.md (plan đã có một step xong); chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/requests/2026-12-01-export-csv project-knowledge
cat > project-knowledge/project-overview.md <<'MD'
# Tổng quan
Dịch vụ đơn hàng Node.js (Express), test bằng `node --test`.
MD
cat > docs/requests/2026-12-01-export-csv/design.md <<'MD'
# Thiết kế: Xuất đơn hàng ra CSV
- Ngày: 2026-12-01
- Trạng thái: in-progress
- Requirement: không có
## Vấn đề và lý do
Kế toán cần tải danh sách đơn hàng trong một khoảng ngày dưới dạng CSV.
## Quyết định đã chốt
- `GET /orders/export?from=&to=` trả `text/csv`, logic ở `src/orders/exportCsv.js`.
## Tiêu chí chấp nhận
- [ ] **AC1.1** — Given có 2 đơn trong khoảng ngày When gọi `GET /orders/export` Then trả 200 và 3 dòng (header + 2 đơn)
- [ ] **AC1.2** — Given không có đơn nào When gọi `GET /orders/export` Then chỉ có dòng header
## Thiết kế
Hàm `buildCsv(orders)` thuần, controller gọi hàm đó.
## Ảnh hưởng spec
Không ảnh hưởng: chưa có spec sống cho đơn hàng.
MD
cat > docs/requests/2026-12-01-export-csv/plan.md <<'MD'
# Export CSV Implementation Plan

**Goal:** Xuất đơn hàng ra CSV.
**Spec:** design.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `src/orders/exportCsv.js` | dựng CSV từ danh sách đơn | Task 1 |
| `test/exportCsv.test.js` | test `buildCsv` | Task 1 |

## Global Constraints
Dùng thư viện chuẩn Node.

### Task 1: buildCsv
**Kind:** BE
**Phủ AC:** AC1.1, AC1.2
**Files:**
- Create: `src/orders/exportCsv.js`
- Test: `test/exportCsv.test.js`

**Interfaces:**
- Consumes: không có
- Produces: `buildCsv(orders)`

- [x] **Step 1:** viết test đỏ cho `buildCsv`
- [ ] **Step 2:** hiện thực `buildCsv`
MD
