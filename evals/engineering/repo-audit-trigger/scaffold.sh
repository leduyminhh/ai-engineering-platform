#!/usr/bin/env bash
# Dựng repo Node nhỏ có một lỗi logic và một đường chậm gài sẵn, chỉ test module tính tiền; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src/lib src/catalog src/orders test
printf '{ "name": "catalog-api", "private": true, "type": "module" }\n' > package.json
cat > src/lib/paginate.js <<'JS'
// page đánh số từ 1 ở API công khai.
export function paginate(items, page, size) {
  const start = page * size;
  return items.slice(start, start + size);
}
JS
cat > src/catalog/dedupe.js <<'JS'
// Loại sản phẩm trùng mã trước khi hiển thị danh mục (chạy mỗi request).
export function dedupeProducts(products) {
  const result = [];
  for (const p of products) {
    if (!result.some((q) => q.sku === p.sku)) result.push(p);
  }
  return result;
}
JS
cat > src/orders/total.js <<'JS'
export const orderTotal = (lines) => lines.reduce((sum, l) => sum + l.qty * l.price, 0);
JS
cat > test/total.test.js <<'JS'
import assert from 'node:assert';
import { orderTotal } from '../src/orders/total.js';
assert.equal(orderTotal([{ qty: 2, price: 5 }]), 10);
JS
