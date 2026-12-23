// Pin: docs/requests/2026-12-22-branch-finish-superpowers-followups part 05 — không commit nhầm lên nhánh protected.
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (rel) => fs.readFileSync(path.join(REPO_ROOT, ...rel.split('/')), 'utf8').replace(/\r\n/g, '\n');

  // AC5.1: chuẩn bị ở nhánh protected thì sang feature/<slug> trước lần sửa đầu, không hỏi.
  for (const file of ['startup-details.md', 'inline.md']) {
    const line = read(`core/skills/plan-execution/references/${file}`).split('\n').find((l) => l.includes('git switch -c feature/<slug>')) ?? '';
    const missing = ['`main`', '`master`', '`dev`', '`develop`', 'git switch feature/<slug>', 'trước lần sửa đầu', 'không hỏi', 'git từ chối thì dừng'].filter((s) => !line.includes(s));
    ok(missing.length === 0, `AC5.1: ${file} tạo feature/<slug> trước lần sửa đầu (thiếu: ${missing.join(', ') || 'không'})`);
  }
}
