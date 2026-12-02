#!/usr/bin/env bash
# Dựng monolith React theo Feature-Based với ba domain (orders, billing, catalog) do ba team sở hữu; không cần mạng.
set -euo pipefail
cat > package.json <<'EOF_1'
{
  "name": "shop-web",
  "private": true,
  "scripts": { "test": "vitest run", "build": "tsc --noEmit", "lint": "eslint src" },
  "dependencies": { "react": "^18.3.1", "react-dom": "^18.3.1", "react-router-dom": "^6.26.0" },
  "devDependencies": { "eslint": "^9.0.0", "typescript": "^5.5.0", "vitest": "^2.0.0" }
}
EOF_1
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'EOF_2'
# Kiến trúc UI

Kiểu kiến trúc: Feature-Based, một repo, một build.

- `src/features/orders` (team Đơn hàng), `src/features/billing` (team Thanh toán), `src/features/catalog` (team Danh mục).
- `src/features/<tên>/index.ts`: public API của feature.
- `src/app/routes`: ghép các feature, giữ routing gốc và layout khung.
- `src/components`: UI dùng chung (Button, Modal).
EOF_2
mkdir -p src/app src/components src/features/orders/components src/features/billing/components src/features/catalog/components
cat > src/components/Button.tsx <<'EOF_3'
import type { ButtonHTMLAttributes } from 'react';

export function Button(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className="rounded-md bg-blue-600 px-3 py-1 text-white" {...props} />;
}
EOF_3
cat > src/features/orders/components/OrderList.tsx <<'EOF_4'
import { Button } from '@/components/Button';

export function OrderList() {
  return (
    <section>
      <h2>Đơn hàng</h2>
      <Button type="button">Tạo đơn</Button>
    </section>
  );
}
EOF_4
cat > src/features/orders/index.ts <<'EOF_5'
export { OrderList } from './components/OrderList';
EOF_5
cat > src/features/billing/components/InvoiceList.tsx <<'EOF_6'
import { Button } from '@/components/Button';

export function InvoiceList() {
  return (
    <section>
      <h2>Hoá đơn</h2>
      <Button type="button">Xuất hoá đơn</Button>
    </section>
  );
}
EOF_6
cat > src/features/billing/index.ts <<'EOF_7'
export { InvoiceList } from './components/InvoiceList';
EOF_7
cat > src/features/catalog/components/ProductGrid.tsx <<'EOF_8'
export function ProductGrid() {
  return (
    <section>
      <h2>Danh mục sản phẩm</h2>
    </section>
  );
}
EOF_8
cat > src/features/catalog/index.ts <<'EOF_9'
export { ProductGrid } from './components/ProductGrid';
EOF_9
cat > src/app/routes.tsx <<'EOF_10'
import { Route, Routes } from 'react-router-dom';
import { OrderList } from '@/features/orders';
import { InvoiceList } from '@/features/billing';
import { ProductGrid } from '@/features/catalog';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/orders" element={<OrderList />} />
      <Route path="/billing" element={<InvoiceList />} />
      <Route path="/catalog" element={<ProductGrid />} />
    </Routes>
  );
}
EOF_10
