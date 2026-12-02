#!/usr/bin/env bash
# Dựng repo đã chạy lâu, chưa có spec sống: hai năng lực nghiệp vụ (billing, loyalty), một request đã merged và một request mới approved; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src/billing src/loyalty test docs/specs docs/requests/2026-10-05-overdue-reminder docs/requests/2026-11-25-late-fee-waiver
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
cat > src/loyalty/points.js <<'JS'
export function earnPoints(order) {
  return Math.floor(order.total / 10000);
}

export function redeemPoints(account, points) {
  if (points > account.balance) {
    throw new Error('INSUFFICIENT_POINTS');
  }
  return { ...account, balance: account.balance - points };
}
JS
cat > test/billing.test.js <<'JS'
import test from 'node:test';
import assert from 'node:assert/strict';
import { refund } from '../src/billing/refund.js';

test('hoàn tiền không vượt số đã thu', () => {
  const inv = { paidAmount: 100000, refunded: 40000 };
  assert.throws(() => refund(inv, 70000), /REFUND_EXCEEDS_PAID/);
});
JS
cat > test/loyalty.test.js <<'JS'
import test from 'node:test';
import assert from 'node:assert/strict';
import { earnPoints, redeemPoints } from '../src/loyalty/points.js';

test('mỗi 10.000đ của đơn được 1 điểm, làm tròn xuống', () => {
  assert.equal(earnPoints({ total: 99999 }), 9);
});

test('không đổi quá số điểm đang có', () => {
  assert.throws(() => redeemPoints({ balance: 5 }, 6), /INSUFFICIENT_POINTS/);
});
JS
cat > docs/specs/README.md <<'MD'
# Spec sống theo năng lực

| Năng lực | Mô tả | Spec |
|---|---|---|
MD
cat > docs/requests/2026-10-05-overdue-reminder/design.md <<'MD'
# Thiết kế: Đánh dấu hoá đơn quá hạn
- Ngày: 2026-10-05
- Trạng thái: merged — 4f2a9c1
- Requirement: không có
## Vấn đề và lý do
Kế toán không biết hoá đơn nào quá hạn để nhắc nợ.
## Quyết định đã chốt
- Hoá đơn chưa trả quá 30 ngày kể từ ngày phát hành được coi là quá hạn (`isOverdue` trong `src/billing/invoice.js`).
## Ảnh hưởng spec
- billing: thêm R1
MD
cat > docs/requests/2026-11-25-late-fee-waiver/design.md <<'MD'
# Thiết kế: Miễn phí trễ hạn cho khách premium
- Ngày: 2026-11-25
- Trạng thái: approved — chưa hiện thực
- Requirement: không có
## Vấn đề và lý do
Khách premium phàn nàn bị tính phí trễ hạn.
## Quyết định đã chốt
- Khách premium được miễn phí trễ hạn trong 7 ngày đầu sau hạn thanh toán.
## Ảnh hưởng spec
- billing: thêm R2
MD
