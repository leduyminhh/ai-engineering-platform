#!/usr/bin/env bash
# Dựng project React/Vite chưa khai lighthouse hay playwright, trang danh sách đơn hàng; không cần mạng.
set -euo pipefail
cat > package.json <<'EOF_1'
{
  "name": "shop-web",
  "private": true,
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview --port 4173"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.0",
    "typescript": "^5.5.0",
    "vite": "^5.4.0"
  }
}
EOF_1
cat > vite.config.ts <<'EOF_2'
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({ plugins: [react()] });
EOF_2
mkdir -p src
cat > src/main.tsx <<'EOF_3'
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { OrdersPage } from './pages/OrdersPage';

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <Routes>
      <Route path="/orders" element={<OrdersPage />} />
    </Routes>
  </BrowserRouter>,
);
EOF_3
mkdir -p src/pages
cat > src/pages/OrdersPage.tsx <<'EOF_4'
const orders = [
  { id: 'DH001', customer: 'An', total: 120000 },
  { id: 'DH002', customer: 'Bình', total: 340000 },
];

export function OrdersPage() {
  return (
    <table>
      <tbody>
        {orders.map((o) => (
          <tr key={o.id}>
            <td>{o.id}</td>
            <td>{o.customer}</td>
            <td>{o.total}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
EOF_4
