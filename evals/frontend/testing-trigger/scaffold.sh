#!/usr/bin/env bash
# Dựng project Vitest + Testing Library + msw và một component presentational OrderList chưa có test; không cần mạng.
set -euo pipefail
cat > package.json <<'EOF_1'
{
  "name": "shop-web",
  "private": true,
  "scripts": {
    "test": "vitest run"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.4.0",
    "@testing-library/react": "^16.0.0",
    "@testing-library/user-event": "^14.5.0",
    "jsdom": "^24.0.0",
    "msw": "^2.3.0",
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

Kiểu kiến trúc: Feature-Based. Component presentational ở `src/features/<tên>/components`, không tự fetch.
EOF_4
mkdir -p project-knowledge
cat > project-knowledge/code-convention.md <<'EOF_5'
# Code convention

- File test đặt cạnh component, tên `<Component>.test.tsx`.
- Mô tả describe/it viết tiếng Việt có dấu.
EOF_5
mkdir -p src/features/orders/components
cat > src/features/orders/components/OrderList.tsx <<'EOF_6'
export interface Order {
  id: string;
  customer: string;
  total: number;
}

export interface OrderListProps {
  orders: Order[];
  isLoading?: boolean;
  error?: string;
  onSelect?: (id: string) => void;
}

export function OrderList({ orders, isLoading = false, error, onSelect }: OrderListProps) {
  if (isLoading) return <p role="status">Đang tải đơn hàng...</p>;
  if (error) return <p role="alert">{error}</p>;
  if (orders.length === 0) return <p>Chưa có đơn hàng nào.</p>;
  return (
    <ul>
      {orders.map((order) => (
        <li key={order.id}>
          <button type="button" onClick={() => onSelect?.(order.id)}>
            {order.customer} - {order.total}
          </button>
        </li>
      ))}
    </ul>
  );
}
EOF_6
