// Pin tài liệu: việc frontend kéo theo (docs/requests/2026-12-22-fe-consumer-planning).
// Khoá chữ quy tắc phía gọi API và việc phát sinh ngoài plan; không chạy quy trình.
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const flat = (...rel) => fs.readFileSync(path.join(REPO_ROOT, ...rel), 'utf8').replace(/\s+/g, ' ');
  const planWriting = ['plugins', 'engineering', 'skills', 'engineering-plan-writing', 'references'];
  const execution = ['core', 'skills', 'plan-execution', 'references'];
  const has = (name, text, phrases) => {
    for (const phrase of phrases) ok(text.includes(phrase), `${name}: thiếu "${phrase}"`);
  };

  has('AC1.1 spec-structure.md', flat('plugins', 'engineering', 'skills', 'engineering-spec-writing', 'references', 'spec-structure.md'), [
    '## Phía gọi bị ảnh hưởng',
    'contract API, route, quyền hoặc hình dạng response',
    'không đoán "không sửa"',
    'mục này nằm trong `requirement.md`',
  ]);
  has('AC1.2 plan-structure.md', flat(...planWriting, 'plan-structure.md'), [
    'Mỗi dòng `sửa` trong `## Phía gọi bị ảnh hưởng`',
    'Phía gọi ở repo khác thì mỗi repo một part',
    'có cột `Repo`',
  ]);
  has('AC1.3 self-review.md', flat(...planWriting, 'self-review.md'), ['mỗi dòng `sửa` phải có task hoặc part']);
  has('AC2 task-loop.md', flat(...execution, 'task-loop.md'), [
    '## Việc phát sinh ngoài plan',
    'không giao `general-purpose` cho việc đó',
    'thêm task, ghi `Ruling:`, không hỏi',
    'không thêm task, đi thẻ G3',
    'hỏi người dùng một lần trước khi thêm part hay tạo nhánh ở repo đó',
  ]);
  has('AC2.1 task-loop-review.md', flat(...execution, 'task-loop-review.md'), ['thuộc phía khác (backend/frontend) hoặc repo khác thì không mở rộng']);
}
