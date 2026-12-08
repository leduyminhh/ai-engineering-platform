// Pin: docs/requests/2026-12-08-minor-triage, Task 2 — bước phân loại minor ở finish.md, reference minor-triage.md, template design.
// Chỉ pin từ khoá và lệnh, không pin câu văn. AC kiểm ở nơi khác: AC2.x (35-artifact-templates.contract, review.test), AC3.2, AC4.1.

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
  ok(!finish.includes('hỏi mục nào thành follow-up') && count(finish, 'Minor đã phân loại') >= 2,
    'AC1.2: finish.md không còn câu hỏi từng minor và nêu "Minor đã phân loại" ở bước 1 lẫn bước 7');
  ok(['Mục lục', 'bỏ:', 'sửa ngay', 'gộp follow-up', '78'].every((k) => triage.includes(k)),
    'AC1.3: minor-triage.md có Mục lục, ba kết quả (bỏ:, sửa ngay, gộp follow-up) và số liệu gốc 78');
  ok(template.includes('## Minor còn mở') && template.includes('## Minor đã phân loại'),
    'AC1.4: design.template.md có hai mục Minor còn mở và Minor đã phân loại');
}
