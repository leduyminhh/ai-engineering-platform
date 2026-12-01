#!/usr/bin/env bash
# Dựng project có mã nhưng component nằm trong từng feature, KHÔNG có src/components, src/shared/ui, src/ui hay packages/ui*, không có project-knowledge; không cần mạng.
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
mkdir -p src
cat > src/main.tsx <<'EOF_3'
import { createRoot } from 'react-dom/client';
import { OrderTable } from './features/orders/components/OrderTable';

createRoot(document.getElementById('root')!).render(<OrderTable rows={[]} />);
EOF_3
mkdir -p src/features/orders/components
cat > src/features/orders/components/OrderTable.tsx <<'EOF_4'
export function OrderTable({ rows }: { rows: { id: string; total: number }[] }) {
  return (
    <table>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            <td>{r.id}</td>
            <td>{r.total}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
EOF_4
mkdir -p src/features/auth/components
cat > src/features/auth/components/LoginForm.tsx <<'EOF_5'
import { Button } from '@mui/material';

export function LoginForm() {
  return (
    <form>
      <input name="email" type="email" />
      <Button type="submit">Đăng nhập</Button>
    </form>
  );
}
EOF_5
