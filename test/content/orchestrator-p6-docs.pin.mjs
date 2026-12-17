// Pin: docs/requests/2026-12-08-orchestrator-mode-followup, part 05 — tài liệu nêu cảnh báo P6 và dòng **Chờ:** của task chờ artifact (AC6.1).
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8');
  const planStructure = read('plugins', 'engineering', 'skills', 'engineering-plan-writing', 'references', 'plan-structure.md');
  ok(/P6/.test(planStructure) && planStructure.includes('**Chờ:**'), 'AC6.1: plan-structure.md nêu P6 và dòng **Chờ:**');
  ok(/P6/.test(read('core', 'skills', 'artifact-templates', 'SKILL.md')), 'AC6.1: artifact-templates/SKILL.md nêu P6 trong danh sách cảnh báo của check-partition');
  ok(/P6/.test(read('CLAUDE.md') + read('docs', 'architecture.md')), 'AC6.1: CLAUDE.md nêu P6 trong danh sách cảnh báo của check-partition');
}
