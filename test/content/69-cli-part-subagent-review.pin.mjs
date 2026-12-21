// Pin tài liệu: ba cách thực thi plan ở desktop và CLI (docs/requests/2026-12-21-cli-part-session).
// Khoá chữ của thẻ Cách thực thi, thẻ Cách chạy part, nhận biết CLI và giao thức song song; không chạy giao thức.
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...rel) => fs.readFileSync(path.join(REPO_ROOT, ...rel), 'utf8');
  const refs = ['core', 'skills', 'plan-execution', 'references'];
  const flat = (s) => s.replace(/\s+/g, ' ');
  const ask = read(...refs, 'ask-user.md');
  const askRow = (label) => ask.split('\n').find((l) => l.startsWith(`| ${label} |`)) ?? '';
  const setup = read(...refs, 'startup-details.md');
  const setupFlat = flat(setup);

  // AC1.1: thẻ Cách thực thi có "Chạy theo part", bỏ "Phiên riêng mỗi part", giữ "Điều phối part" và "thư mục cần trust"
  {
    for (const [name, text] of [['startup-details.md', setup], ['hàng Cách thực thi của ask-user.md', askRow('Cách thực thi')]]) {
      ok(text.includes('Chạy theo part'), `AC1.1: ${name} có lựa chọn Chạy theo part`);
      ok(!text.includes('Phiên riêng mỗi part'), `AC1.1: ${name} không còn Phiên riêng mỗi part`);
      ok(text.includes('Điều phối part'), `AC1.1: ${name} giữ Điều phối part`);
      ok(text.includes('thư mục cần trust'), `AC1.1: ${name} giữ thư mục cần trust`);
    }
  }

  // AC1.2: "Chạy theo part" chỉ hiện khi request có ## Bảng part, đứng sau hai lựa chọn gốc, không --set
  {
    ok(setupFlat.includes('Request có `## Bảng part`: thẻ thêm lựa chọn thứ ba "Chạy theo part"')
      && setupFlat.includes('đứng sau hai lựa chọn gốc')
      && setupFlat.includes('không có `## Bảng part` thì thẻ chỉ có hai lựa chọn đầu')
      && /không chạy `--set` cho `part`/.test(setupFlat),
      'AC1.2: startup-details.md nói Chạy theo part chỉ hiện khi có ## Bảng part, đứng thứ ba sau hai lựa chọn gốc, không --set');
  }

  // AC1.3: ledger ghi Ruling: cách chạy part; dòng cũ cách chạy session đọc như part; chỉ lưu planRunner
  {
    ok(setupFlat.includes('Ruling: cách chạy part')
      && /`Ruling: cách chạy session` cũ đọc như `part`/.test(setupFlat)
      && setupFlat.includes('--set planRunner=')
      && !setupFlat.includes('--set partRunner=session'),
      'AC1.3: startup-details.md ghi Ruling: cách chạy part, dòng cách chạy session cũ đọc như part, chỉ --set planRunner');
  }
}
