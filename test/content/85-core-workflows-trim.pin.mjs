// Pin: docs/requests/2026-12-29-core-workflows-trim (P3e) — mục chuyển file, trần cỡ và năm điểm học.
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (rel) => (fs.existsSync(path.join(REPO_ROOT, rel)) ? fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8').replace(/\r\n/g, '\n') : '');
  const headings = (text) => [...text.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
  const markdownUnder = (rel) => fs.readdirSync(path.join(REPO_ROOT, rel), { recursive: true })
    .map((f) => `${rel}/${String(f).replace(/\\/g, '/')}`).filter((f) => f.endsWith('.md'));
  const PE = 'core/skills/plan-execution';

  // AC1.1, AC1.2: contract tách theo người đọc
  const principles = read('core/principles/workflow-output-contract.md');
  const supervisor = read(`${PE}/references/output-contract.md`);
  const MOVED = ['Kiểm đầu ra worker', 'Kiểm bằng script', 'Báo cáo giữa phiên (aip-report)', 'Retry có ngưỡng',
    'Vòng sửa của vòng task', 'Re-review có phạm vi', 'Result contract'];
  for (const h of MOVED) {
    ok(headings(supervisor).includes(h) && !headings(principles).includes(h), `AC1.2: mục "${h}" nằm ở output-contract.md, không còn ở principles`);
  }
  ok(principles.length > 0 && principles.length <= 9000, `AC1.1: phần contract trong principles ≤ 9.000 ký tự (đang ${principles.length})`);
  ok(principles.includes('references/output-contract.md'), 'AC1.2: principles trỏ sang phần của session chính');
  ok(read(`${PE}/SKILL.md`).includes('references/output-contract.md'), 'AC1.2: SKILL.md của plan-execution nêu output-contract.md');
  const stale = ['core', 'plugins', 'workflows'].flatMap(markdownUnder).filter((f) => read(f).split('\n')
    .some((l) => l.includes('core:principles') && MOVED.some((h) => l.includes(h))));
  ok(stale.length === 0, `AC1.2: không file nào nêu mục đã chuyển kèm core:principles (${stale.join(', ')})`);
}
