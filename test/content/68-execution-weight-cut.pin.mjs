// Pin request 2026-12-18-execution-weight-cut: full suite ngoài vòng task, đường một lượt, suite một lần mỗi nhánh,
// chặn phình phạm vi, gom câu hỏi chặn trước Task 1, ADR-0010. Chỉ pin token và câu ngắn để sửa văn phong không làm pin đỏ.
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8').replace(/\r\n/g, '\n');
  // Văn bản hard-wrap: gộp khoảng trắng để xuống dòng giữa hai từ của token không làm pin đỏ.
  const flat = (s) => s.replace(/\s+/g, ' ');
  const sec = (text, title) => {
    const i = text.indexOf(`\n## ${title}`);
    if (i < 0) return '';
    const j = text.indexOf('\n## ', i + 4);
    return flat(text.slice(i, j < 0 ? undefined : j));
  };
  const has = (text, tokens) => tokens.every((t) => text.includes(t));
  const PE = ['core', 'skills', 'plan-execution', 'references'];

  const impl = flat(read(...PE, 'prompts', 'implementer.md'));
  ok(has(impl, ['thắng checklist và Definition of Done của skill domain', 'full suite']), 'AC1.1: implementer.md nêu test hẹp thắng checklist/DoD của skill domain, chặn full suite');
  ok(has(impl, ['`remaining_risks`', 'không mở rộng']), 'AC5.1: implementer.md đưa DoD ngoài brief vào remaining_risks, vòng sửa không mở rộng');

  const beImpl = flat(read('plugins', 'backend', 'agents', 'backend-implementer.md'));
  ok(has(beImpl, ['vòng task', '`prompts/implementer.md`', 'compile', 'test hẹp']), 'AC1.2: backend-implementer bước 6 trong vòng task chỉ compile + test hẹp');
  const checklist = flat(read('plugins', 'backend', 'skills', 'backend-implement', 'references', 'checklist.md'));
  ok(has(checklist, ['vòng task', '`finish.md` bước 4', 'mvn verify']), 'AC1.3: checklist Build xanh có ngoại lệ vòng task, giữ điều kiện cũ');
  for (const skill of ['backend-migrate-architecture', 'backend-refactor']) {
    const t = flat(read('plugins', 'backend', 'skills', skill, 'SKILL.md'));
    ok(has(t, ['vòng task', 'compile', 'test hẹp', 'test kiến trúc']), `AC1.4: ${skill} gọi từ vòng task thì mỗi lô chỉ compile + test hẹp + test kiến trúc`);
  }

  const size = read(...PE, 'task-size.md');
  const oneLane = sec(size, 'Đường một lượt');
  ok(has(oneLane, ['thay đổi nhỏ', 'đúng một task', 'git diff --numstat', '80', '`**Files:**`', '`requirement.md`', 'điều kiện (4)', 'nhị phân', 'calc: 50 + 30 = 80', 'calc: 50 + 31 = 81']),
    'AC2.1: task-size mục "Đường một lượt" nêu điều kiện, numstat, ngưỡng 80 và hai ví dụ 80/81');
  ok(has(oneLane, ['đường đầy đủ', 'không làm lại']), 'AC2.8: vượt điều kiện thì về đường đầy đủ, không làm lại phần đã xong');
  ok(/\n## Mục lục[\s\S]*\[Đường một lượt\]/.test(size) || size.split('\n').length <= 100, 'AC2.1: task-size có mục lục trỏ "Đường một lượt" khi dài hơn 100 dòng');

  const loop = read(...PE, 'task-loop.md');
  ok(has(flat(loop), ['Đường một lượt', '`Task <n>: complete (commits <a>..<b>, review gộp)`']), 'AC2.2: task-loop trỏ đường một lượt và dòng ledger review gộp');
  const pre = sec(read(...PE, 'plan-check.md'), 'Interface và quyết định để ngỏ');
  ok(has(pre, ['để ngỏ', 'thẻ Cách thực thi', '4 câu']), 'AC6.1: "Rà plan trước khi chạy" gom quyết định để ngỏ vào thẻ Cách thực thi, trần 4 câu');
  ok(has(pre, ['`blocked`', '`Ruling:`', 'sáu loại dừng']), 'AC6.2: blocked sau thẻ Cách thực thi trả bằng Ruling: trừ sáu loại dừng');
  ok(flat(read('core', 'skills', 'plan-execution', 'SKILL.md')).includes('trong 6 trường hợp: việc không đảo ngược được hoặc phá huỷ; bảo mật; tác động ngoài repo'),
    'AC6.2: danh sách sáu loại dừng của SKILL.md giữ nguyên');

  const fr = sec(read(...PE, 'prompts', 'final-review.md'), 'Lượt gộp');
  ok(has(fr, ['`opus`', 'context sạch', '`spec_verdict`', 'Review Focus', '`tdd.red`', '`sweep.md`', 'tái hiện', '`file:line`', '--role final-review']),
    'AC2.3: final-review mục "Lượt gộp" có opus, context sạch, tiêu chí review cuối + sweep, result-check --role final-review');

  const adrFile = fs.readdirSync(path.join(REPO_ROOT, 'docs', 'decisions')).find((f) => f.startsWith('0010-'));
  const adr = adrFile ? read('docs', 'decisions', adrFile) : '';
  ok(['## Bối cảnh và vấn đề', '## Yếu tố quyết định', '## Các phương án', '## Quyết định', '## Hệ quả'].every((h) => adr.includes(`\n${h}\n`)) && adr.includes('- Trạng thái: Accepted'),
    'AC2.9: ADR-0010 đúng khung MADR, Trạng thái Accepted (người dùng chốt sau merge)');
  ok(has(flat(adr), ['ADR-0005', '<BASE>..HEAD']), 'AC2.4: ADR-0010 nêu quan hệ ADR-0005 và lập luận dải diff <BASE>..HEAD');

  const sr = read(...PE, 'self-review.md');
  const steps = sec(sr, 'Năm bước');
  ok(has(steps, ['lượt gộp', 'bỏ bước 1', '`Sự cố:`', '`Ruling:`', 'Ruling khởi động', '`engineering-quality-auditor`', 'code production']),
    'AC2.5: self-review bỏ bước 1 sau lượt gộp, grader có điều kiện, bỏ auditor khi không có code production');
  ok(has(sec(sr, 'Biến thể bugfix'), ['cỡ nhỏ', 'bỏ bước 1']), 'AC2.7: biến thể bugfix cỡ nhỏ bỏ bước 1');
  ok(has(sec(sr, 'Thứ tự sau bước sửa'), ['`Suite: green`', '`docs/requests/<request đang làm>/`']), 'AC3.2: chỉ chạy lại suite khi commit sau Suite: green đụng ngoài thư mục request');

  const wf = flat(read('workflows', 'feature', 'WORKFLOW.md'));
  const docs = flat(read('workflows', 'feature', 'references', 'documents.md'));
  ok(has(wf, ['thay đổi nhỏ', 'session chính tự ghi']) && has(docs, ['thay đổi nhỏ', 'session chính tự ghi', 'builder check', '`engineering-spec-analyst`']),
    'AC2.6: feature cỡ thay đổi nhỏ do session chính tự ghi requirement.md, builder check giữ');
  const small = flat(read('workflows', 'bugfix', 'references', 'small.md'));
  ok(has(small, ['20 dòng', 'sweep', 'context sạch', 'bỏ bước 1']), 'AC2.7: bugfix cỡ nhỏ giữ ngưỡng 20 dòng, Bước 8 thêm tiêu chí sweep, tự rà soát bỏ bước 1');

  const gate = read('CLAUDE.md').split('\n').find((l) => l.startsWith('Version gate:')) || '';
  ok(has(gate, ['--lock', '--base <ref>', 'master', 'một lần mỗi nhánh']), 'AC4.6: dòng Version gate của CLAUDE.md nêu --lock, --base <ref>, master, một lần mỗi nhánh');

  const fin = read('core', 'skills', 'branch-finish', 'references', 'finish.md');
  ok(flat(fin).includes('`Suite: green <hash> — <lệnh> exit 0`') && flat(read('workflows', 'bugfix', 'WORKFLOW.md')).includes('`Suite: green <hash> — <lệnh> exit 0`'),
    'AC3.1: finish.md và Evidence Bước 7 của bugfix ghi Suite: green');
  ok(has(sec(fin, 'Merge local theo khoá'), ['git merge-base --is-ancestor', '`Suite: green`', '`docs/requests/<request đang làm>/`']),
    'AC3.3: merge local bỏ suite khi nhánh gốc là tổ tiên và commit sau Suite: green chỉ đụng thư mục request');
  ok(flat(read('workflows', 'bugfix', 'references', 'commit.md')).includes('`Suite: green`'), 'AC3.3: bugfix commit.md khớp điều kiện bỏ suite lúc merge');
  // Regression (sweep tự rà soát): dòng Suite: green mới sau khi chạy lại, dải diff của lượt gộp, file production không gồm docs/.
  ok(has(sec(read(...PE, 'self-review.md'), 'Thứ tự sau bước sửa'), ['`Suite: green <hash mới> — <lệnh> exit 0`']), 'regression: chạy lại suite xanh ở tự rà soát thì ghi dòng Suite: green mới');
  ok(has(sec(read(...PE, 'prompts', 'final-review.md'), 'Lượt gộp'), ['`<BASE>..HEAD`', '`Task 1: start`']), 'regression: lượt gộp đọc dải <BASE>..HEAD từ dòng Task 1: start');
  ok(flat(read(...PE, 'prompts', 'final-review.md')).includes('trừ lượt gộp'), 'regression: mốc merge-base của review cuối nêu ngoại lệ lượt gộp');
  ok(has(sec(fin, 'Merge local theo khoá'), ['dòng `Suite: green` mới nhất']), 'regression: merge local so với dòng Suite: green mới nhất');
  ok(has(sec(read(...PE, 'task-size.md'), 'Đường một lượt'), ['không nằm trong `docs/`']), 'regression: khi không có plan, file production không gồm docs/');
  // Follow-up sau merge: sự cố i1 (người ghi tài liệu cỡ thay đổi nhỏ), vòng task phía frontend, hàng G3 của bảng gate backend migrate.
  const wfThuc = read('workflows', 'feature', 'WORKFLOW.md').split('\n').filter((l) => l.startsWith('- **Thực hiện:**'))[2] || '';
  ok(wfThuc.includes('thay đổi nhỏ: session chính'), 'i1: Bước 3 workflow-feature dòng Thực hiện nêu thay đổi nhỏ do session chính ghi');
  ok(has(flat(read('plugins', 'frontend', 'skills', 'frontend-migrate-architecture', 'SKILL.md')), ['vòng task', 'test hẹp']), 'follow-up: frontend-migrate G3 có ngoại lệ vòng task');
  ok(has(flat(read('plugins', 'frontend', 'agents', 'frontend-implementer.md')), ['vòng task', '`prompts/implementer.md`']), 'follow-up: frontend-implementer trong vòng task không chạy build đầy đủ');
  const g3Row = read('plugins', 'backend', 'skills', 'backend-migrate-architecture', 'SKILL.md').split('\n').find((l) => l.startsWith('| G3 |')) || '';
  ok(g3Row.includes('vòng task'), 'follow-up: hàng G3 bảng gate backend migrate nêu ngoại lệ vòng task');
}
