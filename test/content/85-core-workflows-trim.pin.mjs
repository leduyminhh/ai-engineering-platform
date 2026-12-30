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

  // AC2.1, AC5.1: task-loop gọn lại, rà plan đối chiếu giả định với code
  const loop = read(`${PE}/references/task-loop.md`);
  ok(loop.length > 0 && loop.length <= 19500, `AC2.1: task-loop.md ≤ 19.500 ký tự (đang ${loop.length})`);
  ok(read(`${PE}/references/task-loop-unplanned.md`).includes('Xét theo thứ tự, dừng ở dòng đầu khớp'), 'AC2.1: việc phát sinh ngoài plan có chỗ mới');
  const check = read(`${PE}/references/plan-check.md`);
  ok(['file:dòng', 'khớp', 'lệch', 'Tự áp', 'Quay về design', 'Hỏi người dùng'].every((t) => check.includes(t)),
    'AC5.1: plan-check.md đối chiếu giả định với file:dòng và xếp ba nhóm');
  ok(check.includes('hỏi riêng một lần trước') && check.includes('`questions[]`'), 'AC5.1: không có thẻ thì vẫn hỏi người dùng, part trả questions[]');

  // AC2.1: phần nhiều repo sang file riêng
  const BF = 'core/skills/branch-finish';
  for (const [rel, max, moved, title, skill] of [
    [`${PE}/references/orchestrator.md`, 15000, `${PE}/references/orchestrator-multirepo.md`, 'Đa repo', `${PE}/SKILL.md`],
    [`${BF}/references/finish.md`, 17500, `${BF}/references/finish-multirepo.md`, 'Nhiều repo', `${BF}/SKILL.md`],
  ]) {
    const source = read(rel);
    const name = moved.split('/').pop();
    ok(source.length > 0 && source.length <= max, `AC2.1: ${rel.split('/').pop()} ≤ ${max} ký tự (đang ${source.length})`);
    ok(headings(source).includes(title) && source.includes(`(${name})`), `AC2.1: mục "${title}" còn heading và trỏ ${name}`);
    ok(headings(read(moved)).includes(title) && read(moved).length > 1000, `AC2.1: thân mục "${title}" nằm ở ${name}`);
    ok(read(skill).includes(`references/${name}`), `AC2.1: SKILL.md nêu ${name}`);
  }
  // Luật part chỉ kiểm chứng nằm trong file nhiều repo nhưng áp cả cho request một repo.
  ok(read(`${PE}/references/orchestrator.md`).split('\n').some((l) => l.includes('(orchestrator-multirepo.md)') && l.includes('`verify`')),
    'AC2.1: next là verify thì cũng đọc orchestrator-multirepo.md');

  // AC4.1: references của workflow-feature trỏ về plan-execution, không chép lại
  const featureRefs = ['task-loop', 'error-matrix', 'checkpoints'].map((f) => read(`workflows/feature/references/${f}.md`));
  const total = featureRefs.reduce((n, t) => n + t.length, 0);
  ok(featureRefs.every((t) => t.length > 0) && total <= 17500, `AC4.1: ba reference của workflow-feature ≤ 17.500 ký tự (đang ${total})`);
  ok(featureRefs[0].includes('`plan-execution`'), 'AC4.1: task-loop.md của workflow-feature trỏ skill plan-execution');
  ok(featureRefs[1].split('\n').some((l) => l.startsWith('| Việc rõ và nhỏ') && l.includes('báo người dùng')), 'AC4.1: bảng lỗi giữ luật việc rõ và nhỏ thì báo người dùng');

  // AC3.1, AC3.2: performance và security-review kết thúc bằng branch-finish, trên nhánh riêng
  for (const [wf, step, branch] of [['performance', 8, 'refactor/<slug>'], ['security-review', 10, 'fix/<slug>']]) {
    const text = read(`workflows/${wf}/WORKFLOW.md`);
    const requires = (text.match(/^requires: "([^"]*)"/m)?.[1] ?? '').split(',');
    ok(['core/git-workflow', 'core/branch-finish', 'core/plan-execution'].every((r) => requires.includes(r)), `AC3.1: ${wf} requires git-workflow, branch-finish, plan-execution`);
    const body = (text.split(`### Bước ${step} — Commit`)[1] ?? '').split(/\n## /)[0];
    const action = body.split('\n').find((l) => l.startsWith('- **Hành động:**')) ?? '';
    const suite = action.indexOf('full suite');
    ok(suite > 0 && suite < action.indexOf('`branch-finish`') && /Thực hiện:\*\*.*`git-workflow`.*`branch-finish`/.test(body),
      `AC3.1: ${wf} commit qua git-workflow, chạy full suite rồi mới gọi branch-finish`);
    const node = JSON.parse(read(`workflows/${wf}/graph.json`) || '{"nodes":[]}');
    const commit = (node.nodes ?? node.steps ?? []).find((n) => n.id === 'commit');
    ok(['git-workflow', 'branch-finish'].every((s) => commit?.run?.skills?.includes(s)), `AC3.1: ${wf}/graph.json bước commit có cả hai skill`);
    ok(text.includes(`\`${branch}\``) && text.includes('nhánh protected'), `AC3.2: ${wf} tạo nhánh ${branch} khi đang ở nhánh protected`);
    const prereq = (text.split('## Điều kiện tiên quyết')[1] ?? '').split(/\n## /)[0];
    ok(prereq.includes('`core/branch-finish`'), `AC3.1: ${wf} điều kiện tiên quyết nêu branch-finish`);
  }

  // AC5.2: bảng kiểm chứng trước G3
  const verification = read(`${BF}/references/verification.md`);
  ok(/\| AC \| Code \| Test \|/.test(verification), 'AC5.2: verification.md có bảng AC → code → test');
  ok(headings(verification).includes('Phần không kiểm được'), 'AC5.2: verification.md có mục phần không kiểm được');
  ok(verification.includes('**Đạt:**') && verification.includes('**Đạt có điều kiện:**'), 'AC5.2: verification.md có hai kết luận');
  const g3 = read(`${BF}/references/finish.md`).split('\n').find((l) => l.startsWith('7. **G3.**')) ?? '';
  ok(g3.includes('verification.md'), 'AC5.2: bước trình G3 của finish.md trỏ verification.md');
  ok(read(`${BF}/SKILL.md`).includes('references/verification.md'), 'AC5.2: SKILL.md của branch-finish nêu verification.md');
  const afterCommit = read(`${BF}/SKILL.md`).split('- **Kết thúc sau bugfix**')[1]?.split('- **Dọn**')[0] ?? '';
  ok(afterCommit.includes('verification.md'), 'AC5.2: chế độ sau bugfix cũng kèm bảng kiểm chứng');
  ok(verification.includes('không ghi file trước khi người dùng chọn'), 'AC5.2: bảng không làm bẩn cây trước khi merge');
  ok(headings(read('core/skills/artifact-templates/references/design.template.md')).includes('Kiểm chứng'), 'AC5.2: design.template.md có mục Kiểm chứng');

  // AC5.3: lệnh khớp 0 file không phải bằng chứng xanh
  ok(read(`${PE}/references/quality-bar-setup.md`).includes('0 file không tính là xanh'), 'AC5.3: quality-bar-setup.md nêu lệnh khớp 0 file không tính là xanh');

  // AC5.4: template báo cáo lỗi
  const bugfix = read('core/skills/artifact-templates/references/bugfix.template.md');
  const BUG_PARTS = ['Hiện tượng', 'Tái hiện', 'Nguyên nhân gốc', 'Phương án', 'Xác nhận', 'Cách sửa', 'Kiểm chứng', 'Rủi ro'];
  ok(BUG_PARTS.every((h) => headings(bugfix).includes(h)), 'AC5.4: bugfix.template.md có đủ tám mục');
  ok(bugfix.includes('report.md'), 'AC5.4: bugfix.template.md nêu file điền ra là report.md');

  // AC5.5: preview phải có trước lệnh tag
  const flow = read('core/skills/git-release/references/release-flow.md');
  const preview = flow.split('## File preview trước khi tag')[1]?.split(/\n## /)[0] ?? '';
  ok(preview.includes('.aip/release/<version>-preview.md') && preview.includes('.aip/.gitignore'), 'AC5.5: release-flow.md ghi file preview vào .aip được git bỏ qua');
  ok(['Điều kiện chặn', 'Version đề xuất', 'Kế hoạch', 'Xác nhận'].every((t) => preview.includes(t)), 'AC5.5: preview gồm điều kiện chặn, version đề xuất, kế hoạch, xác nhận');
  ok(preview.includes('chưa kiểm') && preview.includes('git merge-tree'), 'AC5.5: điều kiện chặn chưa kiểm thì không được ghi là không');
  const last = read('core/skills/git-release/SKILL.md').split('4. **Chặng cuối:**')[1] ?? '';
  ok(last.indexOf('preview') >= 0 && last.indexOf('preview') < last.indexOf('git tag -a'), 'AC5.5: git-release ghi preview trước lệnh tạo tag');

  ok(read('workflows/feature/references/checkpoints.md').includes('rà plan'), 'checkpoints.md liệt kê câu hỏi của rà plan là một điểm dừng');

  ok(read('core/skills/branch-finish/SKILL.md').includes('git log <nhánh gốc>..HEAD'), 'chế độ sau bugfix duyệt cả commit không do lượt này tạo');

  // hồi quy: bảng kiểm chứng không phụ thuộc việc nhánh có commit ngoài lượt
  const mode = read('core/skills/branch-finish/SKILL.md');
  ok(mode.indexOf('kèm bảng') < mode.indexOf('git log <nhánh gốc>..HEAD'), 'AC5.2: chế độ sau bugfix luôn kèm bảng kiểm chứng');
  // hồi quy: chạy lại khi đã merge mà chưa có tag vẫn cần preview được xác nhận
  const rerun = read('core/skills/git-release/SKILL.md').split('(b) Chặng cuối đã merge')[1]?.split('(c)')[0] ?? '';
  ok(rerun.includes('preview'), 'AC5.5: đặt tag khi chạy lại vẫn cần preview đã xác nhận');
}
