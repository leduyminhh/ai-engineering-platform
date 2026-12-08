// aip status --review — trang tổng quan request cho người duyệt, chỉ đọc: docs/requests, docs/decisions, docs/specs, .aip/runs và git đọc.
// Không import status.mjs (status.mjs import module này): buildStatus và git do runStatus truyền vào.
import fs from 'node:fs';
import path from 'node:path';
import { requestStatusToken, STATUSES, inProgressMergedInto, strayRequestFiles, isProposedAdr, linesOf } from '../../core/skills/artifact-templates/scripts/check-request.mjs';

const readText = (f) => { try { return fs.readFileSync(f, 'utf8').replace(/\r/g, ''); } catch { return null; } };
const listDir = (dir, opts) => { try { return fs.readdirSync(dir, opts); } catch { return []; } };
const tryGit = (git, args, cwd) => { try { return git(args, cwd); } catch { return null; } };
const STATUS_PREFIX_RE = /^-\s+Trạng thái\s*:\s*/;
const ADR_LINK_RE = /decisions\/(\d{4}-[^)#\s]+\.md)/g;
const DAY_MS = 86_400_000;
const SPEC_WINDOW_DAYS = 30;
// Nội dung một mục H2 mà tiêu đề khớp `re`, đến H2 kế tiếp.
const sectionOf = (text, re) => ((text ?? '').split(re)[1] ?? '').split(/^## /m)[0];
const listItems = (section) => section.split('\n').filter((l) => /^\s*- /.test(l));
// Hàng bảng Lịch sử của spec sống: | <ngày> | [<request>](…) | <ids> | <hành động> |; dòng không khớp bị bỏ.
const HISTORY_ROW_RE = /^\| (\d{4}-\d{2}-\d{2}) \| \[([^\]]+)\][^|]*\| ([^|]+) \| ([^|]+) \|$/gm;

const R_LINE_RE = /^- (?:~~)?\*\*([\w-]+\/R\d+)\*\* — (.+)$/gm;
const ITEM_RE = /^\s*(?:\d+\.|-) /;
// Phải khớp KEPT_REQUEST_ENTRIES của check-request.mjs (phần là file): một file không vừa là "sót" vừa là "giữ lại".
const KEPT_DOCS = new Set(['brief.md', 'requirement.md', 'design.md', 'plan.md', 'report.md', 'evol.jsonl', 'tasks.md']);
const COMMIT_GROUPS = { feat: 'Tính năng', fix: 'Sửa lỗi', refactor: 'Refactor', test: 'Test', docs: 'Tài liệu' };

// Cắt ở ranh giới từ; kết quả luôn ≤ n ký tự kể cả khi không có khoảng trắng.
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…` : s);
// Design gập dòng ở ~100 cột: dòng không phải mục mới nối vào mục trước tới dòng trống.
function itemsOf(text) {
  const out = [];
  let open = false;
  for (const l of text.split('\n')) {
    if (ITEM_RE.test(l)) { out.push(l.replace(ITEM_RE, '').trim()); open = true; }
    else if (!l.trim() || /^#/.test(l)) open = false;
    else if (open) out[out.length - 1] += ` ${l.trim()}`;
  }
  return out;
}
const bullets = (section, n) => itemsOf(section).slice(0, n).map((s) => cut(s, 240));
// Danh sách thì mỗi mục một ý; đoạn văn thì tách câu ở dấu chấm trước chữ hoa.
const points = (raw) => raw.split(/\n\s*\n/).flatMap((block) => (
  block.split('\n').some((l) => ITEM_RE.test(l)) ? itemsOf(block) : block.replace(/\n/g, ' ').split(/(?<=\.)\s+(?=[\p{Lu}`*])/u)
)).map((s) => s.trim()).filter(Boolean).slice(0, 6).map((s) => cut(s, 240));

function readSpecs(docsRoot) {
  const specs = path.join(docsRoot, 'docs', 'specs');
  const rows = [];
  const rText = new Map();
  for (const cap of listDir(specs)) {
    const text = readText(path.join(specs, cap, 'spec.md')) ?? '';
    for (const m of text.matchAll(HISTORY_ROW_RE)) rows.push({ date: m[1], cap, ids: m[3].trim(), act: m[4].trim(), request: m[2] });
    for (const m of text.matchAll(R_LINE_RE)) rText.set(m[1], m[2].split(/ Nguồn:/)[0]);
  }
  return { rows, rText };
}

// Bảng cụm do skill dự án aip-evolve ghi (không ship nên không import được): tiêu đề và mẫu hàng phải khớp
// TABLE_HEADER và ROW_RE của .claude/skills/aip-evolve/scripts/cluster.mjs; test/review.test.mjs kiểm hai phía.
const CLUSTER_HEADER = '| Cụm | Điểm | Sự cố | Theo core | Trạng thái |';
const CLUSTER_ROW_RE = /^\| ([a-z0-9][a-z0-9._:-]*) \| (\d+) \| (\d+) \| (.*) \| (mở|đóng) \|$/gm;

export function readClusters(docsRoot) {
  const text = readText(path.join(docsRoot, 'evolution', 'clusters.md'));
  if (text === null) return null;
  const table = (text.split(`${CLUSTER_HEADER}\n`)[1] ?? '').split('\n\n')[0];
  return [...table.matchAll(CLUSTER_ROW_RE)].map((m) => ({ id: m[1], score: Number(m[2]), count: Number(m[3]), byCore: m[4], status: m[5] }));
}

// "x/R1 đến x/R6" là một dải; còn lại liệt kê từng ID.
function expandIds(s) {
  const ids = s.match(/[\w-]+\/R\d+/g) ?? [];
  if (ids.length === 2 && /đến/.test(s)) {
    const [cap, from] = ids[0].split('/R');
    const to = Number(ids[1].split('/R')[1]);
    return Array.from({ length: Math.max(0, to - Number(from) + 1) }, (_, i) => `${cap}/R${Number(from) + i}`);
  }
  return ids;
}

function specLinesOf({ rows, rText }, request) {
  const lines = rows.filter((r) => r.request === request && /^(thêm|đổi)/.test(r.act))
    .flatMap((r) => expandIds(r.ids).map((id) => cut(`${id} (${r.act}): ${rText.get(id) ?? '(không tìm thấy câu R trong spec)'}`, 260)));
  return lines.length ? lines : ['Request không ghi thay đổi spec sống'];
}

// Việc đã giao đọc từ commit merge (commit của nhánh = parent 2); không đọc được thì 'unreadable', không ném.
// Mỗi lệnh git là một tiến trình (~55 ms trên Windows): gom cha và danh sách file của mọi commit merge vào hai lệnh,
// còn thiếu/lỗi thì deliveredOf tự chạy lại từng lệnh riêng cho commit đó.
function batchGit(git, hashes, cwd) {
  const parents = new Map();
  const names = new Map();
  if (!hashes.length) return { parents, names };
  const byPrefix = (h) => (full) => full.startsWith(h);
  const revs = tryGit(git, ['rev-list', '--parents', '--no-walk=unsorted', ...hashes], cwd);
  const log = tryGit(git, ['log', '--no-walk=unsorted', '--first-parent', '-m', '--name-only', '--format=%x1e%H', ...hashes], cwd);
  const revRows = (revs ?? '').split('\n').map((l) => l.split(' ').filter(Boolean)).filter((p) => p.length);
  const logRows = (log ?? '').split('\x1e').map((b) => b.split('\n').filter(Boolean)).filter((p) => p.length);
  for (const h of hashes) {
    const rev = revRows.find((p) => byPrefix(h)(p[0]));
    if (rev) parents.set(h, rev);
    const row = logRows.find((p) => byPrefix(h)(p[0]));
    if (row) names.set(h, row.slice(1).join('\n'));
  }
  return { parents, names };
}

function deliveredOf({ hash, acs, git, cwd, pre }) {
  if (!hash) return 'unreadable';
  const run = (...args) => tryGit(git, args, cwd);
  const parents = (pre?.parents.get(hash) ?? run('rev-list', '--parents', '-n1', hash)?.split(' ').filter(Boolean));
  if (!parents?.length) return 'unreadable';
  const log = run('log', '--no-merges', '--format=%s%x1f%b%x1e', ...(parents.length >= 3 ? [`${hash}^1..${hash}^2`] : ['-1', hash]));
  const names = pre?.names.get(hash) ?? run('diff', '--name-only', `${hash}^1`, hash);
  if (log === null || names === null) return 'unreadable';
  const entries = log.split('\x1e').map((e) => e.trim()).filter(Boolean).map((e) => e.split('\x1f'));
  const groups = {};
  for (const [subject, body = ''] of entries) {
    const type = subject.match(/^(\w+)(\(|:|!)/)?.[1];
    // Header commit là tiếng Anh; dòng đầu body (tiếng Việt theo git-workflow) dễ đọc hơn khi có.
    const line = body.split('\n').map((l) => l.trim().replace(/^[-*] /, '')).find((l) => l.length > 15 && !/:$/.test(l) && !/^(Co-Authored-By|Signed-off-by)/i.test(l));
    (groups[COMMIT_GROUPS[type] ?? 'Khác'] ??= []).push(line ? cut(line, 200) : subject.replace(/^\w+(\([^)]*\))?!?:\s*/, ''));
  }
  const files = names.split('\n').filter(Boolean);
  const byDir = {};
  for (const f of files) byDir[f.split('/')[0]] = (byDir[f.split('/')[0]] ?? 0) + 1;
  const areas = Object.entries(byDir).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return { commits: entries.length, files: files.length, areas, groups, scale: `${entries.length} commit · ${files.length} file (${areas.map(([a, n]) => `${a} ${n}`).join(', ')})${acs ? ` · ${acs} AC` : ''}` };
}

function readRequest(docsRoot, runsRoot, name) {
  const dir = path.join(docsRoot, 'docs', 'requests', name);
  const texts = ['design.md', 'requirement.md', 'brief.md'].map((f) => readText(path.join(dir, f)));
  const [design] = texts;
  const adrs = [...new Set(texts.flatMap((t) => [...(t ?? '').matchAll(ADR_LINK_RE)].map((m) => m[1])))];
  const line = texts.flatMap((t) => linesOf(t ?? '')).find((l) => requestStatusToken(l) !== null);
  let strays = [];
  try { strays = strayRequestFiles(dir); } catch { /* thư mục không đọc được thì không có gì để báo sót */ }
  const anyDoc = texts.find((x) => x !== null) ?? '';
  const statusLine = line ? line.replace(STATUS_PREFIX_RE, '').trim() : null;
  const ledger = readText(path.join(runsRoot, '.aip', 'runs', name, 'root', 'progress.md')) ?? '';
  return {
    name, dir, date: name.slice(0, 10), token: line ? requestStatusToken(line) : null, statusLine,
    title: (anyDoc.match(/^# (.+)$/m)?.[1] ?? name).replace(/^(Thiết kế|Requirement|Brief|Yêu cầu)\s*:\s*/i, ''),
    hash: statusLine?.match(/^merged\b.*?\b([0-9a-f]{7,40})\b/)?.[1] ?? null,
    // Như W16: plan.md ở gốc và parts/<nn>/plan.md đều là checklist thực thi.
    planFiles: [...(listDir(dir).includes('plan.md') ? ['plan.md'] : []), ...listDir(path.join(dir, 'parts')).filter((p) => fs.existsSync(path.join(dir, 'parts', p, 'plan.md'))).sort().map((p) => `parts/${p}/plan.md`)], strays,
    tasks: { done: new Set([...ledger.matchAll(/^Task (\d+): complete/gm)].map((m) => m[1])).size, total: (readText(path.join(dir, 'plan.md')) ?? '').match(/^### Task \d+/gm)?.length ?? 0 },
    risks: listItems(sectionOf(design, /^## Rủi ro[^\n]*$/m)).length,
    minors: listItems(sectionOf(design, /^## Minor còn mở\s*$/m)).filter((l) => !/đã sửa/.test(l)),
    adrs,
    acs: ((texts[1] ?? design ?? '').match(/\*\*AC\d+\.\d+\*\*/g) ?? []).length,
    detail: {
      problem: points((sectionOf(design, /^## Vấn đề[^\n]*$/m).trim() || sectionOf(texts[1], /^## Yêu cầu gốc[^\n]*$/m).trim() || sectionOf(texts[2], /^## Vấn đề[^\n]*$/m).trim())),
      decided: bullets(sectionOf(design, /^## Quyết định đã chốt[^\n]*$/m) || sectionOf(texts[2], /^## Quyết định[^\n]*$/m), 5),
      risks: bullets(sectionOf(design, /^## Rủi ro[^\n]*$/m), 4),
      docs: listDir(dir).filter((f) => KEPT_DOCS.has(f)), adrs,
    },
  };
}

export function buildReview({ docsRoot, runsRoot, git, buildStatus, now = Date.now() }) {
  const reqRoot = path.join(docsRoot, 'docs', 'requests');
  const requests = listDir(reqRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_'))
    .map((d) => readRequest(docsRoot, runsRoot, d.name))
    .sort((a, b) => a.name.localeCompare(b.name));
  const head = tryGit(git, ['rev-parse', '--abbrev-ref', 'HEAD'], docsRoot);

  const item = (kind, it, request, todo) => ({ kind, item: it, request, todo });
  const unclosed = requests.map((r) => ({ r, hit: r.token === 'in-progress' ? inProgressMergedInto({ designPath: path.join(r.dir, 'design.md'), git }) : null })).filter((x) => x.hit);
  const proposed = listDir(path.join(docsRoot, 'docs', 'decisions')).filter((f) => /^\d{4}-.+\.md$/.test(f) && isProposedAdr(readText(path.join(docsRoot, 'docs', 'decisions', f)) ?? ''));
  const blocked = requests.flatMap((r) => {
    // Request đã đóng thì ledger cũ không còn là việc cần xử lý.
    if (r.token === 'merged' || r.token === 'abandoned') return [];
    const ledgerDir = path.join(runsRoot, '.aip', 'runs', r.name);
    if (!fs.existsSync(ledgerDir) || /^Plan: complete\s*$/m.test(readText(path.join(ledgerDir, 'root', 'progress.md')) ?? '')) return [];
    let needs;
    try { needs = buildStatus({ docsRoot, runsRoot, request: r.name, now, git }).needs; } catch { return [item('Part vướng', r.name, r.name, 'không đọc được trạng thái part')]; }
    return needs.map((n) => item('Part vướng', `part ${n.part}`, r.name, n.reason));
  });

  const action = [
    ...unclosed.map(({ r, hit }) => item('Chưa đóng', r.name, r.name, `Trạng thái còn "${r.statusLine}" nhưng design.md đã có trong ${hit.head}. Đặt merged <hash> và xoá plan.md.`)),
    ...proposed.map((f) => {
      const by = requests.filter((r) => r.adrs.includes(f)).map((r) => r.name);
      return item('ADR chờ chốt', f, null, by.length ? `Link từ ${by.join(', ')}` : 'Không request nào link tới');
    }),
    ...requests.filter((r) => r.minors.length).map((r) => item('Minor còn mở', r.name, r.name, `${r.minors.length} minor chưa xử lý`)),
    ...blocked,
    ...requests.filter((r) => r.token === 'merged' && r.planFiles.length).map((r) => item('Plan sót', r.name, r.name, `Request đã merged nhưng còn ${r.planFiles.join(', ')} (W16)`)),
    ...requests.filter((r) => r.strays.length).map((r) => item('File làm việc sót', r.name, r.name, r.strays.slice(0, 6).join(', ') + (r.strays.length > 6 ? ` +${r.strays.length - 6}` : ''))),
    ...requests.filter((r) => !STATUSES.includes(r.token)).map((r) => item('Thiếu trạng thái', r.name, r.name, r.token ? `Token lạ "${r.token}"` : 'Không có dòng "- Trạng thái:" trong design.md, requirement.md hay brief.md')),
  ];
  const newestFirst = (a, b) => b.name.localeCompare(a.name);
  const open = requests.filter((r) => ['draft', 'approved', 'in-progress'].includes(r.token) && !unclosed.some((u) => u.r === r)).sort(newestFirst)
    .map((r) => ({ date: r.date, name: r.name, title: r.title, status: r.token, statusLine: r.statusLine, tasks: r.tasks, risks: r.risks, detail: { ...r.detail, specLines: [], delivered: null } }));
  const specs = readSpecs(docsRoot);
  const mergedReqs = requests.filter((r) => r.token === 'merged').sort(newestFirst);
  const pre = batchGit(git, [...new Set(mergedReqs.map((r) => r.hash).filter(Boolean))], docsRoot);
  const done = mergedReqs.map((r) => ({
    date: r.date, name: r.name, title: r.title, hash: r.hash,
    detail: { ...r.detail, specLines: specLinesOf(specs, r.name), delivered: deliveredOf({ hash: r.hash, acs: r.acs, git, cwd: docsRoot, pre }) },
  }));
  const since = new Date(now - SPEC_WINDOW_DAYS * DAY_MS).toISOString().slice(0, 10);
  const specChanges = specs.rows.filter((c) => c.date >= since).sort((a, b) => b.date.localeCompare(a.date));
  return { head, action, open, specChanges, done, aipErrors: readClusters(docsRoot) };
}

// CLI: --json và text chỉ đọc; --html ghi duy nhất <gốc repo chính>/.aip/review.html. Trả exit code.
export function runReview(args, { runsRoot, docsRoot, out, err, git, buildStatus, rename = fs.renameSync }) {
  const extra = [args._[1] !== undefined && '<request>', args.watch && '--watch', args.requests && '--requests', 'part' in args && '--part'].filter(Boolean);
  if (extra.length) { err(`--review không đi cùng ${extra.join(', ')}.`); return 2; }
  const model = buildReview({ docsRoot, runsRoot, git, buildStatus });
  if (args.html) {
    const dir = path.join(runsRoot, '.aip');
    const html = path.join(dir, 'review.html');
    fs.mkdirSync(dir, { recursive: true });
    // Trang chứa nội dung docs và git: bảo đảm git bỏ qua .aip như status.html.
    if (!fs.existsSync(path.join(dir, '.gitignore'))) fs.writeFileSync(path.join(dir, '.gitignore'), '*\n');
    const page = renderReviewHtml(model, { project: path.basename(docsRoot) });
    fs.writeFileSync(`${html}.tmp`, page);
    try {
      rename(`${html}.tmp`, html);
    } catch {
      // Windows: đích đang bị trình duyệt hay antivirus giữ thì rename lỗi EPERM; ghi trực tiếp thay vì thất bại.
      fs.writeFileSync(html, page);
      fs.rmSync(`${html}.tmp`, { force: true });
    }
    out(html);
    return 0;
  }
  out(args.json ? JSON.stringify(model, null, 2) : renderReviewText(model));
  return 0;
}

const TAB_LABELS = ['Cần bạn xử lý', 'Đang dở', 'Thay đổi spec 30 ngày', 'Đã xong', 'Lỗi của aip'];
const PAGE_SIZE = 15;
const GROUP_ORDER = [...Object.values(COMMIT_GROUPS), 'Khác'];

export function renderReviewText(model) {
  const out = [`aip status --review (${model.head ?? '?'})`];
  out.push(`${TAB_LABELS[0]}: ${model.action.length}`, ...model.action.map((a) => `  - [${a.kind}] ${a.item}${a.request && a.request !== a.item ? ` (${a.request})` : ''} — ${a.todo}`));
  out.push(`${TAB_LABELS[1]}: ${model.open.length}`, `${TAB_LABELS[2]}: ${model.specChanges.length}`, `${TAB_LABELS[3]}: ${model.done.length}`);
  if (model.aipErrors) out.push(`${TAB_LABELS[4]}: ${model.aipErrors.length}`);
  // Nội dung docs là dữ liệu không tin cậy: bỏ ký tự điều khiển để không chèn escape sequence vào terminal.
  return out.join('\n').replace(/\t/g, ' ').replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g, '');
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Escape trước, rồi mới dựng lại code và b; liên kết markdown chỉ giữ chữ nên không có href nào đi vào trang.
const md = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');

const CSS = `:root{--bg:#fff;--fg:#1d1d1f;--mut:#6b6b70;--line:#e5e5ea;--card:#f6f6f8;--warn:#b45309;--ok:#15803d;--acc:#2563eb}
@media(prefers-color-scheme:dark){:root{--bg:#141416;--fg:#ececf0;--mut:#9a9aa3;--line:#2c2c31;--card:#1c1c20;--warn:#f59e0b;--ok:#4ade80;--acc:#60a5fa}}
body{margin:0;background:var(--bg);color:var(--fg);font:14px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:980px;margin:0 auto;padding:28px 20px 60px}
h1{font-size:22px;margin:0}h2{font-size:16px;margin:32px 0 10px}h2 small,.sub,.s{color:var(--mut)}.s{font-size:12px}
.kpi{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:18px}
.kpi button{all:unset;cursor:pointer;background:var(--card);border-radius:10px;padding:12px 14px;border:2px solid transparent;color:var(--fg)}
.kpi button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.kpi button[aria-selected=true]{border-color:var(--acc)}.kpi b{display:block;font-size:24px}.kpi .w b{color:var(--warn)}
.tab[hidden],tr[hidden]{display:none}
table{width:100%;border-collapse:collapse}td,th{padding:8px 6px;border-bottom:1px solid var(--line);vertical-align:top;text-align:left}
th{font-weight:500;color:var(--mut);font-size:12px}.d{white-space:nowrap;color:var(--mut)}
.nw{width:1%; white-space:nowrap}
.tag{display:inline-block;font-size:11px;padding:1px 8px;border-radius:99px;border:1px solid var(--line);white-space:nowrap}.tag.w{color:var(--warn);border-color:var(--warn)}
code{font-size:12px}.note{background:var(--card);border-radius:8px;padding:10px 12px;color:var(--mut);font-size:13px}
details summary{cursor:pointer;color:var(--acc);font-size:12px;margin:4px 0 0}.det p,.det ul{margin:4px 0 8px}.det ul{padding-left:18px}.k{font-size:12px;font-weight:600;color:var(--mut);margin-top:6px}
.pager{display:flex;gap:10px;align-items:center;justify-content:flex-end;margin:10px 0;color:var(--mut);font-size:13px}
.pager button{border:1px solid var(--line);background:var(--card);color:var(--fg);border-radius:6px;padding:3px 10px;cursor:pointer}.pager button:disabled{opacity:.4;cursor:default}
.bar{height:6px;background:var(--line);border-radius:3px;width:80px;overflow:hidden}.bar i{display:block;height:100%;background:var(--ok)}`;

// Khối script cố định, không nội suy chuỗi từ docs hay git.
const SCRIPT = `const tabs=[...document.querySelectorAll('[role=tab]')];
function show(id){if(!document.getElementById(id))id=tabs[0].dataset.t;
for(const b of tabs){const on=b.dataset.t===id;b.setAttribute('aria-selected',on);document.getElementById(b.dataset.t).hidden=!on;}
history.replaceState(null,'','#'+id);}
tabs.forEach((b)=>b.addEventListener('click',()=>show(b.dataset.t)));
show(location.hash.slice(1));
for(const t of document.querySelectorAll('table.pg')){const size=Number(t.dataset.pageSize),rows=[...t.querySelectorAll('tr.r')],nav=t.nextElementSibling;
if(!nav||!nav.classList.contains('pager'))continue;
const pages=Math.ceil(rows.length/size),lbl=nav.querySelector('span'),prev=nav.querySelector('.prev'),next=nav.querySelector('.next');let p=0;
const render=()=>{rows.forEach((r,i)=>{r.hidden=Math.floor(i/size)!==p;});lbl.textContent='Trang '+(p+1)+'/'+pages+' · '+rows.length+' dòng';prev.disabled=p===0;next.disabled=p===pages-1;};
prev.onclick=()=>{p--;render();};next.onclick=()=>{p++;render();};render();}`;

const list = (label, items) => (items.length ? `<div class="k">${label}</div><ul>${items.map((i) => `<li>${md(i)}</li>`).join('')}</ul>` : '');

function deliveredBlock(d) {
  if (!d || d === 'unreadable') return '<p class="s">Không đọc được commit merge của request này.</p>';
  const groups = GROUP_ORDER.filter((k) => d.groups[k]).map((k) => {
    const v = d.groups[k];
    return `<div class="s"><b>${k}</b> (${v.length})</div><ul>${v.slice(0, 6).map((s) => `<li>${md(s)}</li>`).join('')}${v.length > 6 ? `<li class="s">… ${v.length - 6} commit khác</li>` : ''}</ul>`;
  });
  return `<p class="s">${esc(d.scale)}</p>${groups.join('')}`;
}

function detailBlock(it, isOpen) {
  const d = it.detail;
  const body = isOpen
    ? `<div class="k">Trạng thái</div><p>${md(it.statusLine ?? 'không rõ')}</p>${list('Hướng đã chốt', d.decided)}${list('Rủi ro và câu hỏi mở', d.risks)}`
    : `${list('Hệ thống làm được gì mới (spec sống)', d.specLines)}<div class="k">Việc đã giao (từ git)</div>${deliveredBlock(d.delivered)}`;
  return `<details class="det"><summary>Chi tiết</summary>${d.problem.length ? list('Vấn đề cần giải quyết', d.problem) : '<p class="s">Không tìm thấy mục "Vấn đề" trong design, requirement hay brief.</p>'}${body}${list('ADR', d.adrs)}<div class="s">Tài liệu giữ lại: ${d.docs.map((f) => `<code>docs/requests/${esc(it.name)}/${esc(f)}</code>`).join(' ') || 'không có'}</div></details>`;
}

// Bảng phân trang: dòng ngoài trang 1 ẩn sẵn, nhãn trang render ở server để trang đúng cả khi chưa chạy script.
function pagedTable(head, rows) {
  const pages = Math.ceil(rows.length / PAGE_SIZE);
  const table = `<table class="pg" data-page-size="${PAGE_SIZE}"><tr>${head}</tr>${rows.map((r, i) => `<tr class="r"${i >= PAGE_SIZE ? ' hidden' : ''}>${r}</tr>`).join('')}</table>`;
  const pager = rows.length > PAGE_SIZE ? `<div class="pager"><span>Trang 1/${pages} · ${rows.length} dòng</span><button type="button" class="prev" disabled>‹ Trước</button><button type="button" class="next">Sau ›</button></div>` : '';
  return table + pager;
}

export function renderReviewHtml(model, { project = '' } = {}) {
  const requestCell = (it, isOpen) => `<td><b>${esc(it.title)}</b><div class="s">${esc(it.name)}</div>${detailBlock(it, isOpen)}</td>`;
  const actionRows = model.action.map((a) => `<td><span class="tag w">${esc(a.kind)}</span></td><td><b>${esc(a.item)}</b>${a.request && a.request !== a.item ? `<div class="s">${esc(a.request)}</div>` : ''}</td><td>${esc(a.todo)}</td>`);
  const openRows = model.open.map((o) => `<td class="d">${esc(o.date)}</td>${requestCell(o, true)}<td class="nw"><span class="tag" title="${esc(o.statusLine ?? '')}">${esc(o.status)}</span></td><td class="nw">${o.tasks.total ? `<div class="bar"><i style="width:${Math.min(100, Math.round((100 * o.tasks.done) / o.tasks.total))}%"></i></div><span class="s">${o.tasks.done}/${o.tasks.total}</span>` : '<span class="s">chưa có plan</span>'}</td><td class="nw">${o.risks}</td>`);
  const specRows = model.specChanges.map((c) => `<td class="d">${esc(c.date)}</td><td>${esc(c.cap)}</td><td><span class="tag">${esc(c.act)}</span> ${esc(c.ids)}</td><td class="s">${esc(c.request)}</td>`);
  const doneRows = model.done.map((x) => `<td class="d">${esc(x.date)}</td>${requestCell(x, false)}<td class="nw"><code>${esc(x.hash ?? 'không rõ')}</code></td>`);
  const kinds = [...new Set(model.action.map((a) => a.kind))].map((k) => `${esc(k)}: ${model.action.filter((a) => a.kind === k).length}`).join(' · ');
  const section = (i, id, title, sub, content) => `<section class="tab" role="tabpanel" id="${id}"${i === 0 ? '' : ' hidden'}><h2>${title} <small>${sub}</small></h2>${content}</section>`;
  const none = '<p>Không có.</p>';
  const errors = model.aipErrors ?? null;
  const counts = [model.action.length, model.open.length, model.specChanges.length, model.done.length, ...(errors ? [errors.length] : [])];
  const ids = ['can-xu-ly', 'dang-do', 'he-thong', 'da-xong', 'loi-aip'].slice(0, counts.length);
  const errorRows = (errors ?? []).map((c) => `<td><code>${esc(c.id)}</code></td><td class="nw">${esc(c.score)}</td><td class="nw">${esc(c.count)}</td><td class="s">${esc(c.byCore)}</td><td class="nw"><span class="tag${c.status === 'mở' ? ' w' : ''}">${esc(c.status)}</span></td>`);
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Review${project ? ` — ${esc(project)}` : ''}</title><style>${CSS.replace('repeat(4,1fr)', `repeat(${counts.length},1fr)`)}</style></head><body><main>
<h1>Review${project ? ` — ${esc(project)}` : ''}</h1>
<div class="sub">Sinh từ docs/requests, docs/decisions, docs/specs và .aip/runs · nhánh hiện tại <code>${esc(model.head ?? '?')}</code></div>
<div class="kpi" role="tablist">${ids.map((id, i) => `<button role="tab" data-t="${id}" aria-selected="${i === 0}" class="${i === 0 && counts[0] ? 'w' : ''}"><b>${counts[i]}</b>${TAB_LABELS[i]}</button>`).join('')}</div>
${model.head === null ? '<p class="note">Không đọc được git: mục Chưa đóng và Việc đã giao không có dữ liệu.</p>' : ''}
${section(0, ids[0], TAB_LABELS[0], kinds || 'không có', actionRows.length ? pagedTable('<th>Loại</th><th>Mục</th><th>Việc cần làm</th>', actionRows) : none)}
${section(1, ids[1], TAB_LABELS[1], 'draft, approved, in-progress', openRows.length ? pagedTable('<th>Ngày</th><th>Request</th><th class="nw">Trạng thái</th><th class="nw">Task</th><th class="nw" title="Rủi ro và câu hỏi mở">Rủi ro</th>', openRows) : none)}
${section(2, ids[2], TAB_LABELS[2], 'spec sống', specRows.length ? pagedTable('<th>Ngày</th><th>Năng lực</th><th>Yêu cầu</th><th>Request</th>', specRows) : '<p>Không có thay đổi spec trong 30 ngày.</p>')}
${section(3, ids[3], TAB_LABELS[3], `${model.done.length} request merged`, doneRows.length ? pagedTable('<th>Ngày</th><th>Request</th><th class="nw">Merge</th>', doneRows) : none)}
${errors ? section(4, ids[4], TAB_LABELS[4], 'evolution/clusters.md', errorRows.length ? pagedTable('<th>Cụm</th><th class="nw">Điểm</th><th class="nw">Sự cố</th><th>Theo core</th><th class="nw">Trạng thái</th>', errorRows) : none) : ''}
</main><script>${SCRIPT}</script></body></html>
`;
}
