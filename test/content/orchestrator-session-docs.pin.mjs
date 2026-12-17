// Pin tài liệu (không phải kiểm hành vi): khoá các câu của giao thức mở phiên part độc lập
// (part 01 của docs/requests/2026-12-08-orchestrator-mode-followup). Không chạy giao thức.
import { taskLoopText } from '../task-loop-text.mjs';

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...rel) => fs.readFileSync(path.join(REPO_ROOT, ...rel), 'utf8');
  const refs = ['core', 'skills', 'plan-execution', 'references'];
  const orch = read(...refs, 'orchestrator.md');
  const loop = taskLoopText();
  const ask = read(...refs, 'ask-user.md');
  const adr = read('docs', 'decisions', '0006-root-session-opens-part-sessions.md');

  const h = orch.indexOf('## Mở phiên part');
  const rest = h < 0 ? '' : orch.slice(h + 1);
  const end = rest.search(/\n## /);
  const open = h < 0 ? '' : rest.slice(0, end < 0 ? undefined : end);

  ok(h >= 0 && ['open_now', 'park_until', 'SendMessage', 'get_session'].every((k) => open.includes(k))
    && open.includes('cùng lượt người dùng gõ'),
    'AC1.1: orchestrator.md có mục "Mở phiên part": mở mọi phiên open_now cùng lượt người dùng gõ, park_until kích hoạt bằng SendMessage, id gốc từ get_session');
  ok(open.includes('start_session') && open.includes('không gọi `start_session` từ lượt sự kiện'),
    'AC1.1: part trong park_until không gọi start_session từ lượt sự kiện');
  ok(open.includes('`Blocked:`') && open.includes('root/progress.md') && open.includes('không nhắn lặp'),
    'AC2.1: start_session bị từ chối thì ghi Blocked: vào ledger root/ và không nhắn lặp');
  ok(open.includes('permissions') && open.includes('docs/aip-gate.md') && open.includes('một lần'),
    'AC9.1: orchestrator.md kiểm khối permissions trước khi giao subagent đọc, thiếu thì báo người dùng một lần, trỏ docs/aip-gate.md');

  const modeStart = loop.indexOf('## Chế độ part');
  const modeEnd = loop.indexOf('\n## ', modeStart + 1);
  const partMode = modeStart < 0 ? '' : loop.slice(modeStart, modeEnd < 0 ? undefined : modeEnd);
  ok(partMode.includes('open_now') && partMode.includes('park_until') && partMode.includes('SendMessage')
    && !partMode.includes('trong chuỗi `<side-sessions-event>` ngay sau lượt đó'),
    'AC2.1: task-loop.md "Chế độ part" bước 3 nêu open_now/park_until/SendMessage, bỏ giả định gọi được ở mọi lượt');

  const row = ask.split('\n').find((l) => l.startsWith('| Cách thực thi |')) ?? '';
  ok(row.includes('thư mục cần trust'),
    'AC1.2: thẻ Cách thực thi ở ask-user.md liệt kê thư mục cần trust');

  ok(adr.includes('chỉ gọi được trong lượt người dùng gõ') && adr.includes('đã quan sát') && !adr.includes('[Unverified] Ràng buộc của app: chỉ gọi được trong lượt của người dùng, hoặc trong chuỗi'),
    'AC2.1: ADR-0006 mục Bối cảnh nêu tiền đề "chỉ gọi được trong lượt người dùng gõ" là điều đã quan sát');

  // docs/requests/2026-12-09-orchestrator-followup-fixes
  const adrDir = path.join(REPO_ROOT, 'docs', 'decisions');
  const adr8File = fs.readdirSync(adrDir).find((f) => f.startsWith('0008-'));
  const adr8 = adr8File ? fs.readFileSync(path.join(adrDir, adr8File), 'utf8') : '';
  ok(/^- Trạng thái: Proposed/m.test(adr8) && /Blocked:/.test(adr8) && /chờ lượt người dùng/.test(adr8) && /ADR-0006/.test(adr8) && (adr8.match(/^\d+\. \*\*[A-Z]\./gm) ?? []).length >= 3,
    'AC1.1: ADR-0008 Proposed, ghi Blocked: (chờ lượt người dùng), nêu ADR-0006 và ít nhất hai phương án đã loại');
  ok(/^- Trạng thái: Accepted/m.test(adr) && adr.includes('0008-') && !/Superseded/.test(adr),
    'AC1.1: ADR-0006 trỏ tới ADR-0008 và giữ Status Accepted');
  const step7 = orch.split('\n').find((l) => /^7\. \*\*Đạt\.\*\*/.test(l)) ?? '';
  ok(/song song/.test(step7) && /tuần tự/.test(step7) && /không có merge commit/.test(step7) && /task cuối/.test(step7),
    'AC4.1: orchestrator.md bước 7 tách hash merged của part song song (HEAD sau merge) và part tuần tự (HEAD sau commit task cuối)');
}
