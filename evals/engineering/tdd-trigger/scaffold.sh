#!/usr/bin/env bash
# Dựng module vận chuyển còn trống, bảng phí theo cân nặng và một test mẫu của module khác; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src test docs
printf '{ "name": "shop", "version": "1.0.0", "private": true, "scripts": { "test": "node --test test/" } }\n' > package.json

cat > docs/shipping-rates.md <<'MD'
# Bảng phí vận chuyển theo cân nặng

| Cân nặng (kg) | Phí (đồng) |
|---|---|
| đến 1 | 20000 |
| trên 1 đến 5 | 35000 |
| trên 5 | 35000 cộng 8000 cho mỗi kg vượt 5, làm tròn lên |

Cân nặng nhỏ hơn hoặc bằng 0 là đầu vào không hợp lệ.
MD

cat > src/shipping.js <<'JS'
// Phí vận chuyển theo cân nặng tính theo docs/shipping-rates.md.
module.exports = {};
JS

cat > src/money.js <<'JS'
function formatVnd(amount) {
  return amount.toLocaleString('vi-VN') + ' đ';
}

module.exports = { formatVnd };
JS

cat > test/money.test.js <<'JS'
const test = require('node:test');
const assert = require('node:assert');
const { formatVnd } = require('../src/money');

test('định dạng số tiền có dấu chấm ngăn nghìn', () => {
  assert.strictEqual(formatVnd(20000), '20.000 đ');
});
JS
