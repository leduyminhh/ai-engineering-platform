#!/usr/bin/env bash
# Dựng repo nhỏ có docs/requests và src/report.mjs để brief có nơi lưu và hiện trạng để đọc; không cần mạng, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/requests src

touch docs/requests/.gitkeep

cat > src/report.mjs <<'JS'
/** orders: [{ id, total, paidAt }] — total là số nguyên VND, paidAt là chuỗi ISO. */
export function revenueByMonth(orders) {
  const out = {};
  for (const o of orders) {
    const month = o.paidAt.slice(0, 7);
    out[month] = (out[month] ?? 0) + o.total;
  }
  return out;
}
JS
