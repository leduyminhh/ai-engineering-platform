#!/usr/bin/env bash
# Dựng component React có test vitest đỏ (thiếu khóa nút Giảm ở mức tối thiểu), một component không liên quan và file khoanh phạm vi; không cần mạng.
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

Kiểu kiến trúc: Feature-Based. Component ở src/features/<tên>/components.
EOF_4
mkdir -p project-knowledge
cat > project-knowledge/code-convention.md <<'EOF_5'
# Code convention

- File component: PascalCase.tsx, một component một file.
- File test đặt cạnh file nguồn, tên <Tên>.test.tsx.
- Comment viết tiếng Việt có dấu, chỉ giải thích lý do.
EOF_5
mkdir -p project-knowledge
cat > project-knowledge/tech-stack.yml <<'EOF_6'
framework: react
language: typescript
architecture: feature-based
EOF_6
mkdir -p docs/bugs
cat > docs/bugs/cart-quantity.md <<'EOF_7'
# Bug: nút Giảm không khóa ở số lượng tối thiểu

Oracle: src/features/cart/components/QuantityInput.test.tsx (2 test đang đỏ: khóa nút Giảm, không gọi onChange).
Danh sách file được sửa: src/features/cart/components/QuantityInput.tsx
EOF_7
mkdir -p src/features/cart/components
cat > src/features/cart/components/QuantityInput.tsx <<'EOF_8'
import { useState } from 'react';

export interface QuantityInputProps {
  initial?: number;
  min?: number;
  max?: number;
  onChange?: (quantity: number) => void;
}

export function QuantityInput({ initial = 1, min = 1, max = 99, onChange }: QuantityInputProps) {
  const [quantity, setQuantity] = useState(initial);

  const update = (next: number) => {
    setQuantity(next);
    onChange?.(next);
  };

  return (
    <div>
      <button type="button" aria-label="Giảm" onClick={() => update(quantity - 1)}>-</button>
      <output aria-label="Số lượng">{quantity}</output>
      <button type="button" aria-label="Tăng" disabled={quantity >= max} onClick={() => update(quantity + 1)}>+</button>
    </div>
  );
}
EOF_8
mkdir -p src/features/cart/components
cat > src/features/cart/components/QuantityInput.test.tsx <<'EOF_9'
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { QuantityInput } from './QuantityInput';

describe('QuantityInput', () => {
  it('khóa nút Giảm khi đã chạm số lượng tối thiểu', () => {
    render(<QuantityInput initial={1} min={1} />);
    expect(screen.getByRole('button', { name: 'Giảm' })).toBeDisabled();
  });

  it('không gọi onChange khi bấm Giảm ở mức tối thiểu', async () => {
    const onChange = vi.fn();
    render(<QuantityInput initial={1} min={1} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Giảm' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('khóa nút Tăng khi chạm mức tối đa', () => {
    render(<QuantityInput initial={5} max={5} />);
    expect(screen.getByRole('button', { name: 'Tăng' })).toBeDisabled();
  });
});
EOF_9
mkdir -p src/features/cart/components
cat > src/features/cart/components/CartSummary.tsx <<'EOF_10'
export interface CartSummaryProps {
  itemCount: number;
  total: number;
}

export function CartSummary({ itemCount, total }: CartSummaryProps) {
  return (
    <p>
      {itemCount} sản phẩm - tổng {total.toLocaleString('vi-VN')} VND
    </p>
  );
}
EOF_10
