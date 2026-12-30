// Pin tài liệu: việc frontend kéo theo (docs/requests/2026-12-22-fe-consumer-planning).
// Khoá nguyên câu (cả điều kiện lẫn hành động) của quy tắc phía gọi API và việc phát sinh ngoài plan.
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const flat = (...rel) => fs.readFileSync(path.join(REPO_ROOT, ...rel), 'utf8').replace(/\s+/g, ' ');
  const planWriting = ['plugins', 'engineering', 'skills', 'engineering-plan-writing', 'references'];
  const execution = ['core', 'skills', 'plan-execution', 'references'];
  const has = (name, text, phrases) => {
    for (const phrase of phrases) ok(text.includes(phrase), `${name}: thiếu "${phrase}"`);
  };

  has('AC1.1 spec-structure.md', flat('plugins', 'engineering', 'skills', 'engineering-spec-writing', 'references', 'spec-structure.md'), [
    'mục `## Phía gọi bị ảnh hưởng`, bắt buộc khi thay đổi đụng contract API, route, quyền hoặc hình dạng response mà phía khác đang gọi',
    'Mỗi phía gọi một dòng `- <repo hoặc thư mục>: sửa — <việc>` hoặc `- <repo hoặc thư mục>: không sửa — <lý do>`.',
    'Phía gọi không đọc được thì hỏi người dùng, không đoán "không sửa".',
    'Cỡ "thay đổi nhỏ" không có `design.md` thì mục này nằm trong `requirement.md`; phải sửa repo khác thì nâng lên cỡ dự án.',
  ]);
  has('AC1.2 plan-structure.md', flat(...planWriting, 'plan-structure.md'), [
    'Mỗi dòng `sửa` trong `## Phía gọi bị ảnh hưởng` của `design.md` (hoặc `requirement.md`) có ít nhất một task: `FE-INT` hoặc `FE-UI` khi phía gọi là frontend, `BE` khi là backend.',
    'Phía gọi ở repo khác thì mỗi repo một part: `design.md` khai `## Bảng part` có cột `Repo`',
  ]);
  has('AC1.3 self-review.md', flat(...planWriting, 'self-review.md'), ['mỗi dòng `sửa` phải có task hoặc part; thiếu thì bổ sung trước khi trình G2.']);
  has('AC2 task-loop-unplanned.md', flat(...execution, 'task-loop-unplanned.md'), [
    'Đang chạy request mà phải sửa code không task nào phủ (gồm phía gọi API như frontend), và không thuộc trường hợp mở rộng `**Files:**` cho file cùng phía trong cùng repo',
    'Xét theo thứ tự, dừng ở dòng đầu khớp:',
    'Còn lại (cùng repo hoặc repo đã có part), khi việc đó',
    'Trong part, worker hay phiên part không tự thêm task',
    'Repo đã có part mà không part chưa `merged` nào giữ phía đó: phiên gốc thêm part mới cho repo đó vào `## Bảng part` kèm `parts/<nn>-<part-slug>/plan.md`, khai Phụ thuộc vào part làm phát sinh việc, ghi `Ruling:`.',
    '`<n>` là số kế sau task id lớn nhất đang có (tính cả task id ở mục "Cỡ thay đổi nhỏ" của `startup-details.md` và các task đã thêm)',
    'ghi rõ `**TDD:**` theo dòng `Kiểm thử:` và Kind',
    'truyền đường dẫn file `requirement.md` (không phải thư mục request) cho `task-brief.mjs`, `ledger.mjs`, `review-package.mjs`.',
    'thêm `### Task <n>` có `**Kind:**` và `**Files:**` (đủ trường như mẫu task của plan) vào `plan.md`, rồi chạy vòng task theo cách chạy hiện hành.',
    'Không sửa ngoài vòng task và không giao `general-purpose` cho việc đó; người làm vẫn theo [kinds.md](kinds.md).',
    '`design.md` hay `requirement.md` ghi `không sửa` mà thực tế phải sửa: giả định đã duyệt bị bác (loại dừng 6), hỏi người dùng.',
    'Thêm hay đổi hành vi ngoài AC: không thêm task, đi thẻ G3 theo `task-loop-review.md`.',
    'Ở repo khác chưa có part: thuộc loại dừng "tác động ngoài repo", hỏi người dùng một lần trước khi thêm part hay tạo nhánh ở repo đó.',
    'khi việc đó nằm trong AC đã duyệt, hoặc cần để phía gọi giữ hành vi khi thay đổi contract đó đã có trong AC hay design đã duyệt: thêm task, ghi `Ruling:`, không hỏi.',
    'không tự thêm task: trả `blocked` kèm `questions[]`; phiên gốc ghi task vào plan của part giữ repo và phía đó rồi giao lại.',
    'ghi task dưới `## Task phát sinh` ở cuối `requirement.md`',
  ]);
  has('AC2 task-loop.md', flat(...execution, 'task-loop.md'), [
    'File thuộc phía khác (backend/frontend) hay repo khác, hoặc nằm ngoài hai loại nhưng phải sửa để phía gọi giữ hành vi: theo mục "Việc phát sinh ngoài plan".',
  ]);
  has('AC2 inline.md', flat(...execution, 'inline.md'), [
    'File thuộc phía khác (backend/frontend) hay repo khác, hoặc ngoài hai loại mở rộng nhưng phải sửa để phía gọi giữ hành vi, không dùng `Ruling:` để bỏ qua: theo mục "Việc phát sinh ngoài plan" của `task-loop.md`.',
  ]);
  has('AC2 task-loop-review.md', flat(...execution, 'task-loop-review.md'), [
    'File thuộc phía khác (backend/frontend) hoặc repo khác thì không mở rộng: thành task mới theo mục "Việc phát sinh ngoài plan" của `task-loop.md`, cũng như file ngoài hai loại đó nhưng phải sửa để phía gọi giữ hành vi.',
  ]);
}
