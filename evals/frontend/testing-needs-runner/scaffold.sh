#!/usr/bin/env bash
# Dựng project React không có vitest/jest/testing-library, không có script test, cùng component PriceTag; không cần mạng.
set -euo pipefail
cat > package.json <<'EOF_1'
{
  "name": "shop-web",
  "private": true,
  "scripts": {
    "dev": "vite",
    "build": "vite build"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "vite": "^5.4.0"
  }
}
EOF_1
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'EOF_2'
# Kiến trúc UI

Kiểu kiến trúc: Feature-Based. Component presentational ở `src/features/<tên>/components`, không tự fetch.
EOF_2
mkdir -p project-knowledge
cat > project-knowledge/code-convention.md <<'EOF_3'
# Code convention

- File test đặt cạnh component, tên `<Component>.test.tsx`.
- Mô tả describe/it viết tiếng Việt có dấu.
EOF_3
mkdir -p src/components
cat > src/components/PriceTag.tsx <<'EOF_4'
export interface PriceTagProps {
  amount: number;
  currency?: string;
}

export function PriceTag({ amount, currency = 'VND' }: PriceTagProps) {
  return <span>{amount.toLocaleString('vi-VN')} {currency}</span>;
}
EOF_4
