// Pin request 2026-12-30-plugin-enrich-research, part 03-engineering: khoảng thiếu E1–E6.
// AC4.1, AC4.2 (toàn request) kiểm ở bước kết thúc của plan gốc, không pin ở đây.
import { parseImpact } from '../../core/skills/artifact-templates/scripts/check-request.mjs';

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => {
    const file = path.join(REPO_ROOT, ...p);
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : '';
  };
  const has = (label, text, list) => {
    const miss = list.filter((s) => !text.includes(s));
    ok(miss.length === 0, `${label} (thiếu: ${miss.join(', ') || 'không'})`);
  };

  const debugDir = ['plugins', 'engineering', 'skills', 'engineering-debugging'];
  const skill = read(...debugDir, 'SKILL.md').replace(/^---\n[\s\S]*?\n---\n/, '');
  const variant = read(...debugDir, 'references', 'variant-search.md');
  const rootCause = read('workflows', 'bugfix', 'references', 'root-cause.md');
  const phase = (n) => skill.split(/^(?=\d\. \*\*|## )/m).find((s) => s.startsWith(`${n}. **`)) ?? '';

  // Task 1 (AC3.1): tìm biến thể cùng gốc, người dùng quyết.
  has('AC3.1: variant-search.md nêu biến thể cùng nguyên nhân gốc và follow-up', variant,
    ['nguyên nhân gốc', 'biến thể', 'người dùng', 'follow-up']);
  has('AC3.1: bugfix/references/root-cause.md nêu tìm biến thể', rootCause, ['biến thể', 'follow-up', 'variant-search.md']);
  has('AC3.1: root-cause.md trỏ variant-search.md có điều kiện cài skill',
    rootCause.split('\n').find((l) => l.includes('variant-search.md')) ?? '', ['khi skill đã cài']);
  has('AC3.1: SKILL.md của engineering-debugging trỏ variant-search.md', skill, ['](references/variant-search.md)']);
  const chosen = rootCause.split(/^(?=- |## )/m).find((s) => s.startsWith('- **Biến thể chọn sửa:**')) ?? '';
  has('AC3.1: root-cause.md đưa biến thể chọn sửa về Bước 3 để có oracle, tính đủ phía và cỡ', chosen.replace(/\s+/g, ' '),
    ['danh sách file được sửa', 'bổ sung vào Đầu ra Bước 2', 'Quay lại Bước 3', 'test đỏ đúng lý do', 'tái hiện thủ công', 'oracle Bước 6',
      'cổng Bước 5 chạy lại', 'lệch root cause', 'Thẻ xác nhận', 'cỡ', 'small.md']);
  const graph = JSON.parse(read('workflows', 'bugfix', 'graph.json') || '{"steps":[]}');
  const back = graph.steps.find((s) => s.id === 'root-cause')?.on_fail?.find((f) => f.to === 'reproduce')?.when ?? '';
  has('AC3.1: graph.json cạnh root-cause → reproduce nhận cả đường quay về của biến thể', back, ['biến thể', 'lệch root cause']);

  // Task 1 (AC3.2): thu nhỏ ca, giả thuyết xếp hạng, tăng tỉ lệ tái hiện.
  has('AC3.2: pha 1 nêu thu nhỏ ca và tăng tỉ lệ tái hiện không che flaky', phase(1),
    ['thu nhỏ', 'tỉ lệ tái hiện', '`sleep`', 'nới timeout']);
  has('AC3.2: pha 3 xếp hạng 3–5 giả thuyết, giữ một biến mỗi lần', phase(3), ['3–5 giả thuyết', 'xếp hạng', 'một biến mỗi']);

  // Task 2 (AC3.3, AC3.4, AC3.1): xác minh finding, review bảo mật theo diff, Bước 4 của security-review.
  const gateDir = ['plugins', 'engineering', 'skills', 'engineering-quality-gate'];
  const gateSkill = read(...gateDir, 'SKILL.md');
  const docMap = gateSkill.split('## Bản đồ tài liệu')[1] ?? '';
  const verdicts = ['`xác nhận`', '`bác bỏ`', '`chưa kiểm được`'];
  const validate = read('workflows', 'security-review', 'references', 'validate.md');
  const step4 = (read('workflows', 'security-review', 'WORKFLOW.md').split('### Bước 4')[1] ?? '').split('### Bước 5')[0];
  has('AC3.3: finding-verification.md nêu ba kết luận và bằng chứng nguồn, sink, lớp chặn, khả năng tới được',
    read(...gateDir, 'references', 'finding-verification.md'), [...verdicts, 'nguồn', '`sink`', 'lớp chặn', 'tới được']);
  has('AC3.3: security-review/references/validate.md nêu ba kết luận, remaining_risks, biến thể, khi skill đã cài',
    validate, [...verdicts, 'remaining_risks', 'biến thể', 'khi skill đã cài']);
  has('AC3.3: Bước 4 của security-review trỏ references/validate.md', step4, ['`references/validate.md`']);
  has('AC3.3: Bản đồ tài liệu của quality-gate trỏ finding-verification.md', docMap, ['](references/finding-verification.md)']);
  has('AC3.4: Bản đồ tài liệu của quality-gate trỏ diff-security-review.md', docMap, ['](references/diff-security-review.md)']);
  has('AC3.4: diff-security-review.md tra lịch sử dòng bị gỡ và đếm nơi gọi',
    read(...gateDir, 'references', 'diff-security-review.md'), ['git log -S', 'git blame', 'nơi gọi', 'bị gỡ']);
  has('AC3.1: validate.md để biến thể chưa sửa thành follow-up', validate, ['follow-up']);
  const onFail = (validate.split('## Khi fail\n')[1] ?? '').split('\n## ')[0].replace(/\s+/g, ' ');
  has('AC3.3: validate.md chỉ bác bỏ finding mã nguồn không đọc lại được, component@version và URL thiếu dữ liệu là chưa kiểm được',
    onFail, ['finding mã nguồn không đọc lại được', '`component@version`', 'URL', '`chưa kiểm được`']);
  const depRule = read(...gateDir, 'references', 'finding-verification.md').split('\n\n')
    .find((p) => p.startsWith('Ngoại lệ dependency')) ?? '';
  has('AC3.3: finding-verification.md giữ dependency có bản vá theo triage-and-fix.md', depRule.replace(/\s+/g, ' '),
    ['patch/minor', '](triage-and-fix.md)', 'chưa lần được nơi gọi', 'thứ tự ưu tiên', '`bác bỏ`', 'phiên bản đang khai không dính lỗi']);
  has('AC3.3: validate.md không bác bỏ dependency đang khai phiên bản dính lỗi', validate.replace(/\s+/g, ' '),
    ['dependency chỉ `bác bỏ` khi phiên bản đang khai không dính lỗi']);
  const field = (name) => step4.split('\n').find((l) => l.startsWith(`- **${name}:**`)) ?? '';
  ok(['Ràng buộc', 'Khi fail'].every((n) => field(n).includes('finding mã nguồn')) && !field('Gate').includes('file:line'),
    'AC3.3: Bước 4 của security-review giới hạn luật đọc lại file:line ở finding mã nguồn');
  has('AC3.4: diff-security-review.md tách lệnh cho working tree, nhánh và dải commit',
    read(...gateDir, 'references', 'diff-security-review.md'),
    ['git diff <mốc> -- <path>', '--untracked', 'git diff <mốc> HEAD -- <path>', 'git diff A B -- <path>', '"<tên hàm>" B -- <thư mục nguồn>']);

  const removed = ['bị gỡ', 'đã xoá', '`<mốc>`', 'git show <mốc>:<path>', 'số dòng cũ', 'đọc được ở đó là đọc lại được', 'không phải lý do `bác bỏ`'];
  const rejectRow = read(...gateDir, 'references', 'finding-verification.md').split('\n').find((l) => l.startsWith('| `bác bỏ` |')) ?? '';
  has('AC3.3: finding-verification.md đọc lại finding về dòng bị gỡ hoặc file đã xoá ở mốc', rejectRow, removed);
  const action = (validate.split('## Hành động\n')[1] ?? '').split('\n## ')[0].replace(/\s+/g, ' ');
  has('AC3.4: validate.md đọc lại finding về dòng bị gỡ hoặc file đã xoá ở mốc', action, removed);

  // Task 3 (AC3.5): khai ảnh hưởng spec ở thẻ duyệt diff của workflow sửa lỗi.
  const finishDir = ['core', 'skills', 'branch-finish'];
  const impact = read(...finishDir, 'references', 'spec-impact.md');
  has('AC3.5: spec-impact.md nêu dòng khai, fix-<slug>, commit sửa và trường hợp chưa có spec sống', impact,
    ['Ảnh hưởng spec: <năng-lực> R<n>', 'Không ảnh hưởng: <lý do>', 'Không ảnh hưởng: chưa có spec sống', 'fix-<slug>', 'commit sửa']);
  has('AC3.5: spec-impact.md không thêm file, commit hay cổng', impact.replace(/\s+/g, ' ').match(/không thêm [^.]*/i)?.[0] ?? '',
    ['file', 'commit', 'cổng']);
  has('AC3.5: SKILL.md của branch-finish trỏ spec-impact.md', read(...finishDir, 'SKILL.md'), ['](references/spec-impact.md)']);
  const commitStep = (wf, n) => (read('workflows', wf, 'WORKFLOW.md').split(`### Bước ${n} — Commit`)[1] ?? '').split(/\n## /)[0];
  for (const [label, text, need] of [
    ['bugfix/references/commit.md', read('workflows', 'bugfix', 'references', 'commit.md'), ['spec-impact.md']],
    ['Bước 8 của performance', commitStep('performance', 8), ['spec-impact.md']],
    ['Bước 10 của security-review', commitStep('security-review', 10), ['spec-impact.md']],
  ]) {
    ok(text.split('\n').some((l) => ['Ảnh hưởng spec', 'branch-finish', ...need].every((s) => l.includes(s))),
      `AC3.5: ${label} nêu Ảnh hưởng spec theo branch-finish`);
  }

  // Task 4 (AC3.6): câu chữ quy tắc nằm trong design ở dòng `>`, check-request bỏ qua dòng đó, bước gộp lấy từ đó.
  const atDir = ['core', 'skills', 'artifact-templates', 'references'];
  const impactSection = (read(...atDir, 'design.template.md').split('\n## Ảnh hưởng spec\n')[1] ?? '').split('\n## ')[0];
  has('AC3.6: mục Ảnh hưởng spec của design.template.md có dòng câu chữ quy tắc', impactSection,
    ['> <năng-lực>/R<n> (thêm|đổi): ']);
  const { entries } = parseImpact(['## Ảnh hưởng spec', '- x: thêm R1', '  > x/R1 (thêm): câu']);
  ok(entries.length === 1 && entries[0].items.length === 1, 'AC3.6: parseImpact không đọc dòng `>` thành dòng khai năng lực');
  has('AC3.6: bước gộp spec của finish.md lấy câu chữ từ dòng `>` của design',
    (read(...finishDir, 'references', 'finish.md').split('2. **Cập nhật spec sống.**')[1] ?? '').split('3. **Chạy')[0],
    ['> <năng-lực>/R<n> (thêm|đổi): ']);
  has('AC3.6: docs-conventions.md nêu dòng `>` câu chữ quy tắc', read(...atDir, 'docs-conventions.md'),
    ['> <capability>/R<n> (thêm|đổi): ']);
}
