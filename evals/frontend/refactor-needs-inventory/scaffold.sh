#!/usr/bin/env bash
# Dựng project có project-knowledge và ProfileCard.tsx lớn nhưng cố ý KHÔNG có ui-inventory.md; không cần mạng.
set -euo pipefail
cat > package.json <<'EOF_1'
{
  "name": "shop-web",
  "private": true,
  "scripts": { "test": "vitest run", "build": "tsc --noEmit" },
  "dependencies": { "react": "^18.3.1", "react-dom": "^18.3.1" },
  "devDependencies": { "typescript": "^5.5.0", "vitest": "^2.0.0" }
}
EOF_1
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'EOF_2'
# Kiến trúc UI

Kiểu kiến trúc: Feature-Based.

- `src/features/<tên>/components`: component presentational, không tự fetch hay giữ store.
- `src/features/<tên>/index.ts`: public API của feature.
EOF_2
cat > project-knowledge/code-convention.md <<'EOF_3'
# Code convention

- File component: PascalCase.tsx, một component một file.
- Props khai báo bằng interface `<Tên>Props`.
EOF_3
cat > project-knowledge/design-system.md <<'EOF_4'
# Design system

Tailwind. Màu chính `bg-blue-600`, chữ `text-slate-900`, bo góc `rounded-md`.
EOF_4
cat > project-knowledge/tech-stack.yml <<'EOF_5'
framework: react
language: typescript
test: vitest
styling: tailwind
EOF_5
mkdir -p src/features/profile/components
cat > src/features/profile/components/ProfileCard.tsx <<'EOF_6'
export interface ProfileCardProps {
  name: string;
  email: string;
  avatarUrl?: string;
  badges: string[];
  onEdit: () => void;
}

export function ProfileCard({ name, email, avatarUrl, badges, onEdit }: ProfileCardProps) {
  return (
    <article className="rounded-md border p-4">
      <header className="flex items-center gap-3">
        {avatarUrl ? (
          <img src={avatarUrl} alt={name} className="h-12 w-12 rounded-full" />
        ) : (
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white">
            {name.charAt(0).toUpperCase()}
          </div>
        )}
        <div>
          <h2 className="text-slate-900">{name}</h2>
          <p className="text-sm text-slate-900">{email}</p>
        </div>
      </header>
      <ul className="mt-3 flex gap-2">
        {badges.map((b) => (
          <li key={b} className="rounded-md bg-blue-600 px-2 text-xs text-white">
            {b}
          </li>
        ))}
      </ul>
      <button type="button" className="mt-3 rounded-md bg-blue-600 px-3 py-1 text-white" onClick={onEdit}>
        Chỉnh sửa
      </button>
    </article>
  );
}
EOF_6
