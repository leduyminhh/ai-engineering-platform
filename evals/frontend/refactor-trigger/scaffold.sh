#!/usr/bin/env bash
# Dựng project Vitest + Testing Library có project-knowledge đủ bộ và OrderList.tsx lớn, đã có test; không cần mạng.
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
    "@testing-library/user-event": "^14.5.0",
    "jsdom": "^24.0.0",
    "typescript": "^5.5.0",
    "vitest": "^2.0.0"
  }
}
EOF_1
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'EOF_2'
# Kiến trúc UI

Kiểu kiến trúc: Feature-Based.

- `src/features/<tên>/components`: component presentational, không tự fetch hay giữ store.
- `src/features/<tên>/index.ts`: public API của feature.
- Feature không import ruột feature khác.
EOF_2
cat > project-knowledge/code-convention.md <<'EOF_3'
# Code convention

- File component: PascalCase.tsx, một component một file, đặt cùng thư mục `components` của feature.
- Props khai báo bằng interface `<Tên>Props`.
- File test đặt cạnh component, tên `<Component>.test.tsx`.
EOF_3
cat > project-knowledge/design-system.md <<'EOF_4'
# Design system

Tailwind. Màu chính `bg-blue-600`, chữ `text-slate-900`, bo góc `rounded-md`.
EOF_4
cat > project-knowledge/tech-stack.yml <<'EOF_5'
framework: react
language: typescript
test: vitest
styling: tailwind
EOF_5
cat > project-knowledge/ui-inventory.md <<'EOF_6'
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
EOF_6
cat > vitest.config.ts <<'EOF_7'
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { environment: 'jsdom', setupFiles: ['./src/test/setup.ts'] },
});
EOF_7
mkdir -p src/test
cat > src/test/setup.ts <<'EOF_8'
import '@testing-library/jest-dom/vitest';
EOF_8
mkdir -p src/features/orders/components
cat > src/features/orders/components/OrderList.tsx <<'EOF_9'
import { useState } from 'react';

export interface Order {
  id: string;
  customer: string;
  total: number;
  status: 'pending' | 'paid' | 'cancelled';
}

export interface OrderListProps {
  orders: Order[];
  onSelect?: (id: string) => void;
}

export function OrderList({ orders, onSelect }: OrderListProps) {
  const [status, setStatus] = useState<'all' | Order['status']>('all');
  const [keyword, setKeyword] = useState('');

  const visible = orders.filter(
    (o) =>
      (status === 'all' || o.status === status) &&
      o.customer.toLowerCase().includes(keyword.trim().toLowerCase()),
  );
  const sum = visible.reduce((acc, o) => acc + o.total, 0);

  return (
    <section>
      <div>
        <label htmlFor="order-keyword">Tìm khách hàng</label>
        <input
          id="order-keyword"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <label htmlFor="order-status">Trạng thái</label>
        <select
          id="order-status"
          value={status}
          onChange={(e) => setStatus(e.target.value as 'all' | Order['status'])}
        >
          <option value="all">Tất cả</option>
          <option value="pending">Chờ xử lý</option>
          <option value="paid">Đã thanh toán</option>
          <option value="cancelled">Đã huỷ</option>
        </select>
      </div>
      {visible.length === 0 ? (
        <p>Không có đơn hàng phù hợp.</p>
      ) : (
        <ul>
          {visible.map((o) => (
            <li key={o.id}>
              <button type="button" onClick={() => onSelect?.(o.id)}>
                <span>{o.customer}</span>
                <span>{o.total.toLocaleString('vi-VN')} đ</span>
                <span>
                  {o.status === 'pending' ? 'Chờ xử lý' : o.status === 'paid' ? 'Đã thanh toán' : 'Đã huỷ'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p>Tổng: {sum.toLocaleString('vi-VN')} đ</p>
    </section>
  );
}
EOF_9
cat > src/features/orders/components/OrderList.test.tsx <<'EOF_10'
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { OrderList, type Order } from './OrderList';

const orders: Order[] = [
  { id: '1', customer: 'An', total: 100000, status: 'paid' },
  { id: '2', customer: 'Bình', total: 50000, status: 'pending' },
];

describe('OrderList', () => {
  it('lọc theo trạng thái và cập nhật tổng', async () => {
    render(<OrderList orders={orders} />);
    await userEvent.selectOptions(screen.getByLabelText('Trạng thái'), 'paid');
    expect(screen.getByText('An')).toBeInTheDocument();
    expect(screen.queryByText('Bình')).not.toBeInTheDocument();
    expect(screen.getByText(/Tổng: 100\.000/)).toBeInTheDocument();
  });

  it('gọi onSelect khi bấm một đơn', async () => {
    const onSelect = vi.fn();
    render(<OrderList orders={orders} onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: /Bình/ }));
    expect(onSelect).toHaveBeenCalledWith('2');
  });
});
EOF_10
