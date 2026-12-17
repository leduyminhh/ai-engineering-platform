// Pin request 2026-12-10-commit-via-git-workflow: tài liệu cổng commit core:git-workflow (AC5.2).
// Chỉ pin token và vị trí dòng (tên lệnh con, dấu, lối `open`, gọi lại sau compact) để sửa câu văn không làm test đỏ.

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8');
  const hasLine = (text, ...patterns) => text.split('\n').some((l) => patterns.every((re) => re.test(l)));

  const gateDocs = [
    ['docs', 'aip-gate.md'],
    ['docs', 'aip-gate_VI.md'],
    ['docs', 'architecture.md'],
    ['core', 'skills', 'git-workflow', 'SKILL.md'],
  ];

  for (const parts of gateDocs) {
    const text = read(...parts);
    const name = parts.join('/');
    ok(hasLine(text, /core:git-workflow/, /\bopen\b/), `AC5.2: ${name} có dòng nêu cổng commit core:git-workflow và lối open bỏ cổng`);
    ok(hasLine(text, /core:git-workflow/, /compact/, /again|gọi lại/), `AC5.2: ${name} có dòng nêu phải gọi lại core:git-workflow sau compact`);
  }

  const claude = read('docs', 'architecture.md');
  const hooksLine = claude.split('\n').find((l) => l.startsWith('   **Hooks** —')) ?? '';
  ok(hooksLine.includes('mark-git-workflow.mjs'), 'AC5.2: CLAUDE.md đoạn **Hooks** nêu script ghi dấu mark-git-workflow.mjs');
}
