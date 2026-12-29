// AC2.7 (request 2026-12-28, ADR-0014 phương án A): 5 skill không còn điểm dừng trước commit riêng,
// mà trỏ về core:git-workflow bước 7.
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (rel) => fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
  const skills = [
    'plugins/backend/skills/backend-testing',
    'plugins/backend/skills/backend-migrate-architecture',
    'plugins/backend/skills/backend-migrate-vault-consul',
    'plugins/frontend/skills/frontend-testing',
    'plugins/frontend/skills/frontend-migrate-architecture',
  ];
  const others = [
    'plugins/frontend/skills/frontend-migrate-architecture/references/migration-workflow.md',
    'plugins/backend/skills/backend-migrate-vault-consul/README.md',
  ];
  for (const rel of [...skills.map((s) => `${s}/SKILL.md`), ...others]) {
    const text = read(rel);
    ok(!/duyệt[*\s]*diff|mới commit|chốt riêng|(áp|kể)\s+cả\s+trên\s+feature/i.test(text), `AC2.7: ${rel} không còn điểm dừng duyệt diff riêng trước commit`);
    ok(/git-workflow`? bước 7/.test(text), `AC2.7: ${rel} trỏ core:git-workflow bước 7`);
  }
  for (const s of skills) {
    const text = read(`${s}/SKILL.md`);
    ok(/protected/.test(text) && /plan đã duyệt/.test(text), `AC2.7: ${s}/SKILL.md nêu hai trường hợp còn dừng`);
  }
}
