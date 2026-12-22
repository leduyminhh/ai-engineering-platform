// Nhắc (không chặn) khi một request vừa xong mà chưa có evol.jsonl; gọi từ gate-stop.mjs sau nhánh chặn. Không phải hook độc lập, chỉ được import.
// Chỉ đọc: số thao tác bị chặn (6 readdir, 10 stat, 10 đọc ledger, 5 kiểm evol.jsonl) để hook nằm trong timeout 10 giây dù có hàng trăm request.
import path from 'node:path';

// Bản chép của EVOL_SINCE ở core/skills/artifact-templates/scripts/check-request.mjs (hook không import skill); test hợp đồng giữ hai giá trị bằng nhau.
export const EVOL_SINCE = '2026-12-08';
// Bản chép của LEDGER_DONE_RE ở session-start.mjs: `Part: complete` đóng ledger part, `Plan: complete` đóng ledger root.
const LEDGER_DONE_RE = /^(?:Plan: complete\s*$|Part: complete\b)/m;
const REQUEST_RE = /^(\d{4}-\d{2}-\d{2})-/;
const MAX_REQUESTS = 5;
const MAX_LEDGERS = 10;
const MAX_EXISTS = 5;
const DEFAULT_MAX_AGE_HOURS = 24;
const HOUR_MS = 3600000;

// deps: { main, roots, maxAgeHours, readdir, stat, readFile, exists, tmpdir, marker: { has, set }, now, env }; mọi lỗi (kể cả của deps) trả null.
export function evolRemind(input, deps) {
  try {
    const env = deps.env ?? {};
    if (input?.hook_event_name !== 'Stop' || input.stop_hook_active === true || String(env.AIP_STOP_GATE || '').toLowerCase() === 'off') return null;
    const sid = typeof input.session_id === 'string' ? input.session_id.replace(/[^\w-]/g, '_') : '';
    if (!sid) return null;
    // Dấu phiên nằm ngoài project (os.tmpdir): hook không được ghi vào cây làm việc.
    const mark = path.join(deps.tmpdir(), `aip-evol-remind-${sid}`);
    if (deps.marker.has(mark)) return null;

    const maxAgeMs = (Number.isFinite(deps.maxAgeHours) ? deps.maxAgeHours : DEFAULT_MAX_AGE_HOURS) * HOUR_MS;
    const runs = path.join(deps.main, '.aip', 'runs');
    // Tên request chứa ngày nên sắp theo tên là sắp theo thời gian, khỏi stat hàng trăm thư mục.
    const requests = deps.readdir(runs).map(String)
      .filter((n) => { const m = REQUEST_RE.exec(n); return m && m[1] >= EVOL_SINCE; })
      .sort().reverse().slice(0, MAX_REQUESTS);

    let budget = MAX_LEDGERS;
    let existsBudget = MAX_EXISTS;
    for (const request of requests) {
      const dir = path.join(runs, request);
      let done = false;
      const entries = deps.readdir(dir).map(String);
      // Repo chỉ chứa part (có con trỏ design-repo của workspace.mjs): evol.jsonl ghi ở repo chứa design, không nhắc ở đây.
      if (entries.includes('design-repo')) continue;
      for (const part of entries) {
        if (budget <= 0) break;
        const file = path.join(dir, part, 'progress.md');
        budget--;
        let st;
        try { st = deps.stat(file); } catch { continue; }
        if (deps.now() - st.mtimeMs > maxAgeMs) continue;
        let text;
        try { text = deps.readFile(file); } catch { continue; }
        if (LEDGER_DONE_RE.test(text)) { done = true; break; }
      }
      if (!done) continue;
      // Mỗi request tối đa một lần kiểm cho mỗi gốc nhưng tổng không quá MAX_EXISTS: hết ngân sách thì thôi, không đoán.
      let has = false;
      for (const r of deps.roots) {
        if (existsBudget <= 0) return null;
        existsBudget--;
        if (deps.exists(path.join(r, 'docs', 'requests', request, 'evol.jsonl'))) { has = true; break; }
      }
      if (has) continue;
      deps.marker.set(mark);
      return { systemMessage: `Request ${request} đã xong nhưng chưa có evol.jsonl: chạy bước tự rà soát (plan-execution/references/self-review.md) hoặc chọn bỏ qua ở G3. Request chia part: chạy tự rà soát ở finish của cả request, không ở finish một part.` };
    }
    return null;
  } catch { return null; }
}
