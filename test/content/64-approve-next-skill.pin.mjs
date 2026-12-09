// Pin request 2026-12-09-approve-then-next-skill: hàng G1 và G2 của ask-user.md nối skill chạy độc lập sang skill kế bằng đúng 4 lựa chọn.
// Chỉ pin token, số lựa chọn, số ô và id skill có thật để sửa câu văn không làm test đỏ.

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8').replace(/\r\n/g, '\n');
  const exists = (...p) => fs.existsSync(path.join(REPO_ROOT, ...p));

  const rows = read('core', 'skills', 'plan-execution', 'references', 'ask-user.md').split('\n').filter((l) => l.startsWith('| '));
  const g1 = rows.find((l) => l.startsWith('| G1 duyệt design')) ?? '';
  const g2 = rows.find((l) => l.startsWith('| G2 duyệt plan')) ?? '';
  const cells = (row) => row.split('|').slice(1, -1).map((c) => c.trim());

  ok(cells(g1).length === 4 && cells(g2).length === 4, 'AC1.1, AC1.2: hàng G1 và G2 vẫn đúng 4 ô');
  const choiceG1 = cells(g1)[3] ?? '';
  const choiceG2 = cells(g2)[3] ?? '';

  // AskUserQuestion nhận tối đa 4 lựa chọn (trial 2026-11-02, pin 36): đoạn chạy độc lập đứng sau ": " và kết thúc ở "Dừng" + "," hoặc ";",
  // nên một lựa chọn thứ 5 ở đầu hay cuối đoạn làm số lựa chọn khác 4.
  const standalone = (cell) => /: (Duyệt và chạy .+? Dừng)(?=[,;]|$)/.exec(cell)?.[1].split(' / ') ?? [];
  const expect = (cell, edit) => {
    const parts = standalone(cell);
    return parts.length === 4
      && /^Duyệt và chạy `[^`]+` ngay( \(Recommended\))?$/.test(parts[0])
      && parts[1] === 'Duyệt, chưa chạy' && parts[2] === edit && parts[3] === 'Dừng';
  };
  ok(expect(choiceG1, 'Sửa design'), 'AC1.1, AC3.1: hàng G1 có đúng 4 lựa chọn chạy độc lập theo thứ tự');
  ok(expect(choiceG2, 'Sửa plan'), 'AC1.2, AC3.1: hàng G2 có đúng 4 lựa chọn chạy độc lập theo thứ tự');
  ok(/`plan-execution` ngay/.test(choiceG2), 'AC1.2: hàng G2 nêu plan-execution là skill kế');

  // Tham chiếu chết: mọi id skill trong backtick của ô lựa chọn phải là thư mục skill có thật; G1 phải nêu cả hai skill kế (cỡ dự án, cỡ thay đổi nhỏ).
  const idsOf = (cell) => [...new Set([...cell.matchAll(/`([a-z]+(?:-[a-z]+)*)`/g)].map((m) => m[1]))];
  const skillDirs = fs.readdirSync(path.join(REPO_ROOT, 'plugins'), { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_')).map((d) => path.join('plugins', d.name, 'skills'));
  ok(['engineering-plan-writing', 'plan-execution'].every((id) => idsOf(choiceG1).includes(id)),
    'AC1.1: hàng G1 nêu engineering-plan-writing (cỡ dự án) và plan-execution (cỡ thay đổi nhỏ) trong backtick');
  for (const id of new Set([...idsOf(choiceG1), ...idsOf(choiceG2)])) {
    ok(exists('core', 'skills', id) || skillDirs.some((d) => exists(d, id)), `AC3.1: id \`${id}\` ở hàng G1/G2 là thư mục skill có thật`);
  }

  // Hai SKILL.md chỉ trỏ tới hàng của bảng cổng, không chép lại danh sách lựa chọn (một nguồn, tránh lệch như thẻ duyệt brief).
  for (const [skill, row] of [['engineering-spec-writing', 'hàng G1'], ['engineering-plan-writing', 'hàng G2']]) {
    const text = read('plugins', 'engineering', 'skills', skill, 'SKILL.md');
    ok(text.includes('ask-user.md') && text.includes(row) && !text.includes('Duyệt / Sửa'),
      `AC2.1: ${skill}/SKILL.md trỏ ${row} của ask-user.md và không chép danh sách Duyệt / Sửa`);
  }

  // Q4: requirement.md và design.md chung một thẻ G1; câu "mỗi file một gate" làm agent hiện thẻ riêng cho requirement.md.
  ok(!/mỗi file[\s\S]{0,80}một gate/.test(read('plugins', 'engineering', 'skills', 'engineering-spec-writing', 'SKILL.md')),
    'Q4: engineering-spec-writing/SKILL.md không còn câu "mỗi file một gate"');
}
