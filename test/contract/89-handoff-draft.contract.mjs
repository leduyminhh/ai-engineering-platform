// Contract buildHandoffDraft: bản nháp handoff.md dựng cơ học từ ledger và git (request 2026-12-17-token-diet, part 01).
export default async function run({ ok, ctx }) {
  const { path, pathToFileURL, CORE_DIR } = ctx;
  const mod = await import(pathToFileURL(path.join(CORE_DIR, 'hooks', 'scripts', 'handoff-draft.mjs')).href);
  const { buildHandoffDraft, HANDOFF_MAX_CHARS } = mod;

  const git = { branch: 'worktree-demo-p01', head: 'abc1234def5678', recent: ['abc1234 feat: một', 'def5678 test: hai'], dirtyCount: 2 };
  const request = { name: '2026-12-17-demo', plan: 'docs/requests/2026-12-17-demo/plan.md', design: 'docs/requests/2026-12-17-demo/design.md', ledger: '.aip/runs/2026-12-17-demo/root/progress.md' };
  const ledger = [
    '# Ledger — plan: docs/requests/2026-12-17-demo/plan.md',
    'Ruling: cách chạy inline — người dùng chọn — nếu sai: chạy lại task chưa complete',
    'Task 1: start (base 1111111)',
    'Task 1: complete (commits aaa..bbb, inline, tests: node t exit 0)',
    'Task 2: start (base 2222222)',
    'minor (deferred): đặt tên chưa đẹp — file x — task 1',
    'Sự cố: quên chạy test — skill y — bước 3',
  ].join('\n');

  ok(HANDOFF_MAX_CHARS === 3000, 'AC1.8: HANDOFF_MAX_CHARS = 3000');
  const d = buildHandoffDraft({ request, ledgerTail: ledger, git });
  ok(typeof d === 'string', 'AC1.8: buildHandoffDraft trả chuỗi');
  for (const h of ['Nhánh', 'Đã xong', 'Đang dở', 'Bước kế', 'Câu hỏi chờ người dùng', 'Ràng buộc phải nhớ', 'Run-log']) {
    ok(new RegExp(`^## ${h}\\s*$`, 'm').test(d), `AC1.8: bản nháp có mục "${h}"`);
  }
  const section = (name) => new RegExp(`^## ${name}\\s*\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, 'm').exec(d)?.[1] ?? '';
  ok(/Task 1/.test(section('Đã xong')) && !/Task 2/.test(section('Đã xong')), 'AC1.8: Task 1 (complete) ở "Đã xong", Task 2 không');
  ok(/Task 2/.test(section('Đang dở')) && !/Task 1/.test(section('Đang dở')), 'AC1.8: Task 2 (start không complete) ở "Đang dở"');
  ok(/Task 2/.test(section('Bước kế')), 'AC1.8: "Bước kế" nêu Task 2 đang dở');
  ok(section('Ràng buộc phải nhớ').includes('Ruling') && /minor/.test(section('Ràng buộc phải nhớ')) && /Sự cố/.test(section('Ràng buộc phải nhớ')), 'AC1.8: Ruling, minor, Sự cố ở "Ràng buộc phải nhớ"');
  ok(d.includes('worktree-demo-p01') && d.includes('abc1234def5678') && /2/.test(section('Nhánh')), 'AC1.8: mục Nhánh có nhánh, HEAD và số file đổi');
  ok(section('Run-log').includes('.aip/runs/2026-12-17-demo/root/progress.md'), 'AC1.8: Run-log là đường dẫn ledger');
  ok(/không có/.test(section('Câu hỏi chờ người dùng')), 'AC1.8: không có Blocked → "không có"');
  const blocked = buildHandoffDraft({ request, ledgerTail: `${ledger}\nBlocked: cần chọn A hay B`, git });
  ok(/cần chọn A hay B/.test(blocked), 'AC1.8: Blocked chưa gỡ được đưa vào "Câu hỏi chờ người dùng"');
  const unblocked = buildHandoffDraft({ request, ledgerTail: `${ledger}\nBlocked: cần chọn A hay B\nUnblocked: chọn A`, git });
  ok(!/cần chọn A hay B/.test(unblocked), 'AC1.8: Blocked đã có Unblocked sau đó thì bỏ');

  // Độ dài: ledger 50.000 ký tự → ≤ 3.000, đuôi ledger được giữ
  const lines = [];
  for (let i = 1; lines.join('\n').length < 50000; i++) lines.push(`Task ${i}: complete (commits a${i}..b${i}, inline, tests: node test/validate.mjs --only 89 exit 0) ${'x'.repeat(60)}`);
  lines.push('Ruling: dòng cuối quan trọng — nếu sai: ghi lại');
  const longDraft = buildHandoffDraft({ request, ledgerTail: lines.join('\n'), git });
  ok(longDraft.length <= 3000, `AC1.8: ledger 50.000 ký tự → bản nháp ≤ 3.000 ký tự (được ${longDraft.length})`);
  ok(longDraft.includes('dòng cuối quan trọng'), 'AC1.8: cắt từ đầu ledger, giữ đuôi');
  ok(longDraft.includes(`Task ${lines.length - 1}:`), 'AC1.8: task cuối cùng của ledger có trong "Đã xong"');

  // Ca mồi: hàm không nhận transcript nên chuỗi mồi không thể xuất hiện
  const bait = 'SECRET-TRANSCRIPT-MARK';
  const baited = buildHandoffDraft({ request, ledgerTail: ledger, git, transcript: bait, transcriptText: bait });
  ok(!baited.includes(bait), 'AC1.8: nội dung transcript không bao giờ vào bản nháp');

  // Ledger và subject commit có thể chứa token; bản nháp được nạp lại vào phiên sau nên phải che. Ghép lúc chạy để chuỗi giả không nằm liền trong repo.
  const ghp = ['ghp', 'ZZfake0123456789ZZfake0123456789ZZfa'].join('_');
  const skAnt = ['sk', 'ant', 'ZZfakeAnthropicKey0123456789'].join('-');
  const leaks = [
    ['Ruling:', ghp, `${ledger}\nRuling: dùng ${ghp} để gọi API`, git],
    ['Sự cố:', skAnt, `${ledger}\nSự cố: dán nhầm ${skAnt} vào log`, git],
    ['Blocked:', ghp, `${ledger}\nBlocked: token ${ghp} hết hạn`, git],
    ['minor (deferred):', skAnt, `${ledger}\nminor (deferred): còn ${skAnt} trong test`, git],
    ['dòng Task complete', ghp, `${ledger}\nTask 3: complete (đã thử ${ghp})`, git],
    ['subject commit', ghp, ledger, { ...git, recent: [`abc1234 fix: bỏ ${ghp}`] }],
  ];
  for (const [where, token, ledgerTail, g] of leaks) {
    const out = buildHandoffDraft({ request, ledgerTail, git: g });
    ok(!out.includes(token.slice(-20)) && out.includes('[đã lọc]'), `bản nháp che token giả ở ${where}`);
  }

  // Đầu vào thiếu: không ném
  let threw = false;
  let empty = '';
  try { empty = buildHandoffDraft({ request: 'x', ledgerTail: '', git: null }); } catch { threw = true; }
  ok(!threw && typeof empty === 'string' && empty.length <= 3000, 'AC1.8: đầu vào thiếu (ledger rỗng, git null, request là chuỗi) không ném');
}
