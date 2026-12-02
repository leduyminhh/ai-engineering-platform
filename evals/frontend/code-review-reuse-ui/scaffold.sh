#!/usr/bin/env bash
# Dựng project có ui-inventory.md (Button dùng chung, cấm import MUI) và CheckoutActions.tsx tự dựng nút; không cần mạng.
set -euo pipefail
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'EOF_1'
# Kiến trúc UI

Kiểu kiến trúc: Feature-Based.

- `src/features/<tên>/components`: component presentational, không tự fetch.
- `src/components/ui`: component dùng chung toàn app.
EOF_1
cat > project-knowledge/code-convention.md <<'EOF_2'
# Code convention

- File component: PascalCase.tsx, một component một file.
- Props khai báo bằng interface `<Tên>Props`.
EOF_2
cat > project-knowledge/design-system.md <<'EOF_3'
# Design system

Tailwind + shadcn/ui. Màu chính `bg-blue-600`, chữ `text-slate-900`, bo góc `rounded-md`.
EOF_3
cat > project-knowledge/ui-inventory.md <<'EOF_4'
# UI inventory

> Máy sinh bởi skill `frontend-ui-inventory`. Mục `## Ghi chú của team` là của người viết; khi quét lại phải giữ nguyên.

- **Import gốc:** `src/components/ui`
- **Lib nền:** `tailwindcss, @radix-ui/react-dialog`
- **Ngày quét:** `2026-11-20`
- **Commit quét:** `a1b2c3d`

## Component dùng chung

| Component | Import | Dùng khi | Variant/props chính | Thay cho | Số chỗ dùng |
|---|---|---|---|---|---|
| Button | `@/components/ui/Button` | Mọi nút bấm hành động | `variant: primary \| secondary \| ghost`, `loading`, `disabled` | `<button className="...bg-blue-600...">` tự viết | 14 |

## Token

- `bg-blue-600`: `#2563eb` (nguồn: `tailwind.config.ts`)
- `rounded-md`: `6px` (nguồn: `tailwind.config.ts`)

## Pattern trạng thái

- Loading: `Button loading`
- Empty: chưa có
- Error: chưa có

## Cấm

- Không import trực tiếp package `@mui/material`, dùng component trong `src/components/ui`.

## Rule lint đề xuất

- chưa có

## Ghi chú của team

<!-- Người viết ghi quy ước, ngoại lệ, lý do. Skill không sửa mục này. -->
EOF_4
cat > package.json <<'EOF_5'
{
  "name": "shop-web",
  "private": true,
  "dependencies": { "react": "^18.3.1", "react-dom": "^18.3.1" },
  "devDependencies": { "typescript": "^5.5.0", "tailwindcss": "^3.4.0" }
}
EOF_5
mkdir -p src/components/ui
cat > src/components/ui/Button.tsx <<'EOF_6'
import type { ButtonHTMLAttributes } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  loading?: boolean;
}

export function Button({ variant = 'primary', loading = false, disabled, children, ...rest }: ButtonProps) {
  const tone = variant === 'primary' ? 'bg-blue-600 text-white' : 'bg-white text-slate-900';
  return (
    <button className={`rounded-md px-4 py-2 ${tone}`} disabled={disabled || loading} {...rest}>
      {loading ? 'Đang xử lý...' : children}
    </button>
  );
}
EOF_6
mkdir -p src/features/checkout/components
cat > src/features/checkout/components/CheckoutActions.tsx <<'EOF_7'
import { Tooltip } from '@mui/material';

export interface CheckoutActionsProps {
  submitting: boolean;
  onPay: () => void;
  onCancel: () => void;
}

export function CheckoutActions({ submitting, onPay, onCancel }: CheckoutActionsProps) {
  return (
    <div className="flex gap-2">
      <button
        type="button"
        className="rounded-md bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
        disabled={submitting}
        onClick={onPay}
      >
        {submitting ? 'Đang xử lý...' : 'Thanh toán'}
      </button>
      <Tooltip title="Quay lại giỏ hàng">
        <button type="button" onClick={onCancel}>
          Huỷ
        </button>
      </Tooltip>
    </div>
  );
}
EOF_7
