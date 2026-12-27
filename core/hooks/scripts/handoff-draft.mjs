// Dựng bản nháp handoff.md từ ledger và thông tin git; hàm thuần, không đọc file, không gọi git, không nhận transcript. Chỉ được import.
// Khung theo core/skills/artifact-templates/references/handoff.template.md.
import { scrub, SECRETS } from '../../skills/plan-execution/scripts/secret-scrub.mjs';

// Bản nháp được nạp lại vào phiên sau. Chỉ dùng SECRETS: mẫu rộng sẽ che cả mã commit và slug request.
const hide = (s) => scrub(s, SECRETS);

export const HANDOFF_MAX_CHARS = 3000;
// Chỉ đọc phần đuôi ledger: ledger dài hàng chục KB không được làm hook chậm.
const TAIL_CHARS = 20000;
const LINE_MAX = 160;
const MAX_ITEMS = 8;

const clip = (s, n = LINE_MAX) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const bullets = (items) => (items.length ? items.map((s) => `- ${s}`).join('\n') : '- không có');

function classify(text) {
  const lines = String(text ?? '').slice(-TAIL_CHARS).split(/\r\n|\r|\n/).map((l) => hide(l.trim())).filter(Boolean);
  const done = new Map();
  const started = new Map();
  const rest = { rulings: [], minors: [], incidents: [] };
  let blocked = null;
  for (const l of lines) {
    let m;
    if ((m = /^Task (\d+): complete\b/.exec(l))) { done.set(Number(m[1]), l); started.delete(Number(m[1])); }
    else if ((m = /^Task (\d+): start\b/.exec(l))) { if (!done.has(Number(m[1]))) started.set(Number(m[1]), l); }
    else if (/^Ruling:/.test(l)) rest.rulings.push(l);
    else if (/^minor \(deferred\):/.test(l)) rest.minors.push(l);
    else if (/^Sự cố:/.test(l)) rest.incidents.push(l);
    else if (/^Blocked:/.test(l)) blocked = l.replace(/^Blocked:\s*/, '');
    else if (/^Unblocked:|^Part: complete\b/.test(l)) blocked = null;
  }
  return { done, started, blocked, ...rest };
}

function render({ req, ledgerPath, git, c, max }) {
  const last = (arr) => arr.slice(-max);
  const doneItems = last([...c.done.entries()].sort((a, b) => a[0] - b[0])).map(([, l]) => clip(l));
  const openItems = [...c.started.entries()].sort((a, b) => a[0] - b[0]).map(([, l]) => clip(l));
  const next = openItems.length
    ? `Làm tiếp Task ${[...c.started.keys()].sort((a, b) => a - b)[0]} (đang dở), xem ${req.plan || 'plan.md'} và ledger.`
    : `Mở ${req.plan || 'plan.md'}, làm task chưa có dòng complete trong ledger.`;
  const constraints = [
    ...last(c.rulings).map((l) => clip(l, 200)),
    ...last(c.minors).map((l) => clip(l)),
    ...last(c.incidents).map((l) => clip(l)),
  ];
  const g = git ?? {};
  const gitLines = [
    `Nhánh: \`${g.branch ?? 'không rõ'}\``,
    `HEAD: \`${g.head ?? 'không rõ'}\``,
    `File đang đổi chưa commit: ${Number.isFinite(g.dirtyCount) ? g.dirtyCount : 'không rõ'}`,
    ...(Array.isArray(g.recent) ? g.recent.slice(0, max).map((r) => `Commit gần đây: ${clip(hide(String(r)), 100)}`) : []),
  ];
  const docs = [req.design && `design: ${req.design}`, req.plan && `plan: ${req.plan}`].filter(Boolean).join('; ');
  return [
    `# Bàn giao phiên — ${req.name || 'không rõ'}`,
    '(Bản nháp cơ học từ ledger và git, không có nội dung hội thoại; sửa trước khi dùng nếu cần.)',
    '',
    '## Nhánh', '', bullets(gitLines), '',
    '## Đã xong', '', bullets(doneItems), '',
    '## Đang dở', '', bullets(openItems), '',
    '## Bước kế', '', bullets([next]), '',
    '## Câu hỏi chờ người dùng', '', bullets(c.blocked ? [clip(c.blocked, 300)] : []), '',
    '## Ràng buộc phải nhớ', '', bullets(constraints), '',
    '## Run-log', '', bullets([ledgerPath, docs].filter(Boolean)), '',
  ].join('\n');
}

// request: { name, plan, design, ledger } hoặc chuỗi tên; git: { branch, head, recent: string[], dirtyCount }.
export function buildHandoffDraft({ request, ledgerTail, git } = {}) {
  const req = typeof request === 'string' ? { name: request } : (request ?? {});
  const ledgerPath = req.ledger || (req.name ? `.aip/runs/${req.name}/` : '');
  const c = classify(ledgerTail);
  // Bớt dần số mục mỗi nhóm cho tới khi vừa trần; mục cuối ledger (mới nhất) được giữ.
  for (let max = MAX_ITEMS; max >= 1; max--) {
    const out = render({ req, ledgerPath, git, c, max });
    if (out.length <= HANDOFF_MAX_CHARS) return out;
  }
  return render({ req, ledgerPath, git, c, max: 1 }).slice(0, HANDOFF_MAX_CHARS);
}
