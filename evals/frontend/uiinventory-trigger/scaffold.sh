#!/usr/bin/env bash
# Dựng project React có src/components (Button, Modal, EmptyState bọc MUI), vài feature import qua @/components và một chỗ import thẳng MUI; không có ui-inventory.md; không cần mạng.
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
mkdir -p src/components
cat > src/components/Button.tsx <<'EOF_3'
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
EOF_3
mkdir -p src/components
cat > src/components/Modal.tsx <<'EOF_4'
import { Dialog } from '@mui/material';

export interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function Modal({ open, title, onClose, children }: ModalProps) {
  return (
    <Dialog open={open} onClose={onClose} aria-label={title}>
      {children}
    </Dialog>
  );
}
EOF_4
mkdir -p src/components
cat > src/components/EmptyState.tsx <<'EOF_5'
export interface EmptyStateProps {
  message: string;
  action?: React.ReactNode;
}

export function EmptyState({ message, action }: EmptyStateProps) {
  return (
    <div role="status">
      <p>{message}</p>
      {action}
    </div>
  );
}
EOF_5
mkdir -p src/components
cat > src/components/index.ts <<'EOF_6'
export { Button } from './Button';
export { Modal } from './Modal';
export { EmptyState } from './EmptyState';
EOF_6
mkdir -p src/features/orders
cat > src/features/orders/OrderList.tsx <<'EOF_7'
import { Button, EmptyState } from '@/components';

export function OrderList({ orders }: { orders: string[] }) {
  if (orders.length === 0) return <EmptyState message="Chưa có đơn hàng" />;
  return (
    <ul>
      {orders.map((o) => (
        <li key={o}>
          {o} <Button>Xem</Button>
        </li>
      ))}
    </ul>
  );
}
EOF_7
mkdir -p src/features/orders
cat > src/features/orders/OrderActions.tsx <<'EOF_8'
import { useState } from 'react';
import { Button, Modal } from '@/components';

export function OrderActions() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>Huỷ đơn</Button>
      <Modal open={open} title="Huỷ đơn" onClose={() => setOpen(false)}>
        <p>Bạn chắc chắn huỷ đơn này?</p>
      </Modal>
    </>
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
      <input name="password" type="password" />
      <Button>Đăng nhập</Button>
    </form>
  );
}
EOF_9
mkdir -p src/features/profile
cat > src/features/profile/ProfileCard.tsx <<'EOF_10'
import { Chip, Dialog } from '@mui/material';

export function ProfileCard({ name, open }: { name: string; open: boolean }) {
  return (
    <section>
      <Chip label={name} />
      <Dialog open={open}>
        <p>Chỉnh sửa hồ sơ</p>
      </Dialog>
    </section>
  );
}
EOF_10
