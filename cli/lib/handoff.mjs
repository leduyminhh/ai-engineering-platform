// aip handoff — dựng bản nháp handoff.md từ ledger và git cho request đang dở, cùng buildHandoffDraft với hook. Zero-dependency.
import fs from 'node:fs';
import path from 'node:path';
import { buildHandoffDraft } from '../../core/hooks/scripts/handoff-draft.mjs';
import { makeHandoffDeps } from '../../core/hooks/scripts/handoff-auto.mjs';
import { mainRoot } from './status.mjs';

const REQUEST_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
// Bản chép của LEDGER_DONE_RE ở session-start.mjs.
const DONE_RE = /^(?:Plan: complete\s*$|Part: complete\b)/m;

const readText = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const dirsOf = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name); } catch { return []; } };

// Mọi ledger của một request, mới nhất trước.
function ledgersOf(runs, request) {
  const out = [];
  for (const part of dirsOf(path.join(runs, request))) {
    const file = path.join(runs, request, part, 'progress.md');
    try { out.push({ request, part, file, mtime: fs.statSync(file).mtimeMs }); } catch { /* thư mục không có ledger */ }
  }
  return out.sort((a, b) => b.mtime - a.mtime);
}

// Request dở = có ledger chưa `Plan: complete`/`Part: complete`; xếp theo ledger dở mới nhất.
function openRequests(runs) {
  const out = [];
  for (const request of dirsOf(runs).filter((n) => REQUEST_RE.test(n))) {
    const open = ledgersOf(runs, request).find((l) => !DONE_RE.test(readText(l.file) ?? ''));
    if (open) out.push(open);
  }
  return out.sort((a, b) => b.mtime - a.mtime);
}

function gitInfo(cwd) {
  try { return makeHandoffDeps({ cwd }, null).git(); } catch { return null; }
}

// args: kết quả của parse() (request, print, force, scope, _); trả mã thoát (0 xong, 1 lỗi chạy, 2 dùng sai).
export function runHandoff(args, { cwd = process.cwd(), out = console.log, err = console.error } = {}) {
  if (args.scope === 'global' || args._.length > 1) {
    err('Cách dùng: aip handoff [--request <slug>] [--print] [--force] (chỉ phạm vi project, không nhận -g hay đối số khác)');
    return 2;
  }
  if (args.request !== undefined && !REQUEST_RE.test(args.request)) {
    err(`--request "${args.request}" không hợp lệ (chỉ chữ, số, dấu chấm, gạch ngang, gạch dưới).`);
    return 2;
  }
  const root = mainRoot(cwd);
  const runs = path.join(root, '.aip', 'runs');
  const open = openRequests(runs);

  let chosen = null;
  if (args.request !== undefined) {
    chosen = ledgersOf(runs, args.request)[0] ?? null;
    if (!chosen) { err(`Không thấy ledger của request "${args.request}" trong ${runs}.`); return 1; }
  } else {
    chosen = open[0] ?? null;
  }

  const request = chosen && {
    name: chosen.request,
    plan: `docs/requests/${chosen.request}/plan.md`,
    design: `docs/requests/${chosen.request}/design.md`,
    ledger: `.aip/runs/${chosen.request}/${chosen.part}/progress.md`,
  };
  const draft = buildHandoffDraft({ request: request ?? { name: 'không rõ' }, ledgerTail: chosen ? readText(chosen.file) ?? '' : '', git: gitInfo(cwd) });

  if (!chosen) {
    err('Không có request dở trong .aip/runs: in bản nháp từ git, không ghi file. Chạy trong repo có ledger dở hoặc dùng --request <slug>.');
    out(draft);
    return 0;
  }
  if (args.request === undefined && open.length > 1) {
    err(`Nhiều request dở: chọn ${chosen.request} (ledger ghi gần nhất). Còn lại: ${open.slice(1).map((o) => o.request).join(', ')}. Dùng --request <slug> để đổi.`);
  } else err(`Request: ${chosen.request} (ledger ${chosen.part})`);

  if (args.print) { out(draft); return 0; }
  const target = path.join(runs, chosen.request, 'handoff.md');
  try {
    // wx: không ghi đè bản người dùng đã sửa; --force mới ghi đè.
    fs.writeFileSync(target, draft, { flag: args.force ? 'w' : 'wx' });
  } catch (e) {
    if (e?.code === 'EEXIST') { err(`${target} đã có: dùng --force để ghi đè hoặc --print để xem bản nháp mới.`); return 1; }
    err(`Không ghi được ${target}: ${e.message}`);
    return 1;
  }
  out(`Đã ghi bản nháp bàn giao của ${chosen.request}: ${target}\n(từ ledger và git, không có nội dung hội thoại; sửa nếu cần rồi mở phiên mới.)`);
  return 0;
}
