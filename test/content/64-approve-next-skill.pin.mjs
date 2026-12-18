// Pin request 2026-12-09-approve-then-next-skill + 2026-12-18-execute-in-cli: hàng G1 và G2 của ask-user.md nối skill kế
// bằng lựa chọn bấm được, gồm lựa chọn mở Claude CLI bên cạnh. Pin nhãn lựa chọn (token bấm được), thứ tự, số ô, id skill
// có thật, lệnh mẫu và dòng trỏ của hai SKILL.md; không pin câu văn quanh chúng.

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8').replace(/\r\n/g, '\n');
  const exists = (...p) => fs.existsSync(path.join(REPO_ROOT, ...p));

  const askUser = read('core', 'skills', 'plan-execution', 'references', 'ask-user.md');
  const rows = askUser.split('\n').filter((l) => l.startsWith('| '));
  const g1 = rows.find((l) => l.startsWith('| G1 duyệt design')) ?? '';
  const g2 = rows.find((l) => l.startsWith('| G2 duyệt plan')) ?? '';
  const cells = (row) => row.split('|').slice(1, -1).map((c) => c.trim());

  ok(cells(g1).length === 4 && cells(g2).length === 4, 'AC1.1, AC1.2: hàng G1 và G2 vẫn đúng 4 ô');
  const choiceG1 = cells(g1)[3] ?? '';
  const choiceG2 = cells(g2)[3] ?? '';

  // Mỗi mệnh đề (tách bởi ";" hoặc ". " trước chữ hoa) có dạng "<ngữ cảnh>: A / B / …"; phần sau ": " cuối là danh sách lựa chọn.
  const lists = (cell) => cell.split(/;|\. (?=[A-ZĐ])/)
    .map((clause) => clause.slice(clause.lastIndexOf(': ') + 2).trim())
    .filter((s) => s.includes(' / '))
    .map((s) => s.split(' / ').map((o) => o.trim()));
  const has = (cell, want) => lists(cell).some((l) => l.length === want.length && l.every((o, i) => o === want[i]));
  const CLI = 'Duyệt, mở Claude CLI bên cạnh';

  // AskUserQuestion nhận tối đa 4 lựa chọn (trial 2026-11-02, pin 36).
  ok([choiceG1, choiceG2].every((c) => lists(c).length > 0 && lists(c).every((l) => l.length <= 4)),
    'AC1.1–AC1.4: mọi danh sách lựa chọn ở hàng G1/G2 có tối đa 4 lựa chọn');
  ok(has(choiceG2, ['Duyệt và chạy `plan-execution` ở đây (Recommended)', CLI, 'Duyệt, chưa chạy', 'Sửa plan']),
    'AC1.1: G2 chạy độc lập có đúng 4 lựa chọn theo thứ tự, không có Dừng');
  ok(has(choiceG1, ['Duyệt và chạy `plan-execution` ở đây (Recommended)', CLI, 'Duyệt, chưa chạy', 'Sửa design']),
    'AC1.2: G1 cỡ thay đổi nhỏ chạy độc lập có đúng 4 lựa chọn theo thứ tự');
  ok(has(choiceG1, ['Duyệt và chạy `engineering-plan-writing` ngay (Recommended)', 'Duyệt, chưa chạy', 'Sửa design', 'Dừng']),
    'AC1.3: G1 cỡ dự án giữ nguyên 4 lựa chọn, không có lựa chọn CLI');
  ok(has(choiceG2, ['Duyệt (chạy liền tới G3)', CLI, 'Sửa plan', 'Dừng']),
    'AC1.4: G2 workflow điều phối có đúng 4 lựa chọn theo thứ tự');
  ok(has(choiceG1, ['Duyệt', 'Sửa design', 'Dừng']), 'Q6: G1 workflow điều phối giữ Duyệt / Sửa design / Dừng');

  // Đổi tên hay xoá skill không được để lại id chết trong bảng cổng.
  const idsOf = (cell) => [...new Set([...cell.matchAll(/`([a-z]+(?:-[a-z]+)*)`/g)].map((m) => m[1]))];
  const skillDirs = fs.readdirSync(path.join(REPO_ROOT, 'plugins'), { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_')).map((d) => path.join('plugins', d.name, 'skills'));
  for (const id of new Set([...idsOf(choiceG1), ...idsOf(choiceG2)])) {
    ok(exists('core', 'skills', id) || skillDirs.some((d) => exists(d, id)), `AC3.1: id \`${id}\` ở hàng G1/G2 là thư mục skill có thật`);
  }

  // Luật mở CLI nằm một chỗ; hàng G1/G2 chỉ trỏ tới mục.
  const SECTION = '## Mở Claude CLI bên cạnh';
  const section = askUser.split(/\n(?=## )/).find((s) => s.startsWith(SECTION)) ?? '';
  ok(section !== '', `AC2.4: ask-user.md có mục "${SECTION}"`);
  ok([choiceG1, choiceG2].every((c) => c.includes('Mở Claude CLI bên cạnh')), 'AC2.4: hàng G1 và G2 trỏ tới mục Mở Claude CLI bên cạnh');

  // run_in_terminal từ chối ký tự ngoài ASCII; --model và -p trái quyết định đã chốt (model của CLI, chế độ tương tác).
  const commands = [...section.matchAll(/```\w*\n([\s\S]*?)```/g)].flatMap((m) => m[1].split('\n')).filter((l) => l.startsWith('claude '));
  ok(commands.length > 0, 'AC4.2: mục Mở Claude CLI bên cạnh có dòng lệnh mẫu bắt đầu bằng claude');
  for (const line of commands) {
    ok(/^[\x20-\x7E]+$/.test(line) && line.includes('claude "') && !line.includes('--model') && !line.includes(' -p '),
      `AC4.2: lệnh mẫu chỉ ASCII in được, có claude ", không --model, không -p: ${line}`);
  }

  // Hai SKILL.md chỉ trỏ tới hàng của bảng cổng, không chép lại danh sách lựa chọn (một nguồn, tránh lệch như thẻ duyệt brief).
  for (const [skill, row] of [['engineering-spec-writing', 'hàng G1'], ['engineering-plan-writing', 'hàng G2']]) {
    const text = read('plugins', 'engineering', 'skills', skill, 'SKILL.md');
    ok(text.includes('ask-user.md') && text.includes(row) && !text.includes('Duyệt / Sửa') && !text.includes(CLI),
      `AC2.1: ${skill}/SKILL.md trỏ ${row} của ask-user.md và không chép danh sách lựa chọn`);
  }

  // Q4: requirement.md và design.md chung một thẻ G1; câu "mỗi file một gate" làm agent hiện thẻ riêng cho requirement.md.
  ok(!/mỗi file[\s\S]{0,80}một gate/.test(read('plugins', 'engineering', 'skills', 'engineering-spec-writing', 'SKILL.md')),
    'Q4: engineering-spec-writing/SKILL.md không còn câu "mỗi file một gate"');
}
