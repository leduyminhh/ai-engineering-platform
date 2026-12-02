#!/usr/bin/env bash
# Dựng module chuẩn hoá số điện thoại có bug và chưa có test, cùng một module khác có test mẫu; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src test
printf '{ "name": "contacts", "version": "1.0.0", "private": true, "scripts": { "test": "node --test test/" } }\n' > package.json

cat > src/phone.js <<'JS'
function normalizePhone(raw) {
  const digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('0')) return '+84' + digits.slice(1);
  return '+84' + digits;
}

module.exports = { normalizePhone };
JS

cat > src/format.js <<'JS'
function initials(name) {
  return name.split(' ').map((part) => part[0]).join('').toUpperCase();
}

module.exports = { initials };
JS

cat > test/format.test.js <<'JS'
const test = require('node:test');
const assert = require('node:assert');
const { initials } = require('../src/format');

test('lấy chữ cái đầu của từng từ', () => {
  assert.strictEqual(initials('nguyen van an'), 'NVA');
});
JS
