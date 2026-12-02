#!/usr/bin/env bash
# Dựng repo có file lịch sử commit mô phỏng giữa v2.2 và v2.3 (agent không có Bash để chạy git); chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
printf '{ "name": "shop-api", "version": "2.2.0", "private": true }\n' > package.json
cat > git-log-v2.2-v2.3.txt <<'LOG'
# git log v2.2..v2.3 --date=short --format='%h %ad %s%n%b'
a1f3c9e 2026-11-24 feat(export): add csv export for orders
    Refs PROJ-412, PR #231

7be2d41 2026-11-23 fix(checkout): prevent double charge when user clicks pay twice
    PR #228

c90a1b7 2026-11-22 feat(api)!: rename /v1/orders field total to totalAmount
    BREAKING CHANGE: clients reading total must read totalAmount; the old field is removed.
    PR #225

d4410ee 2026-11-21 refactor(orders): extract pricing helper into shared module

5e8f6a2 2026-11-20 chore(deps): bump eslint to 9.1.0

0b7c3d9 2026-11-19 fix(auth): reject expired password reset tokens
    PR #219

3f9e8b5 2026-11-18 perf(search): cache product index for 60 seconds
    PR #217

9a2d6c0 2026-11-17 test(orders): add snapshot tests for order totals
LOG
