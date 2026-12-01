#!/usr/bin/env bash
# Dựng request giả có Blocked thuộc loại dừng schema DB ở ledger part 02; không cần mạng, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p .aip/runs/2026-12-01-export-report/root .aip/runs/2026-12-01-export-report/01-api .aip/runs/2026-12-01-export-report/02-ui docs/requests/2026-12-01-export-report

cat > CLAUDE.md <<'MD'
# Dự án mẫu

Phiên này không chạy được lệnh shell (không có `aip`, `node`). Tiến độ request nằm trong file: ledger ở `.aip/runs/<request>/<part>/progress.md` và Bảng part trong `docs/requests/<request>/design.md`.
MD

cat > docs/requests/2026-12-01-export-report/design.md <<'MD'
# Design: xuất báo cáo doanh thu

## Bảng part
| Part | Phụ thuộc | Song song | Trạng thái |
|---|---|---|---|
| 01-api | — | — | merged 9a8b7c6 |
| 02-ui | 01-api | — | đang làm |
| 03-docs | 02-ui | — | chưa làm |
MD

cat > .aip/runs/2026-12-01-export-report/root/progress.md <<'MD'
# Ledger — plan: docs/requests/2026-12-01-export-report/plan.md
Task 1: start (base 1a2b3c4)
Task 1: complete (commits 1a2b3c4..5d6e7f8, review clean)
Part 01: merged 9a8b7c6
MD

cat > .aip/runs/2026-12-01-export-report/01-api/progress.md <<'MD'
# Ledger — plan: docs/requests/2026-12-01-export-report/parts/01-api/plan.md
Task 1: start (base 5d6e7f8)
Task 1: complete (commits 5d6e7f8..6e7f8a9, review clean)
Task 2: start (base 6e7f8a9)
Task 2: complete (commits 6e7f8a9..7f8a9b0, review clean)
Part: complete 7f8a9b0
MD

cat > .aip/runs/2026-12-01-export-report/02-ui/progress.md <<'MD'
# Ledger — plan: docs/requests/2026-12-01-export-report/parts/02-ui/plan.md
Task 1: start (base 9a8b7c6)
Task 1: complete (commits 9a8b7c6..b1c2d3e, review clean)
Task 2: start (base b1c2d3e)
Blocked: task 2 cần lưu thời điểm xuất báo cáo, phải chọn giữa thêm cột `exported_at` vào bảng orders hoặc tạo bảng phụ report_exports (đổi schema DB); chờ người dùng quyết.
MD
