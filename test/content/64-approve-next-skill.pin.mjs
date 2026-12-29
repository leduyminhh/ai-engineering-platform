// Pin request 2026-12-09-approve-then-next-skill + 2026-12-18-execute-in-cli + 2026-12-21-gate-open-claude-terminal:
// hàng G1 và G2 của ask-user.md nối skill kế bằng lựa chọn bấm được, gồm lựa chọn mở Claude bên cạnh ở mọi cỡ việc.
// Pin nhãn lựa chọn theo ngữ cảnh, thứ tự, số ô, bảng cờ permission, lệnh mẫu và dòng trỏ; không pin câu văn quanh chúng.

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8').replace(/\r\n/g, '\n');
  const exists = (...p) => fs.existsSync(path.join(REPO_ROOT, ...p));

  const askUser = read('core', 'skills', 'plan-execution', 'references', 'ask-user.md');
  const rows = askUser.split('\n').filter((l) => l.startsWith('| '));
  const g1 = rows.find((l) => l.startsWith('| G1 duyệt design')) ?? '';
  const g2 = rows.find((l) => l.startsWith('| G2 duyệt plan')) ?? '';
  const cells = (row) => row.split('|').slice(1, -1).map((c) => c.trim());

  ok(cells(g1).length === 4 && cells(g2).length === 4, '12-09 AC1.1, AC1.2: hàng G1 và G2 vẫn đúng 4 ô');
  const choiceG1 = cells(g1)[3] ?? '';
  const choiceG2 = cells(g2)[3] ?? '';

  // Mỗi mệnh đề (tách bởi ";" hoặc ". " trước chữ hoa) có dạng "<ngữ cảnh>: A / B / …"; ngữ cảnh là phần trước ": " cuối.
  const lists = (cell) => cell.split(/;|\. (?=[A-ZĐ])/).flatMap((clause) => {
    const at = clause.lastIndexOf(': ');
    const opts = clause.slice(at + 2).trim();
    return opts.includes(' / ') ? [{ ctx: clause.slice(0, Math.max(at, 0)).toLowerCase(), opts: opts.split(' / ').map((o) => o.trim()) }] : [];
  });
  // Đổi chỗ nhãn ngữ cảnh (cỡ nhỏ ↔ cỡ dự án, độc lập ↔ workflow) làm agent hiện sai thẻ, nên danh sách phải khớp cả ngữ cảnh.
  const CLI = 'Duyệt, mở Claude bên cạnh';
  const SOLO = 'chạy độc lập';
  const FLOW = 'workflow điều phối';
  const has = (cell, words, want) => {
    const other = words.includes(SOLO) ? FLOW : SOLO;
    return lists(cell).some((l) => words.every((w) => l.ctx.includes(w)) && !l.ctx.includes(other)
      && l.opts.length === want.length && l.opts.every((o, i) => o === want[i]));
  };

  // AskUserQuestion nhận tối đa 4 lựa chọn (trial 2026-11-02, pin 36).
  ok([choiceG1, choiceG2].every((c) => lists(c).length > 0 && lists(c).every((l) => l.opts.length <= 4)),
    '12-18 AC1.1–AC1.5: mọi danh sách lựa chọn ở hàng G1/G2 có tối đa 4 lựa chọn');
  ok(has(choiceG2, [SOLO], ['Duyệt và chạy `plan-execution` ở đây (Recommended)', CLI, 'Duyệt, chưa chạy', 'Sửa plan']),
    '12-18 AC1.1: G2 chạy độc lập có đúng 4 lựa chọn theo thứ tự, không có Dừng');
  ok(has(choiceG1, [SOLO, 'cỡ thay đổi nhỏ'], ['Duyệt và chạy `plan-execution` ở đây (Recommended)', CLI, 'Duyệt, chưa chạy', 'Sửa design']),
    '12-18 AC1.2: G1 chạy độc lập cỡ thay đổi nhỏ có đúng 4 lựa chọn theo thứ tự');
  ok(has(choiceG1, [SOLO, 'cỡ dự án'], ['Duyệt và chạy `engineering-plan-writing` ở đây (Recommended)', CLI, 'Duyệt, chưa chạy', 'Sửa design']),
    '12-21 AC1.1: G1 chạy độc lập cỡ dự án có đúng 4 lựa chọn, CLI đứng thứ hai, không có Dừng');
  ok(has(choiceG2, [FLOW], ['Duyệt (chạy liền tới G3)', CLI, 'Sửa plan', 'Dừng']),
    '12-18 AC1.4: G2 workflow điều phối có đúng 4 lựa chọn theo thứ tự');
  ok(has(choiceG1, [FLOW, 'cỡ thay đổi nhỏ'], ['Duyệt', CLI, 'Sửa design', 'Dừng'])
    && has(choiceG1, [FLOW, 'cỡ dự án'], ['Duyệt', CLI, 'Sửa design', 'Dừng']),
    '12-21 AC1.2: G1 workflow điều phối cả hai cỡ có CLI đứng thứ hai');

  // Đổi tên hay xoá skill không được để lại id chết trong bảng cổng.
  const idsOf = (cell) => [...new Set([...cell.matchAll(/`([a-z]+(?:-[a-z]+)*)`/g)].map((m) => m[1]))];
  const skillDirs = fs.readdirSync(path.join(REPO_ROOT, 'plugins'), { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_')).map((d) => path.join('plugins', d.name, 'skills'));
  for (const id of new Set([...idsOf(choiceG1), ...idsOf(choiceG2)])) {
    ok(exists('core', 'skills', id) || skillDirs.some((d) => exists(d, id)), `12-09 AC3.1: id \`${id}\` ở hàng G1/G2 là thư mục skill có thật`);
  }

  // Luật mở Claude nằm một chỗ; hàng G1/G2 chỉ trỏ tới mục, không chép lệnh hay tham số.
  const SECTION = '## Mở Claude bên cạnh';
  const section = askUser.split(/\n(?=## )/).find((s) => s.startsWith(SECTION)) ?? '';
  ok(section !== '', `12-18 AC2.4: ask-user.md có mục "${SECTION}"`);
  ok([choiceG1, choiceG2].every((c) => c.includes('Mở Claude bên cạnh') && !/claude "|run_in_terminal|aip <slug>/.test(c)),
    '12-18 AC2.4: hàng G1 và G2 trỏ tới mục Mở Claude bên cạnh, không chép lệnh hay tham số');
  // Chữ CLI trong nhãn hay câu văn khiến agent gõ `claude cli ...`; lệnh chỉ là `claude`.
  ok(![choiceG1, choiceG2, section].some((t) => /\bCLI\b|claude cli/i.test(t)), 'fix 12-20: hàng G1/G2 và mục Mở Claude bên cạnh không còn chữ CLI');

  // 12-21 AC2.1: bảng cờ theo mode của phiên cha; cờ chỉ gồm [A-Za-z-] và khoảng trắng.
  const modeRows = [
    ['default', '(không cờ)'],
    ['bypassPermissions', '`--dangerously-skip-permissions`'],
    ['acceptEdits', '`--permission-mode acceptEdits`'],
    ['plan', '`--permission-mode plan`'],
    ['auto', '`--permission-mode auto`'],
    ['dontAsk', '`--permission-mode dontAsk`'],
  ];
  for (const [mode, flag] of modeRows) {
    ok(section.includes(`| \`${mode}\` | ${flag} |`), `12-21 AC2.1: bảng cờ có dòng ${mode} → ${flag}`);
  }

  // 12-21 AC2.2: mẫu lệnh G1 cỡ dự án, cả hai ngữ cảnh, và luật gọi lại tối đa 2 lần.
  ok(section.includes('claude <permission-flag> "Use engineering:engineering-plan-writing to write the plan for docs/requests/<yyyy-mm-dd>-<slug>/design.md"'),
    '12-21 AC2.2: mẫu G1 cỡ dự án chạy độc lập trỏ engineering:engineering-plan-writing');
  ok(section.includes('claude <permission-flag> "Use <workflow-id> to continue docs/requests/<yyyy-mm-dd>-<slug>/design.md after spec approval"'),
    '12-21 AC2.2: mẫu G1 cỡ dự án workflow trỏ after spec approval');
  ok(/tối đa 2 lần/.test(section) && /lần hai/.test(section) && /Dự phòng/.test(section),
    '12-21 AC2.2: luật gọi lại tối đa 2 lần, lần hai chỉ khi hook từ chối vì cờ lệch, rơi về dự phòng');

  // run_in_terminal từ chối ký tự ngoài ASCII; ", $ và backtick mở rộng trong chuỗi nháy kép của shell; --model và -p trái quyết định đã chốt.
  const commands = [...section.matchAll(/```\w*\n([\s\S]*?)```/g)].flatMap((m) => m[1].split('\n')).filter((l) => l.startsWith('claude '));
  ok(commands.length > 0, '12-18 AC4.2: mục Mở Claude bên cạnh có dòng lệnh mẫu bắt đầu bằng claude');
  for (const line of commands) {
    ok(/^claude <permission-flag> "[A-Za-z0-9 ._:<>/-]+"$/.test(line) && !line.includes('--model') && !/(^|\s)(-p|--print)(\s|$)/.test(line),
      `12-21 AC2.1, Q13: lệnh mẫu là claude <permission-flag> "<ASCII không ký tự shell>", không --model, không -p/--print: ${line}`);
  }
  ok(section.includes('[A-Za-z0-9._/-]'), '12-18 Q13: mục nêu tập ký tự cho phép của đường dẫn');
  // Sự cố i1: cwd chứa ' hoặc nháy cong ’ làm vỡ cd '<cwd>' (TerminatorExpectedAtEndOfString); cd -Path coi [ ] là wildcard.
  // Thứ tự PowerShell → '' → bash → '\'' khoá đúng cách thoát cho đúng shell.
  const fallback = section.slice(section.indexOf('**Dự phòng.**'));
  const at = (s) => fallback.indexOf(s);
  ok(section.includes('**Dự phòng.**') && at("PowerShell: `Set-Location -LiteralPath '<cwd>'`") >= 0
    && ['‘', '’', '‚', '‛'].every((q) => fallback.includes(`\`${q}\``))
    && at('PowerShell:') < at("`''`") && at("`''`") < at('bash:') && at('bash:') < at("`'\\''`"),
    "i1: dự phòng dùng Set-Location -LiteralPath, nhân đôi ' và nháy cong ở PowerShell, '\\'' ở bash");

  // Hai SKILL.md chỉ trỏ tới hàng của bảng cổng, không chép lại danh sách lựa chọn (một nguồn, tránh lệch như thẻ duyệt brief).
  ok(read('core', 'skills', 'plan-execution', 'references', 'ask-user.md').includes('| Checkpoint tách task |'),
    'AC2.1: bảng cổng của ask-user.md có hàng "Checkpoint tách task"');
  for (const [skill, row] of [['engineering-spec-writing', 'hàng G1'], ['engineering-plan-writing', 'hàng G2'], ['engineering-task-breakdown', 'Checkpoint tách task']]) {
    const text = read('plugins', 'engineering', 'skills', skill, 'SKILL.md');
    ok(text.includes('ask-user.md') && text.includes(row) && !text.includes('Duyệt / Sửa') && !text.includes(CLI),
      `12-09 AC2.1: ${skill}/SKILL.md trỏ ${row} của ask-user.md và không chép danh sách lựa chọn`);
  }

  // 12-09 Q4: requirement.md và design.md chung một thẻ G1; câu "mỗi file một gate" làm agent hiện thẻ riêng cho requirement.md.
  ok(!/mỗi file[\s\S]{0,80}một gate/.test(read('plugins', 'engineering', 'skills', 'engineering-spec-writing', 'SKILL.md')),
    '12-09 Q4: engineering-spec-writing/SKILL.md không còn câu "mỗi file một gate"');

  // 12-21 AC1.4: workflow-feature không giữ danh sách riêng ở G1/G2, chỉ trỏ tới hàng của bảng cổng.
  for (const [file, row] of [['documents', 'hàng G1'], ['plan-step', 'hàng G2']]) {
    const text = read('workflows', 'feature', 'references', `${file}.md`);
    ok(!text.includes('Duyệt / Sửa / Dừng') && text.includes(row) && text.includes('ask-user.md'),
      `12-21 AC1.4: workflows/feature/references/${file}.md trỏ ${row} của ask-user.md, không chép danh sách`);
  }
}
