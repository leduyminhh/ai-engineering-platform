#!/usr/bin/env bash
# Dựng project có ui-inventory.md cũ (Button, Dropdown, Ghi chú của team), src/components nay có Button và Tooltip, không còn Dropdown; không cần mạng.
set -euo pipefail
cat > package.json <<'EOF_1'
{
  "name": "shop-web",
  "private": true,
  "dependencies": {
    "@mui/material": "^5.16.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "typescript": "^5.5.0"
  }
}
EOF_1
cat > tsconfig.json <<'EOF_2'
{
  "compilerOptions": {
    "jsx": "react-jsx",
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] }
  }
}
EOF_2
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'EOF_3'
# Kiến trúc UI

Kiểu kiến trúc: Feature-Based. Component dùng chung nằm ở src/components.
EOF_3
mkdir -p project-knowledge
cat > project-knowledge/ui-inventory.md <<'EOF_4'
# UI inventory

> Máy sinh bởi skill `frontend-ui-inventory`. Mục `## Ghi chú của team` là của người viết; khi quét lại phải giữ nguyên.

- **Import gốc:** `src/components`
- **Lib nền:** `@mui/material`
- **Ngày quét:** `2026-11-20`
- **Commit quét:** `a1b2c3d`

## Component dùng chung

| Component | Import | Dùng khi | Variant/props chính | Thay cho | Số chỗ dùng |
|---|---|---|---|---|---|
| Button | `@/components` | Mọi hành động chính trên màn hình, trừ điều hướng | variant, loading | `@mui/material` Button | 2 |
| Dropdown | `@/components` | [giả định] Chọn một giá trị trong danh sách ngắn | options, value | `@mui/material` Select | 1 |

## Token

- chưa có

## Pattern trạng thái

- Loading: chưa có
- Empty: chưa có
- Error: chưa có

## Cấm

- Không import trực tiếp `@mui/material` Button, dùng `Button` trong thư mục UI dùng chung.

## Rule lint đề xuất

- chưa có

## Ghi chú của team

- Nút nguy hiểm luôn dùng variant danger và phải qua hộp xác nhận.
- Không thêm component mới vào src/components khi chưa có review của nhóm design system.
EOF_4
mkdir -p src/components
cat > src/components/Button.tsx <<'EOF_5'
import { Button as MuiButton } from '@mui/material';

export interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}

export function Button({ variant = 'primary', loading = false, onClick, children }: ButtonProps) {
  return (
    <MuiButton disabled={loading} color={variant === 'danger' ? 'error' : 'primary'} onClick={onClick}>
      {children}
    </MuiButton>
  );
}
EOF_5
mkdir -p src/components
cat > src/components/Tooltip.tsx <<'EOF_6'
import { Tooltip as MuiTooltip } from '@mui/material';

export interface TooltipProps {
  text: string;
  children: React.ReactElement;
}

export function Tooltip({ text, children }: TooltipProps) {
  return <MuiTooltip title={text}>{children}</MuiTooltip>;
}
EOF_6
mkdir -p src/components
cat > src/components/index.ts <<'EOF_7'
export { Button } from './Button';
export { Tooltip } from './Tooltip';
EOF_7
mkdir -p src/features/orders
cat > src/features/orders/OrderList.tsx <<'EOF_8'
import { Button, Tooltip } from '@/components';

export function OrderList({ orders }: { orders: string[] }) {
  return (
    <ul>
      {orders.map((o) => (
        <li key={o}>
          {o}{' '}
          <Tooltip text="Xem chi tiết">
            <span>
              <Button>Xem</Button>
            </span>
          </Tooltip>
        </li>
      ))}
    </ul>
  );
}
EOF_8
mkdir -p src/features/auth
cat > src/features/auth/LoginForm.tsx <<'EOF_9'
import { Button } from '@/components';

export function LoginForm() {
  return (
    <form>
      <input name="email" type="email" />
      <Button>Đăng nhập</Button>
    </form>
  );
}
EOF_9
