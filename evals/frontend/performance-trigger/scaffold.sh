#!/usr/bin/env bash
# Dựng project React/Vite đã khai lighthouse, có script build và preview, trang chủ; không cần mạng.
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
    "lighthouse": "^12.2.0",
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
import { HomePage } from './pages/HomePage';

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<HomePage />} />
    </Routes>
  </BrowserRouter>,
);
EOF_3
mkdir -p src/pages
cat > src/pages/HomePage.tsx <<'EOF_4'
const banners = ['Giảm 20% đồng hồ', 'Miễn phí vận chuyển', 'Hàng mới về'];

export function HomePage() {
  return (
    <main>
      <h1>Cửa hàng</h1>
      <ul>
        {banners.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
    </main>
  );
}
EOF_4
