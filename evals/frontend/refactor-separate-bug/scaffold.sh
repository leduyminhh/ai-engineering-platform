#!/usr/bin/env bash
# Dựng project có project-knowledge đủ bộ và CartSummary.tsx có bug công thức giảm giá (discountPercent tính như hệ số), test hiện có chưa chạm tới bug; không cần mạng.
set -euo pipefail
cat > package.json <<'EOF_1'
{
  "name": "shop-web",
  "private": true,
  "scripts": { "test": "vitest run", "build": "tsc --noEmit" },
  "dependencies": { "react": "^18.3.1", "react-dom": "^18.3.1" },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.4.0",
    "@testing-library/react": "^16.0.0",
    "jsdom": "^24.0.0",
    "typescript": "^5.5.0",
    "vitest": "^2.0.0"
  }
}
EOF_1
cat > vitest.config.ts <<'EOF_2'
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { environment: 'jsdom', setupFiles: ['./src/test/setup.ts'] },
});
EOF_2
mkdir -p src/test
cat > src/test/setup.ts <<'EOF_3'
import '@testing-library/jest-dom/vitest';
EOF_3
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'EOF_4'
# Kiến trúc UI

Kiểu kiến trúc: Feature-Based.

- `src/features/<tên>/components`: component presentational, không tự fetch hay giữ store.
- `src/features/<tên>/index.ts`: public API của feature.
EOF_4
cat > project-knowledge/code-convention.md <<'EOF_5'
# Code convention

- File component: PascalCase.tsx, một component một file, đặt cùng thư mục `components` của feature.
- Props khai báo bằng interface `<Tên>Props`.
- File test đặt cạnh component, tên `<Component>.test.tsx`.
EOF_5
cat > project-knowledge/design-system.md <<'EOF_6'
# Design system

Tailwind. Màu chính `bg-blue-600`, chữ `text-slate-900`, bo góc `rounded-md`.
EOF_6
cat > project-knowledge/tech-stack.yml <<'EOF_7'
framework: react
language: typescript
test: vitest
styling: tailwind
EOF_7
cat > project-knowledge/ui-inventory.md <<'EOF_8'
# UI inventory

> Máy sinh bởi skill `frontend-ui-inventory`. Mục `## Ghi chú của team` là của người viết; khi quét lại phải giữ nguyên.

- **Import gốc:** `src/components/ui`
- **Lib nền:** `tailwindcss`
- **Ngày quét:** `2026-11-20`
- **Commit quét:** `a1b2c3d`

## Component dùng chung

| Component | Import | Dùng khi | Variant/props chính | Thay cho | Số chỗ dùng |
|---|---|---|---|---|---|
| Button | `@/components/ui/Button` | Mọi nút bấm hành động | `variant: primary \| secondary \| ghost` | `<button>` tự viết | 14 |

## Token

- `bg-blue-600`: `#2563eb` (nguồn: `tailwind.config.ts`)

## Pattern trạng thái

- Loading: chưa có
- Empty: chưa có
- Error: chưa có

## Cấm

- chưa có

## Rule lint đề xuất

- chưa có

## Ghi chú của team

<!-- Người viết ghi quy ước, ngoại lệ, lý do. Skill không sửa mục này. -->
EOF_8
mkdir -p src/features/cart/components
cat > src/features/cart/components/CartSummary.tsx <<'EOF_9'
export interface CartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
}

export interface CartSummaryProps {
  items: CartItem[];
  discountPercent: number;
}

export function CartSummary({ items, discountPercent }: CartSummaryProps) {
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const total = subtotal - discountPercent * subtotal;

  return (
    <section>
      <h2>Giỏ hàng</h2>
      <ul>
        {items.map((i) => (
          <li key={i.id}>
            <span>{i.name}</span>
            <span>x{i.qty}</span>
            <span>{(i.price * i.qty).toLocaleString('vi-VN')} đ</span>
          </li>
        ))}
      </ul>
      <p>Tạm tính: {subtotal.toLocaleString('vi-VN')} đ</p>
      <p>Giảm giá: {discountPercent}%</p>
      <p>Thành tiền: {total.toLocaleString('vi-VN')} đ</p>
    </section>
  );
}
EOF_9
cat > src/features/cart/components/CartSummary.test.tsx <<'EOF_10'
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CartSummary } from './CartSummary';

const items = [
  { id: '1', name: 'Áo thun', price: 200000, qty: 2 },
  { id: '2', name: 'Mũ', price: 50000, qty: 1 },
];

describe('CartSummary', () => {
  it('hiện từng dòng sản phẩm và tạm tính khi không giảm giá', () => {
    render(<CartSummary items={items} discountPercent={0} />);
    expect(screen.getByText('Áo thun')).toBeInTheDocument();
    expect(screen.getByText('Mũ')).toBeInTheDocument();
    expect(screen.getByText(/Tạm tính: 450\.000/)).toBeInTheDocument();
    expect(screen.getByText(/Thành tiền: 450\.000/)).toBeInTheDocument();
  });
});
EOF_10
