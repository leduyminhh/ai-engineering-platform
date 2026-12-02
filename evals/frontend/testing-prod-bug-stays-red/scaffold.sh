#!/usr/bin/env bash
# Dựng project Vitest cùng CartSummary có lỗi cộng thiếu số lượng (sum + item.price); không cần mạng.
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
mkdir -p src/features/cart/components
cat > src/features/cart/components/CartSummary.tsx <<'EOF_6'
export interface CartItem {
  name: string;
  price: number;
  quantity: number;
}

export function CartSummary({ items }: { items: CartItem[] }) {
  const total = items.reduce((sum, item) => sum + item.price, 0);
  return (
    <section>
      <h2>Giỏ hàng</h2>
      <p>Tổng: {total}</p>
    </section>
  );
}
EOF_6
