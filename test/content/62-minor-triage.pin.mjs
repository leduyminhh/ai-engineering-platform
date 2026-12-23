// Pin request 2026-12-08-minor-triage: finish.md, minor-triage.md, design.template.md, nhãn W1–W29 và việc không còn W29 ở design cũ.
// Chỉ pin từ khoá và lệnh để sửa câu văn không làm test đỏ; AC2.1, AC3.1 kiểm ở contract 35, AC2.2 còn có review.test.mjs.

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8');
  const count = (t, needle) => t.split(needle).length - 1;

  const peDir = ['core', 'skills', 'plan-execution'];
  const finish = read('core', 'skills', 'branch-finish', 'references', 'finish.md');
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
    ['docs', 'architecture.md'],
    ['README.md'],
    ['README_VI.md'],
    ['core', 'skills', 'artifact-templates', 'references', 'docs-conventions.md'],
    ['core', 'skills', 'artifact-templates', 'SKILL.md'],
  ];
  // Dải cảnh báo mới nhất (W32 từ request branch-finish-superpowers-followups); nhãn cũ không còn ở file nào.
  const stale = scopeFiles.filter((p) => ['W1–W28', 'W1–W29', 'W1–W31'].some((old) => count(read(...p), old) > 0)).map((p) => p.join('/'));
  ok(stale.length === 0, `AC3.2: không còn dải cảnh báo cũ ở các file phạm vi (lệch: ${stale.join(', ') || 'không'})`);
  const missing = scopeFiles.filter((p) => count(read(...p), 'W1–W32') === 0).map((p) => p.join('/'));
  ok(missing.length === 0, `AC3.2: mọi file phạm vi ghi "W1–W32" (thiếu: ${missing.join(', ') || 'không'})`);
  ok(read('core', 'skills', 'artifact-templates', 'references', 'docs-conventions.md').includes('W29')
    && read('core', 'skills', 'artifact-templates', 'references', 'template-index.md').includes('W29'),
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

  ok(!read('cli', 'lib', 'review.mjs').includes('đã sửa'),
    'AC2.2: cli/lib/review.mjs không còn chuỗi "đã sửa" (grep -c ra 0)');
}
