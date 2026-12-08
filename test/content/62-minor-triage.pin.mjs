// Pin: docs/requests/2026-12-08-minor-triage — AC1.1–AC1.4 (Task 2): finish.md, reference minor-triage.md, design.template.md.
// Task 3 thêm AC3.2 và Task 4 thêm AC4.1 vào file này. AC2.1, AC2.2, AC3.1 kiểm ở test/contract/35-artifact-templates.contract.mjs và test/review.test.mjs.
// Chỉ pin từ khoá và lệnh, không pin câu văn.

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8');
  const count = (t, needle) => t.split(needle).length - 1;

  const peDir = ['core', 'skills', 'plan-execution'];
  const finish = read(...peDir, 'references', 'finish.md');
  const triage = read(...peDir, 'references', 'minor-triage.md');
  const template = read('core', 'skills', 'artifact-templates', 'references', 'design.template.md');

  ok(finish.includes('Minor đã phân loại') && finish.includes('minor-triage.md'),
    'AC1.1: finish.md nêu "Minor đã phân loại" và trỏ minor-triage.md');
  ok(finish.includes('tối đa 10') && finish.includes('minor-triage.md'),
    'AC1.1: finish.md nêu trần 10 mục sửa ngay và trỏ minor-triage.md');
  ok(!finish.includes('hỏi mục nào thành follow-up') && count(finish, 'Minor đã phân loại') >= 2,
    'AC1.2: finish.md không còn câu hỏi từng minor và nêu "Minor đã phân loại" ở bước 1 lẫn bước 7');
  ok(['Mục lục', 'bỏ:', 'sửa ngay', 'gộp follow-up', '78/34/25/19'].every((k) => triage.includes(k)),
    'AC1.3: minor-triage.md có Mục lục, ba kết quả (bỏ:, sửa ngay, gộp follow-up) và số liệu gốc 78/34/25/19');
  ok(template.includes('## Minor còn mở') && template.includes('## Minor đã phân loại'),
    'AC1.4: design.template.md có hai mục Minor còn mở và Minor đã phân loại');

  const scopeFiles = [
    ['CLAUDE.md'],
    ['README.md'],
    ['README_VI.md'],
    ['core', 'skills', 'artifact-templates', 'references', 'docs-conventions.md'],
    ['core', 'skills', 'artifact-templates', 'SKILL.md'],
  ];
  const stale = scopeFiles.filter((p) => count(read(...p), 'W1–W28') > 0).map((p) => p.join('/'));
  ok(stale.length === 0, `AC3.2: không còn "W1–W28" ở các file phạm vi (lệch: ${stale.join(', ') || 'không'})`);
  const missing = scopeFiles.filter((p) => count(read(...p), 'W1–W29') === 0).map((p) => p.join('/'));
  ok(missing.length === 0, `AC3.2: mọi file phạm vi ghi "W1–W29" (thiếu: ${missing.join(', ') || 'không'})`);
  ok(read('core', 'skills', 'artifact-templates', 'references', 'docs-conventions.md').includes('W29')
    && read('core', 'skills', 'artifact-templates', 'SKILL.md').includes('W29'),
    'AC3.2: docs-conventions.md và artifact-templates/SKILL.md mô tả W29');

  {
    const { pathToFileURL } = await import('node:url');
    const { spawnSync } = await import('node:child_process');
    const script = path.join(REPO_ROOT, 'core', 'skills', 'artifact-templates', 'scripts', 'check-request.mjs');
    const { openMinors } = await import(pathToFileURL(script).href);
    const reqs = path.join(REPO_ROOT, 'docs', 'requests');
    const closed = [
      ['2026-12-07-request-closure-hygiene', '(đã sửa ffe64dbb)'],
      ['2026-12-08-project-quality-bar-setup', '(đã sửa 28f38734)'],
    ];
    const cleared = closed.every(([d, hash]) => {
      const design = read('docs', 'requests', d, 'design.md');
      return openMinors(design).length === 0
        && /^## Minor còn mở\s*$/m.test(design) && design.includes(hash);
    });
    const w29 = fs.readdirSync(reqs)
      .filter((d) => /^\d{4}-\d{2}-\d{2}-/.test(d) && d.slice(0, 10) >= '2026-12-07')
      .filter((d) => spawnSync(process.execPath, [script, path.join(reqs, d)], { encoding: 'utf8' }).stdout.includes('[W29]'));
    ok(cleared && w29.length === 0,
      `AC4.1: hai design cũ còn heading "## Minor còn mở", đúng hash đã sửa và openMinors rỗng; mọi thư mục request từ 2026-12-07 trở đi không có [W29] (còn: ${w29.join(', ') || 'không'})`);
  }
}
