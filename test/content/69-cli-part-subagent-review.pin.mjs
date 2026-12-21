// Pin tài liệu: ba cách thực thi plan ở desktop và CLI (docs/requests/2026-12-21-cli-part-session).
// Khoá chữ của thẻ Cách thực thi, thẻ Cách chạy part, nhận biết CLI và giao thức song song; không chạy giao thức.
import { taskLoopText } from '../task-loop-text.mjs';

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...rel) => fs.readFileSync(path.join(REPO_ROOT, ...rel), 'utf8');
  const refs = ['core', 'skills', 'plan-execution', 'references'];
  const flat = (s) => s.replace(/\s+/g, ' ');
  const ask = read(...refs, 'ask-user.md');
  const askRow = (label) => ask.split('\n').find((l) => l.startsWith(`| ${label} |`)) ?? '';
  const setup = read(...refs, 'startup-details.md');
  const setupFlat = flat(setup);
  const loop = flat(taskLoopText());
  const partRow = askRow('Cách chạy part');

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

  // AC2.1: thẻ Cách chạy part chỉ hỏi sau khi chọn "Chạy theo part", nhóm P1/P2/P4 chạy tuần tự không hỏi
  {
    ok(loop.includes('Chỉ hỏi khi người dùng đã chọn "Chạy theo part" ở thẻ Cách thực thi')
      && /Hỏi người dùng một lần trước mỗi nhóm Song song/.test(loop)
      && /check-partition\.mjs[^.]*P1\/P2\/P4[^.]*không hỏi, chạy tuần tự/.test(loop),
      'AC2.1: task-loop-parts.md bước 3 chỉ hỏi Cách chạy part sau khi chọn Chạy theo part, một lần trước mỗi nhóm Song song, nhóm P1/P2/P4 chạy tuần tự không hỏi');
  }

  // AC2.2/AC2.3: hàng Cách chạy part có hai biến thể desktop (ba lựa chọn) và CLI (bỏ Phiên riêng)
  {
    ok(partRow.includes('Có công cụ mở phiên (desktop): Subagent + review từng task, song song / Phiên riêng / Tuần tự trong session gốc')
      && partRow.includes('CLI') && partRow.includes('Subagent + review từng task, song song / Tuần tự trong session gốc, bỏ Phiên riêng')
      && partRow.includes('Phiên riêng thì thẻ nêu thư mục cần trust'),
      'AC2.2/AC2.3: hàng Cách chạy part của ask-user.md có ba lựa chọn ở desktop và hai lựa chọn ở CLI (bỏ Phiên riêng), Phiên riêng nêu thư mục cần trust');
  }

  // AC4.1/AC4.2: định nghĩa CLI, ánh xạ session → subagent, không khối bàn giao dán tay, không --set partRunner ở CLI
  {
    ok(loop.includes('mcp__ccd_session__start_session')
      && loop.includes('ToolSearch')
      && /mơ hồ thì coi là CLI/.test(loop)
      && /`partRunner`, cột `Chạy` và dòng ledger `Ruling: cách chạy session` cũ đọc như `subagent`/.test(loop)
      && /không in khối bàn giao dán tay/.test(loop)
      && /không chạy `node <thư mục skill plan-execution>\/scripts\/autonomy\.mjs --set partRunner=<giá trị>`/.test(loop),
      'AC4.1/AC4.2: task-loop-parts.md định nghĩa CLI, đọc session như subagent (partRunner, cột Chạy, Ruling), không in khối bàn giao dán tay, không chạy --set partRunner ở CLI');
  }
}
