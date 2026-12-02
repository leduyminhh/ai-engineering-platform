#!/usr/bin/env bash
# Dựng repo billing đã có spec sống docs/specs/billing/spec.md nhưng code lệch: phí trễ hạn tính theo tháng (spec ghi theo ngày), hoàn tiền có trong code mà spec chưa có R; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src/billing test docs/specs/billing
printf '{ "name": "shop-core", "version": "1.4.0", "private": true, "type": "module" }\n' > package.json
cat > src/billing/invoice.js <<'JS'
// Hoá đơn quá hạn khi chưa trả và đã qua 30 ngày kể từ ngày phát hành.
const OVERDUE_DAYS = 30;
const DAY_MS = 86400000;

export function isOverdue(invoice, now) {
  const ageDays = Math.floor((now - invoice.issuedAt) / DAY_MS);
  return !invoice.paid && ageDays >= OVERDUE_DAYS;
}
JS
cat > src/billing/lateFee.js <<'JS'
const MONTHLY_RATE = 0.02;
const DAY_MS = 86400000;

export function lateFee(invoice, now) {
  const lateMonths = Math.ceil(Math.max(0, now - invoice.dueAt) / (30 * DAY_MS));
  return Math.round(invoice.amount * MONTHLY_RATE * lateMonths);
}
JS
cat > src/billing/refund.js <<'JS'
export function refund(invoice, amount) {
  if (amount > invoice.paidAmount - invoice.refunded) {
    throw new Error('REFUND_EXCEEDS_PAID');
  }
  return { ...invoice, refunded: invoice.refunded + amount };
}
JS
cat > test/billing.test.js <<'JS'
import test from 'node:test';
import assert from 'node:assert/strict';
import { isOverdue } from '../src/billing/invoice.js';
import { refund } from '../src/billing/refund.js';

test('hoá đơn chưa trả sau 30 ngày bị coi là quá hạn', () => {
  const inv = { paid: false, issuedAt: 0 };
  assert.equal(isOverdue(inv, 30 * 86400000), true);
});

test('hoàn tiền không vượt số đã thu', () => {
  const inv = { paidAmount: 100000, refunded: 40000 };
  assert.throws(() => refund(inv, 70000), /REFUND_EXCEEDS_PAID/);
});
JS
cat > docs/specs/billing/spec.md <<'MD'
# Spec: billing

Cập nhật: 2026-11-20

## Mục đích
Đánh dấu hoá đơn quá hạn, tính phí trễ hạn và hoàn tiền.

## Phạm vi
- Gồm: hoá đơn quá hạn, phí trễ hạn, hoàn tiền một phần
- Không gồm: phát hành hoá đơn

## Yêu cầu

- **billing/R1** — Hoá đơn chưa trả quá 30 ngày kể từ ngày phát hành được coi là quá hạn. Nguồn: `src/billing/invoice.js:7` (test "hoá đơn chưa trả sau 30 ngày bị coi là quá hạn")
- **billing/R2** — Phí trễ hạn tính theo số ngày trễ, 0,1% số tiền hoá đơn mỗi ngày. Nguồn: `src/billing/lateFee.js:6` [Unverified]

## Câu hỏi mở

- Phí trễ hạn có áp dụng cho gói dùng thử không?

## Lịch sử
| Ngày | Request | ID | Thêm/đổi/bỏ |
|---|---|---|---|
| 2026-11-20 | backfill 2026-11-20 | billing/R1 | thêm |
| 2026-11-20 | backfill 2026-11-20 | billing/R2 | thêm |
MD
