// Pin: docs/requests/2026-12-08-orchestrator-mode-followup, part 04 — chữ của giao thức trạng thái và đánh thức (AC4.1, AC4.2, AC7.1):
// mục "Trạng thái và đánh thức" của orchestrator.md và đoạn nhiều repo của aip-status/SKILL.md.
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const flat = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8').replace(/\s+/g, ' ');
  const has = (text, words) => words.every((w) => text.includes(w));

  const orch = flat('core', 'skills', 'plan-execution', 'references', 'orchestrator.md');
  const at = orch.indexOf('## Trạng thái và đánh thức');
  const sec = at < 0 ? '' : orch.slice(at, orch.indexOf('## Cổng người duyệt', at));
  ok(at > 0 && orch.indexOf('- Trạng thái và đánh thức') > 0 && orch.indexOf('- Trạng thái và đánh thức') < orch.indexOf('## Điều kiện vào'), 'AC4.2: orchestrator.md có mục "Trạng thái và đánh thức" và dòng mục lục');
  ok(has(sec, ['dispatch.mjs status', '`line`', 'trước bước kế']), 'AC4.2: tỉnh dậy thì in line từ dispatch.mjs status trước bước kế');
  ok(has(sec, ['`report_user`', '`im lặng`', '`--stale-minutes`', '30']), 'AC4.1: chỉ báo người dùng khi report_user, im lặng tính theo --stale-minutes mặc định 30');
  ok(has(sec, ['không nhắn "đang chờ"', 'không báo người dùng']), 'AC4.1: phiên đang chờ subagent nền không nhắn "đang chờ" và không báo người dùng');
  ok(has(sec, ['`Paused until <giờ>`', 'ledger `root/progress.md`']), 'AC4.2: tạm dừng thì ghi Paused until vào ledger root');
  ok(has(sec, ['lịch đánh thức', 'chỉ hỗ trợ']), 'AC4.2: lịch đánh thức chỉ hỗ trợ, trạng thái nằm trong ledger');

  const st = flat('core', 'skills', 'aip-status', 'SKILL.md');
  ok(has(st, ['nhiều repo', 'không có ledger riêng', '`repos`', '`.aip/status.html`']), 'AC7.1: aip-status/SKILL.md nêu aip status chạy được ở thư mục chứa nhiều repo');
}
