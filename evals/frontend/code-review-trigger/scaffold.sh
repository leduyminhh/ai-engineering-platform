#!/usr/bin/env bash
# Dựng project Feature-Based có component SubscribeForm mới thêm: thiếu a11y, chưa có test; không cần mạng.
set -euo pipefail
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'EOF_1'
# Kiến trúc UI

Kiểu kiến trúc: Feature-Based.

- `src/features/<tên>/components`: component presentational, không tự fetch.
- `src/features/<tên>/index.ts`: public API của feature.
- Feature không import ruột feature khác.
EOF_1
cat > project-knowledge/code-convention.md <<'EOF_2'
# Code convention

- File component: PascalCase.tsx, một component một file.
- File test đặt cạnh component, tên `<Component>.test.tsx`; mỗi component mới phải có test hành vi.
- Nút icon-only phải có `aria-label`; mọi input phải có label; thao tác bấm dùng `<button>`.
EOF_2
cat > project-knowledge/design-system.md <<'EOF_3'
# Design system

Tailwind. Màu chính `bg-blue-600`, chữ `text-slate-900`, bo góc `rounded-md`.
EOF_3
cat > package.json <<'EOF_4'
{
  "name": "shop-web",
  "private": true,
  "scripts": { "test": "vitest run" },
  "dependencies": { "react": "^18.3.1", "react-dom": "^18.3.1" },
  "devDependencies": { "typescript": "^5.5.0", "vitest": "^2.0.0" }
}
EOF_4
mkdir -p src/features/newsletter/components
cat > src/features/newsletter/components/SubscribeForm.tsx <<'EOF_5'
import { useState } from 'react';

export interface SubscribeFormProps {
  onSubmit: (email: string) => void;
}

export function SubscribeForm({ onSubmit }: SubscribeFormProps) {
  const [email, setEmail] = useState('');
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(email);
      }}
    >
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email của bạn"
      />
      <div className="rounded-md bg-blue-600 text-white" onClick={() => onSubmit(email)}>
        Đăng ký
      </div>
      <button type="button" onClick={() => setEmail('')}>
        <svg width="16" height="16" viewBox="0 0 16 16">
          <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" />
        </svg>
      </button>
    </form>
  );
}
EOF_5
cat > src/features/newsletter/index.ts <<'EOF_6'
export { SubscribeForm } from './components/SubscribeForm';
EOF_6
