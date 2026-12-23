#!/usr/bin/env node
// Kiểm thư mục docs/requests/<ngày>-<slug>/: nguồn AC, ID AC, header plan.md, độ phủ AC bởi plan.md/tasks.md, AC nào chưa có test nhắc tới, mục "Ảnh hưởng spec" của design.md (W10–W14, W23 khi repo chưa có spec sống nào) và thư mục parts/ (Bảng part W19, AC trong design của part W20), khối `calc:` của AC tính lại bằng evalCalc (W22), dòng **UI dùng:** của task FE-UI (W24), request còn in-progress dù nhánh đã có trong HEAD (W25), ADR còn Proposed khi request đã merged (W26), file làm việc nằm trong thư mục request (W27), request merged thiếu evol.jsonl (W28), header **Kiểm thử:** (chung, BE, FE) sai giá trị (W30) và task thuộc phía "không viết test" ghi **TDD:** có (W31); task đó bỏ W7–W9.
// Cách dùng: <thư-mục> [--tests <path>…] [--base <ref>] [--strict]. --base <ref> bật W13 (spec bị ảnh hưởng chưa đổi kể từ ref) và giới hạn W7 vào dòng test thêm từ ref. Chỉ cảnh báo; exit 1 chỉ khi --strict mà có cảnh báo, exit 2 khi sai đối số.
// Chỉ dùng built-in của Node để chạy được ở project đích mà không cài thêm gì.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FILES = ['brief.md', 'requirement.md', 'design.md', 'plan.md', 'tasks.md'];
const AC_SOURCES = ['requirement.md', 'design.md'];
const AC_ID_RE = /^AC\d+\.\d+$/;
const AC_ANY_RE = /AC\d+\.\d+/g;
const AC_HEADING = 'tiêu chí chấp nhận';
// Test đặt tên AC theo từng ngôn ngữ (AC1.1, ac1_1, testAc1_1) nên nhận cả '.' lẫn '_'; lookaround chặn AC1.10 khớp nhầm AC1.1.
const TEST_AC_RE = /(?<!\d)AC(\d+)[._](\d+)(?!\d)/gi;
const TEST_PATH_RE = /(^|\/)(test|tests|__tests__|spec)(\/|$)|\.(test|spec)\.[^/]+$|_test\.[^/]+$|(^|\/)test_[^/]+\.py$|Test\.java$/;
const SKIP_DIRS = new Set(['node_modules', '.git', 'build', 'dist', 'target', '.venv']);

// Trả về mảng dòng đã chuẩn hóa; dòng trong khối ``` hoặc ~~~ thành '' để giữ nguyên số dòng gốc.
export function linesOf(text) {
  const raw = text.replace(/^\uFEFF/, '').normalize('NFC').replace(/\r\n?/g, '\n').split('\n');
  let fenced = false;
  return raw.map((l) => {
    if (/^\s*(```|~~~)/.test(l)) { fenced = !fenced; return ''; }
    return fenced ? '' : l;
  });
}

// Mục AC: heading H2–H4 chứa "Tiêu chí chấp nhận", tới heading cùng cấp hoặc cao hơn.
function parseAcs(lines) {
  const acs = [];
  let level = 0;
  lines.forEach((l, i) => {
    const h = l.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      const n = h[1].length;
      if (level && n <= level) level = 0;
      if (!level && n >= 2 && n <= 4 && h[2].toLowerCase().includes(AC_HEADING)) level = n;
      return;
    }
    if (!level) return;
    const m = l.match(/^\s*[-*]\s+(?:\[[ xX]\]\s*)?\*\*([^*]+)\*\*/);
    if (m) acs.push({ id: m[1].trim(), line: i + 1 });
  });
  return acs;
}

export function acIdsIn(text) {
  const ids = new Set();
  for (const m of text.matchAll(TEST_AC_RE)) ids.add(`AC${m[1]}.${m[2]}`);
  return ids;
}

// Vùng **Files:** = chính dòng đó + các dòng "- " liền sau; mục là test khi dòng "- Test:" hoặc đường dẫn khớp TEST_PATH_RE.
export function planTestPaths(planText) {
  const entries = [];
  const seen = new Set();
  let hasFiles = false;
  let inRegion = false;
  linesOf(planText).forEach((l, i) => {
    if (l.startsWith('**Files:**')) { hasFiles = true; inRegion = true; }
    else if (!inRegion || !/^\s*-\s/.test(l)) { inRegion = false; return; }
    const marked = /^\s*-\s*Test:/i.test(l);
    for (const m of l.matchAll(/`([^`]+)`/g)) {
      const p = m[1].trim().replace(/:\d+(?:-\d+)?(?:,\d+(?:-\d+)?)*$/, '');
      // Đoạn có khoảng trắng là lệnh (vd `npm test`), không phải đường dẫn.
      if (!p || /\s/.test(p) || seen.has(p) || !(marked || TEST_PATH_RE.test(p))) continue;
      seen.add(p);
      entries.push({ path: p, line: i + 1 });
    }
  });
  return { hasFiles, entries };
}

// Mục "Ảnh hưởng spec": heading H2 tới heading cùng cấp hoặc cao hơn; `lines` phải qua linesOf để bỏ khối code fence.
export function parseImpact(lines) {
  const res = { found: false, line: 0, none: null, entries: [] };
  let inside = false;
  lines.forEach((l, i) => {
    const h = l.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      if (h[1].length > 2) return;
      inside = h[1].length === 2 && h[2].toLowerCase().includes('ảnh hưởng spec');
      if (inside && !res.found) { res.found = true; res.line = i + 1; }
      return;
    }
    if (!inside) return;
    const none = l.match(/^\s*Không ảnh hưởng\s*:(.*)$/i);
    if (none) { res.none = { reason: none[1].trim() }; return; }
    const m = l.match(/^\s*[-*]\s+([^:\s][^:]*?)\s*:\s*(.*)$/);
    if (!m) return;
    const items = [...m[2].matchAll(/(thêm|đổi|bỏ)\s+R(\d+)/gi)].map((x) => ({ action: x[1].toLowerCase(), n: Number(x[2]) }));
    res.entries.push({ cap: m[1].replace(/^`+|`+$/g, ''), items, line: i + 1 });
  });
  return res;
}

// Ngày P7 (spec sống) thêm mục "Ảnh hưởng spec"; thư mục request dated trước ngày này không có mục đó nên không bị W10.
export const SPEC_SINCE = '2026-10-21';

// Ngày tự rà soát cuối workflow bắt đầu ghi evol.jsonl; request dated trước ngày này không bị W28. Hook evol-remind.mjs giữ bản chép (hook không import skill), test hợp đồng giữ hai giá trị bằng nhau.
export const EVOL_SINCE = '2026-12-08';

// Từ ngày này request merged còn minor chưa xử lý bị W29; request trước đó đã được dọn backlog một lần nên không bị.
export const MINOR_SINCE = '2026-12-08';
// Mục xong của `## Minor còn mở` kết thúc bằng "đã sửa <hash>)"; chữ "đã sửa" giữa mô tả không đủ.
const MINOR_DONE_RE = /đã sửa [0-9a-f]{7,40}\)[.\s]*$/i;

// Mục = dòng "- " cộng các dòng gập kế tiếp tới dòng trống hoặc heading; trả mục chưa xong kèm dòng đầu mục (1-based).
export function openMinors(text) {
  const lines = linesOf(text);
  const start = lines.findIndex((l) => /^## Minor còn mở\s*$/.test(l));
  if (start < 0) return [];
  const items = [];
  let folding = false;
  for (let i = start + 1; i < lines.length && !/^## /.test(lines[i]); i++) {
    const l = lines[i];
    if (/^\s*- /.test(l)) { items.push({ line: i + 1, text: l.trim() }); folding = true; }
    else if (!l.trim() || /^#/.test(l)) folding = false;
    else if (folding) items.at(-1).text += ` ${l.trim()}`;
  }
  return items.filter((m) => !MINOR_DONE_RE.test(m.text));
}

// Thư mục request chỉ có evol.jsonl (bugfix không có design) không phải request cần kiểm AC.
export function onlyEvolJsonl(names) {
  return names.length === 1 && names[0] === 'evol.jsonl';
}

// Từ ngày này thư mục request chỉ giữ tài liệu quyết định (W27); request trước đó đã có file làm việc nên không bị cảnh báo.
export const STRAY_SINCE = '2026-12-07';
const KEPT_REQUEST_ENTRIES = new Set(['brief.md', 'requirement.md', 'design.md', 'plan.md', 'report.md', 'evol.jsonl', 'tasks.md', 'parts', 'research']);

// Thư mục không có tiền tố ngày không có mốc để so với since nên bị bỏ qua hẳn; tệp dấu chấm (.gitkeep…) không phải file làm việc.
export function strayRequestFiles(dir, { since } = {}) {
  if (since) {
    const m = path.basename(path.resolve(dir)).match(/^(\d{4}-\d{2}-\d{2})-/);
    if (!m || m[1] < since) return [];
  }
  return fs.readdirSync(dir).filter((n) => !n.startsWith('.') && !KEPT_REQUEST_ENTRIES.has(n)).sort();
}

// Vòng đời một request: token đầu của dòng "- Trạng thái:" trong design.md.
export const STATUSES = ['draft', 'approved', 'in-progress', 'merged', 'abandoned'];
const STATUS_LINE_RE = /^-\s+Trạng thái\s*:/;

export function requestStatusToken(line) {
  if (!STATUS_LINE_RE.test(line)) return null;
  return line.replace(/^-\s+Trạng thái\s*:\s*/, '').split(/[\s—–]/)[0].toLowerCase();
}

// Dòng Trạng thái/Status của ADR là Proposed (`- Trạng thái: Proposed`, `**Status:** Proposed`); dòng mẫu `<Proposed | …>` không khớp.
const PROPOSED_RE = /^\s*(?:[-*]\s+)?\**(?:Trạng thái|Status)(?::\**|\**:)\s*\**\s*Proposed\b/im;
export const isProposedAdr = (text) => PROPOSED_RE.test(text);

const defaultGit = (args, cwd) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', timeout: 3000, stdio: ['ignore', 'pipe', 'ignore'] });

// Request còn `in-progress — nhánh <b>` mà HEAD là nhánh khác và design.md ở HEAD đã mang đúng dòng Trạng thái này → {branch, head}, ngược lại null.
// So với blob HEAD thay vì `merge-base`: squash hay fast-forward vẫn để nguyên dòng, còn file chưa commit thì không phải bằng chứng đã merge.
export function inProgressMergedInto({ designPath, git = defaultGit }) {
  try {
    const dir = path.dirname(designPath);
    const statusOf = (text) => linesOf(text).find((l) => STATUS_LINE_RE.test(l));
    const line = statusOf(fs.readFileSync(designPath, 'utf8'));
    if (line === undefined || requestStatusToken(line) !== 'in-progress') return null;
    const branch = line.match(/—\s*(?:PR\s+)?nhánh\s+(\S+)/)?.[1];
    if (!branch) return null;
    const head = git(['rev-parse', '--abbrev-ref', 'HEAD'], dir).trim();
    if (!head || head === 'HEAD' || head === branch) return null;
    const committed = statusOf(git(['show', 'HEAD:./design.md'], dir));
    if (committed === undefined || committed.trim() !== line.trim()) return null;
    return { branch, head };
  } catch { return null; }
}

// Loại task của plan.md; workflow vòng task dùng kind để chọn agent/skill (xem **Kind:** trong plan template).
export const TASK_KINDS = ['BE', 'FE-UI', 'FE-INT', 'E2E', 'DB', 'CT', 'DOCS', 'TOOLING'];

// TDD `có` chỉ cho kind có test đỏ-vì-hành-vi: FE-UI đỏ do thiếu import component, trái engineering-tdd. FE-INT (hook, nối data) đỏ bằng assertion.
export const TDD_ALLOWED_KINDS = ['BE', 'TOOLING', 'FE-INT'];

// Giá trị sau `**TDD:**`: `có` | `không — <lý do>`; trả { error } khi sai định dạng.
export function parseTddLine(line) {
  const v = line.trim();
  if (v === 'có') return { value: 'có' };
  const m = v.match(/^không(?:\s*—\s*(.*))?$/);
  if (!m) return { error: `TDD "${v}" không hợp lệ, cần "có" hoặc "không — <lý do>"` };
  const reason = (m[1] || '').trim();
  return reason ? { value: 'không', reason } : { error: 'TDD "không" thiếu lý do, cần "không — <lý do>"' };
}

const CALC_FNS = { floor: Math.floor, ceil: Math.ceil, round: Math.round, abs: Math.abs, min: Math.min, max: Math.max };
const CALC_ARITY = { floor: 1, ceil: 1, round: 1, abs: 1 };

// Bộ tính số học cho khối `calc:` của AC: tokenizer + đệ quy giảm dần; không eval/Function vì nội dung lấy từ tài liệu.
export function evalCalc(expr) {
  const toks = [];
  const re = /\s*(?:(\d+(?:\.\d+)?|\.\d+)|([a-z]+)|([-+*/%(),]))/y;
  let at = 0;
  while (at < expr.length) {
    if (/^\s*$/.test(expr.slice(at))) break;
    re.lastIndex = at;
    const m = re.exec(expr);
    if (!m) throw new Error(`ký tự không hợp lệ ở vị trí ${at + 1}`);
    toks.push(m[1] !== undefined ? { num: Number(m[1]) } : m[2] !== undefined ? { id: m[2] } : { op: m[3] });
    at = re.lastIndex;
  }
  let i = 0;
  const peek = (op) => toks[i]?.op === op;
  const take = (op) => { if (!peek(op)) throw new Error(`thiếu "${op}"`); i++; };
  const expr0 = () => {
    let v = term();
    while (peek('+') || peek('-')) v = toks[i++].op === '+' ? v + term() : v - term();
    return v;
  };
  const term = () => {
    let v = unary();
    while (peek('*') || peek('/') || peek('%')) {
      const op = toks[i++].op;
      const r = unary();
      v = op === '*' ? v * r : op === '/' ? v / r : v % r;
    }
    return v;
  };
  const unary = () => (peek('-') ? (i++, -unary()) : peek('+') ? (i++, unary()) : primary());
  const primary = () => {
    const t = toks[i++];
    if (!t) throw new Error('biểu thức thiếu toán hạng');
    if (t.num !== undefined) return t.num;
    if (t.op === '(') { const v = expr0(); take(')'); return v; }
    if (t.id !== undefined) {
      if (!Object.hasOwn(CALC_FNS, t.id)) throw new Error(`hàm "${t.id}" không được phép`);
      take('(');
      const args = [expr0()];
      while (peek(',')) { i++; args.push(expr0()); }
      take(')');
      if (CALC_ARITY[t.id] && args.length !== CALC_ARITY[t.id]) throw new Error(`hàm "${t.id}" cần ${CALC_ARITY[t.id]} đối số`);
      return CALC_FNS[t.id](...args);
    }
    throw new Error(`không mong đợi "${t.op}"`);
  };
  const v = expr0();
  if (i < toks.length) throw new Error('thừa ký hiệu sau biểu thức');
  if (!Number.isFinite(v)) throw new Error('kết quả không hữu hạn');
  return v;
}

export const PART_RE = /^\d{2}-[a-z0-9][a-z0-9-]*$/;
export const PART_STATUSES = ['chưa làm', 'đang làm', 'bỏ'];
const PART_PLAN_RE = /^parts\/[^/]+\/plan\.md$/;

const normRepo = (v) => (v === '—' || v === '-' ? '.' : v.replace(/\\/g, '/').replace(/^(\.\/)+/, '').replace(/(?<=.)\/+$/, '') || '.');

// Ổ đĩa (cả dạng "C:x"), gốc "/" hay UNC: chặn trước khi chạm đĩa hay gọi git, vì git mở đường dẫn UNC là truy cập mạng.
const ABSOLUTE_REPO_RE = /^(?:[\\/]|[A-Za-z]:)/;
const runGit = (args, cwd) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', timeout: 3000, stdio: ['ignore', 'pipe', 'ignore'] }).trim();

// Repo bare nhúng (HEAD, objects/, refs/ là file tracked) chạy được lệnh qua core.fsmonitor khi git tự nhận ra nó. Biến GIT_CONFIG_* truyền cả sang tiến trình con.
export function hardenGit(env = process.env) {
  const n = Number(env.GIT_CONFIG_COUNT) || 0;
  env[`GIT_CONFIG_KEY_${n}`] = 'safe.bareRepository';
  env[`GIT_CONFIG_VALUE_${n}`] = 'explicit';
  env.GIT_CONFIG_COUNT = String(n + 1);
}

export const OUTSIDE = Symbol('outside');
// Đường dẫn do tài liệu ghi: tuyệt đối/UNC không được chạm tới (stat UNC đã là một kết nối mạng), `..` không được ra khỏi `root`.
function leavesRoot(root, rel, from = root) {
  if (ABSOLUTE_REPO_RE.test(rel)) return true;
  const r = path.relative(root, path.resolve(from, rel));
  return r === '..' || r.startsWith(`..${path.sep}`) || path.isAbsolute(r);
}

// Git cũ hơn 2.38 bỏ qua safe.bareRepository: không gọi git trong thư mục con mà quy về tổ tiên gần nhất có `.git` (git không cho commit tên đó).
function repoHome(target, repo) {
  try { if (!fs.statSync(target).isDirectory()) return target; } catch { return target; }
  for (let d = target; ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, '.git'))) return d;
    // Thư mục git bare (thật hay nhúng, kể cả dạng commondir) bị từ chối, không quy ngầm về repo cha.
    const has = (n) => fs.existsSync(path.join(d, n));
    if (has('HEAD') && (has('commondir') || (has('objects') && has('refs')))) throw new Error(`repo ${repo} (${target}) không phải repo git`);
    // Không repo nào ở trên: giữ nguyên để git tự báo, aip status không coi là ô Repo sai.
    if (path.dirname(d) === d) return target;
  }
}

// Gốc nơi .aip/ của repo chứa `dir` nằm (cùng luật với workspace.mjs). Submodule có common-dir trong repo cha nên giữ toplevel của nó.
function ledgerHome(dir, git) {
  const common = git(['rev-parse', '--path-format=absolute', '--git-common-dir'], dir);
  return path.basename(common) === '.git' ? path.dirname(common) : git(['rev-parse', '--show-toplevel'], dir);
}

// Checkout chính để tính đường dẫn Repo. Repo bare + worktree: thư mục chứa .git không phải checkout, nên giữ toplevel đang đứng.
function mainCheckout(dir, git) {
  if (git(['config', '--type=bool', '--default=false', '--get', 'core.bare'], dir) === 'true') return git(['rev-parse', '--show-toplevel'], dir);
  return ledgerHome(dir, git);
}

// Chặn ô Repo không tương đối; gọi được khi chỉ cần kiểm ô mà chưa chạm repo.
export function assertRelativeRepo(repo) {
  if (ABSOLUTE_REPO_RE.test(repo)) throw new Error(`repo ${repo}: cột Repo phải là đường dẫn tương đối (vd ../web), không nhận đường dẫn tuyệt đối hay UNC`);
}

// Thư mục repo của part theo ô Repo, tính từ repo chứa design.md. Đường dẫn ra ngoài repo tính từ checkout chính vì trong worktree "../web"
// không còn cạnh repo; đường dẫn vào trong tính từ toplevel đang đứng để giữ submodule của worktree. Ném lỗi khi ô không phải đường dẫn tương đối.
export function partRepoDir(reqDir, repo, { git = runGit } = {}) {
  assertRelativeRepo(repo);
  let top;
  // design.md ngoài repo git (thư mục gom nhiều repo): tính từ thư mục chứa docs/requests/<request>/.
  try { top = path.resolve(git(['rev-parse', '--show-toplevel'], reqDir)); } catch { return repoHome(path.resolve(reqDir, '../../..', repo), repo); }
  const inside = path.resolve(top, repo);
  const rel = path.relative(top, inside);
  if (rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel)) return repoHome(inside, repo);
  return repoHome(path.resolve(mainCheckout(reqDir, git), repo), repo);
}

// Base của từng repo part: dòng "Repo <đường dẫn>: base <nhánh> <hash>" của ledger root/ (orchestrator.md, mục "Đa repo"); dòng sau cùng thắng.
function repoBases(reqDir) {
  const bases = new Map();
  // design.md ngoài repo git: ledger root nằm ở thư mục chứa docs/, nơi ledger.mjs được gọi.
  let home;
  try { home = ledgerHome(reqDir, runGit); } catch { home = path.resolve(reqDir, '../../..'); }
  let text;
  try { text = fs.readFileSync(path.join(home, '.aip', 'runs', path.basename(path.resolve(reqDir)), 'root', 'progress.md'), 'utf8'); } catch { return bases; }
  for (const l of text.split(/\r\n|\r|\n/)) {
    const m = l.match(/^Repo (.+?): base \S+ ([0-9a-f]{7,40})\s*$/);
    if (m) bases.set(normRepo(m[1].replace(/^`+|`+$/g, '')), m[2]);
  }
  return bases;
}

// Tên part được ghép vào đường dẫn ledger và plan, nên chỉ được là một đoạn đường dẫn.
export const safePartName = (name) => !/[\\/]/.test(name) && name !== '.' && name !== '..';

// Bảng part: chỉ bảng đầu tiên dưới heading H2 "Bảng part" (khớp đúng; heading lặp bị bỏ); dòng "|" đầu là tiêu đề cột, dòng phân cách bị bỏ. Ô thiếu thành '' để W19 báo thay vì bỏ im lặng.
export function parsePartTable(designText) {
  const lines = linesOf(designText);
  const res = { line: 0, rows: [] };
  let state = 0; // 0 chờ heading, 1 trong mục, 2 đã đọc xong
  let header = true;
  let seenRow = false;
  let repoCol = -1;
  const bare = (v) => v.trim().replace(/^`+|`+$/g, '');
  lines.forEach((l, i) => {
    if (state === 2) return;
    const h = l.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      if (state === 1) state = 2;
      else if (h[1].length === 2 && /^bảng part\s*$/i.test(h[2])) { state = 1; res.line = i + 1; }
      return;
    }
    if (state !== 1) return;
    if (!/^\s*\|/.test(l)) { if (seenRow) state = 2; return; }
    seenRow = true;
    const cells = l.trim().replace(/^\||\|$/g, '').split('|').map(bare);
    // Repo đọc theo tên cột như dispatch.mjs; bốn cột đầu vẫn theo vị trí.
    if (header) { header = false; repoCol = cells.findIndex((c) => c.toLowerCase() === 'repo'); return; }
    if (cells.every((c) => /^:?-+:?$/.test(c))) return;
    const deps = !cells[1] || cells[1] === '—' ? [] : cells[1].split(',').map(bare).filter(Boolean);
    res.rows.push({ part: cells[0], deps, group: cells[2] && cells[2] !== '—' ? cells[2] : null, status: cells[3] ?? '', line: i + 1 });
    if (repoCol >= 0) res.rows.at(-1).repo = normRepo(cells[repoCol] ?? '');
  });
  return res.line ? res : null;
}

const CAP_RE =/^[a-z0-9][a-z0-9-]*$/;
const REQ_ID_RE = /^[a-z0-9][a-z0-9-]*\/R[1-9]\d*$/;

// Đọc spec sống: yêu cầu nằm trong H2 "Yêu cầu"; link lấy toàn file vì bảng Lịch sử cũng trỏ về request. Dòng lạ (Cập nhật:, ghi chú) bị bỏ qua.
export function parseSpec(text, folder) {
  const lines = linesOf(text);
  const reqs = new Map();
  const problems = [];
  const links = [];
  let inReq = false;
  lines.forEach((l, i) => {
    const line = i + 1;
    for (const m of l.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (!/^#|^[a-z][a-z0-9+.-]+:/i.test(m[1])) links.push({ line, href: m[1] });
    }
    const h = l.match(/^(#{1,6})\s+(.*)$/);
    if (h) { inReq = h[1].length === 2 && h[2].trim().toLowerCase() === 'yêu cầu'; return; }
    if (!inReq) return;
    const m = l.match(/^\s*[-*]\s+(~~)?\*\*([^*]+)\*\*/);
    if (!m) return;
    const id = m[2].trim();
    if (!REQ_ID_RE.test(id)) { problems.push({ line, msg: `ID "${id}" sai định dạng, cần <năng-lực>/R<n>` }); return; }
    if (id.split('/')[0] !== folder) problems.push({ line, msg: `ID "${id}" có tiền tố khác tên thư mục "${folder}"` });
    if (reqs.has(id)) { problems.push({ line, msg: `ID "${id}" trùng với dòng ${reqs.get(id).line}` }); return; }
    reqs.set(id, { line, removed: !!m[1] && l.includes('đã bỏ bởi') });
  });
  return { reqs, problems, links };
}

// Lệnh ở bảng "## Lệnh kiểm" của quality-bar.md có Phạm vi toàn project (để trống cũng là toàn project).
export function suiteCommandsIn(qualityBar) {
  const body = qualityBar.replace(/\r\n/g, '\n').split(/^## Lệnh kiểm\s*$/m)[1]?.split(/^## /m)[0] ?? '';
  return body.split('\n').filter((l) => l.trim().startsWith('|')).slice(2)
    .map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.replace(/`/g, '').trim()))
    .filter(([cmd, , , scope]) => cmd && ['', 'toàn project'].includes((scope ?? '').toLowerCase()))
    .map(([cmd]) => cmd);
}

const TEST_RUNNER_RE = /^(?:pytest|jest|vitest|mocha|phpunit|rspec|ctest|tox|nox|--test)$/;
const NOT_TEST_RE = /^(?:eslint|prettier|stylelint|tsc|ruff|flake8|mypy|pyright|black|lint|build|typecheck|type-check|format)(?::|$)/;
const TEST_WORD_RE = /(?:^|[\\/:_-])(?:tests?|e2e)(?=$|[\\/:_.-])/;
// `Toàn project` trong quality-bar còn chứa build, lint, typecheck; W32 chỉ tính lệnh có chạy test.
function runsTests(command) {
  return command.split(/&&|\|\||;|\|/).some((part) => {
    const [tool = '', ...args] = part.trim().split(/\s+/);
    const name = tool.split(/[\\/]/).pop().replace(/\.(cmd|bat)$/, '');
    if (/^mvnw?$/.test(name)) {
      return !args.some((a) => /^-D(skipTests|maven\.test\.skip)(=true)?$/.test(a)) && args.some((a) => /^(test|integration-test|verify|package|install|deploy)$/.test(a));
    }
    if (/^gradlew?$/.test(name)) {
      const skipped = args.some((a, i) => /^(-x|--exclude-task)$/.test(args[i - 1]) && /(^|:)test$/.test(a));
      return !skipped && args.some((a) => /(^|:)(test|check|build)$/.test(a));
    }
    // Từ đầu tiên nói loại việc quyết định: `npm run lint -- test/` là lint, `npm run test:build` là test.
    const kind = [name, ...args.filter((a) => !a.startsWith('-') || a === '--test')].find((w) => TEST_RUNNER_RE.test(w) || NOT_TEST_RE.test(w) || TEST_WORD_RE.test(w));
    return kind !== undefined && !NOT_TEST_RE.test(kind);
  });
}

// Câu phủ định bỏ trước khi xét, nên "không chạy full suite" không tính.
const NEGATED_RUN_RE = /không\s+chạy(?:\s+lại)?\s+(?:full suite|`[^`]*`)/gi;
const runsSuite = (line, commands) => {
  const rest = line.replace(NEGATED_RUN_RE, '');
  return /full suite/i.test(rest) || [...rest.matchAll(/`([^`]+)`/g)].some((m) => commands.includes(m[1].trim()) && runsTests(m[1].trim()));
};

export function checkRequest(texts, { readTest, override, readSpec, linkExists, changedSpecs, legacy, partDirs, hasSpecs, mergedInto, readDecision, strays, requestName, hasEvol, noBase, suiteCommands = [] } = {}) {
  const warnings = [];
  const warn = (file, line, code, msg) => warnings.push({ file, line, code, msg });
  const lines = {};
  for (const f of FILES) if (typeof texts[f] === 'string') lines[f] = linesOf(texts[f]);
  // Khoá parts/<nn>-<slug>/plan.md cũng là plan: mọi kiểm plan chạy cho từng file với đúng tên file; sort để thứ tự cảnh báo ổn định.
  const partPlans = Object.keys(texts).filter((f) => PART_PLAN_RE.test(f) && typeof texts[f] === 'string').sort();
  for (const f of partPlans) lines[f] = linesOf(texts[f]);
  const planFiles = [...(lines['plan.md'] ? ['plan.md'] : []), ...partPlans];

  const acsBy = Object.fromEntries(AC_SOURCES.filter((f) => lines[f]).map((f) => [f, parseAcs(lines[f])]));
  const sources = AC_SOURCES.filter((f) => acsBy[f]?.length);

  // Request mới chỉ có brief.md (brainstorm xong, chưa viết design) chưa có AC để kiểm; báo W1 lúc này là cảnh báo giả.
  const briefOnly = !!lines['brief.md'] && !lines['requirement.md'] && !lines['design.md'] && !lines['tasks.md'] && !planFiles.length;
  if (!sources.length && !briefOnly) {
    warn(lines['design.md'] ? 'design.md' : 'requirement.md', 1, 'W1', 'Không có nguồn AC: cần mục "Tiêu chí chấp nhận" có AC trong requirement.md hoặc design.md');
  }
  if (sources.length > 1) {
    warn('design.md', acsBy['design.md'][0].line, 'W2', 'AC nằm ở cả requirement.md lẫn design.md; chỉ giữ ở một file');
  }

  const valid = new Map();
  for (const f of sources) {
    const seen = new Map();
    for (const ac of acsBy[f]) {
      if (!AC_ID_RE.test(ac.id)) {
        warn(f, ac.line, 'W4', `AC "${ac.id}" sai định dạng, cần AC<n>.<m> (vd AC1.1)`);
        continue;
      }
      if (seen.has(ac.id)) warn(f, ac.line, 'W3', `${ac.id} trùng với dòng ${seen.get(ac.id)}`);
      else seen.set(ac.id, ac.line);
      if (!valid.has(ac.id)) valid.set(ac.id, { file: f, line: ac.line });
    }
  }

  for (const pf of planFiles) {
    for (const field of ['Goal', 'Spec']) {
      if (!lines[pf].some((l) => l.startsWith(`**${field}:**`))) {
        warn(pf, 1, 'W5', `${pf} thiếu dòng **${field}:**`);
      }
    }
  }

  // Gate Kiểm thử: bản sao headerModes/testMode của plan-execution/scripts/task-brief.mjs (skill này chạy độc lập nên không import), đồng bộ bằng bộ vector của test-gate-side.pin.mjs.
  const SIDE = { BE: 'BE', DB: 'BE', CT: 'BE', 'FE-UI': 'FE', 'FE-INT': 'FE', E2E: 'FE' };
  const modes = {};
  for (const pf of planFiles) {
    const h = {};
    for (let j = 0; j < lines[pf].length && !/^###\s+Task\s+\d+/.test(lines[pf][j]); j++) {
      const g = lines[pf][j].match(/^\*\*Kiểm thử(?: (BE|FE))?:\*\*\s*(.*)$/);
      if (!g || Object.hasOwn(h, g[1] ?? 'all')) continue;
      const v = g[2].trim();
      const mode = v === 'TDD' ? 'TDD' : /^không viết test\s*—\s*\S/.test(v) ? 'none' : undefined;
      h[g[1] ?? 'all'] = mode;
      if (!mode) warn(pf, j + 1, 'W30', `**Kiểm thử${g[1] ? ` ${g[1]}` : ''}:** "${v}" không hợp lệ, cần "TDD" hoặc "không viết test — <lý do>" (lý do không rỗng)`);
    }
    modes[pf] = h;
  }
  const noTest = (pf, kind) => {
    const h = modes[pf];
    if (SIDE[kind]) return (h[SIDE[kind]] ?? h.all) === 'none';
    if (h.all) return h.all === 'none';
    const declared = [h.BE, h.FE].filter(Boolean);
    return declared.length > 0 && !declared.includes('TDD');
  };
  // Theo từng file: task không viết test, AC của chúng và của task viết test, dòng nằm trong task không viết test (W8, W9 bỏ qua).
  const testPlans = {};
  const testedAcs = new Set();
  const untestedAcs = new Set();

  // Task = heading "### Task <n>"; **Kind:** tính trong phạm vi tới heading #–### kế tiếp (linesOf đã bỏ khối code).
  for (const pf of planFiles) {
    const pl = lines[pf];
    const count = testPlans[pf] = { tasks: 0, untested: 0, skipLines: new Set() };
    pl.forEach((l, i) => {
      if (!/^###\s+Task\s+\d+/.test(l)) return;
      let kind;
      let tdd;
      let hasUi = false;
      const acs = [];
      let inStep = false;
      for (let j = i + 1; j < pl.length && !/^#{1,3}\s/.test(pl[j]); j++) {
        // Step là dòng checkbox cùng các dòng thụt đầu dòng nối tiếp nó.
        inStep = /^- \[[ xX]\] /.test(pl[j]) || (inStep && /^\s+\S/.test(pl[j]));
        if (inStep && runsSuite(pl[j], suiteCommands)) warn(pf, j + 1, 'W32', 'Step của task chạy full suite: chỉ chạy test hẹp, full suite để dành cho bước kết thúc nhánh');
        if (pl[j].startsWith('**Phủ AC:**')) acs.push(...(pl[j].match(AC_ANY_RE) || []));
        const m = pl[j].match(/^\*\*Kind:\*\*\s*(.*)$/);
        if (m && kind === undefined) kind = m[1].trim();
        const t = pl[j].match(/^\*\*TDD:\*\*\s*(.*)$/);
        if (t && !tdd) tdd = { line: j + 1, ...parseTddLine(t[1]) };
        const u = pl[j].match(/^\*\*UI dùng:\*\*\s*(.*)$/);
        if (u && u[1].trim()) hasUi = true;
      }
      if (kind === undefined) warn(pf, i + 1, 'W17', 'Task thiếu dòng **Kind:**');
      else if (!TASK_KINDS.includes(kind)) warn(pf, i + 1, 'W18', `Kind "${kind}" không hợp lệ, cần một trong: ${TASK_KINDS.join(' | ')}`);
      if (kind === 'FE-UI' && !hasUi) warn(pf, i + 1, 'W24', 'Task FE-UI thiếu dòng **UI dùng:** (component trong project-knowledge/ui-inventory.md sẽ dùng)');
      const skip = noTest(pf, kind);
      // DOCS không viết test: không tính là task có test, để phía không viết test không bị W7, W8 vì nó.
      const neutral = !skip && kind === 'DOCS';
      if (!neutral) count.tasks++;
      if (skip) {
        count.untested++;
        for (let j = i; j === i || (j < pl.length && !/^#{1,3}\s/.test(pl[j])); j++) count.skipLines.add(j);
      }
      if (!neutral) for (const a of acs) (skip ? untestedAcs : testedAcs).add(a);
      if (!tdd) return;
      if (tdd.error) warn(pf, tdd.line, 'W21', tdd.error);
      else if (tdd.value === 'có' && !TDD_ALLOWED_KINDS.includes(kind)) {
        warn(pf, tdd.line, 'W21', `TDD "có" chỉ hợp lệ với kind ${TDD_ALLOWED_KINDS.join(' | ')}, task này ${kind === undefined ? 'thiếu **Kind:**' : `là ${kind}`}`);
      }
      if (!tdd.error && tdd.value === 'có' && skip) {
        warn(pf, tdd.line, 'W31', 'Header Kiểm thử của plan ghi "không viết test" cho phía của task nên TDD "có" bị bỏ qua: xoá dòng này hoặc đổi header');
      }
    });
  }

  if (planFiles.length || lines['tasks.md']) {
    const covered = new Set();
    for (const pf of planFiles) for (const l of lines[pf]) if (l.startsWith('**Phủ AC:**')) for (const a of l.match(AC_ANY_RE) || []) covered.add(a);
    for (const l of lines['tasks.md'] || []) for (const a of l.match(AC_ANY_RE) || []) covered.add(a);
    for (const [id, at] of valid) {
      if (!covered.has(id)) warn(at.file, at.line, 'W6', `${id} chưa được task nào phủ (plan.md "**Phủ AC:**" hoặc tasks.md)`);
    }
  }

  // Chỉ chạy khi caller cấp readTest, để lời gọi cũ (chỉ truyền texts) giữ nguyên hành vi W1–W6.
  const allUntested = (pf) => (testPlans[pf].tasks ? testPlans[pf].untested === testPlans[pf].tasks : noTest(pf));
  if (readTest) {
    // Bảng part thiếu cột Repo mà mọi file cần sửa của part đều vắng là dấu hiệu part nằm ở repo khác. Xét Modify: vì lúc lập plan file test chưa có là thường.
    const rows = typeof texts['design.md'] === 'string' ? parsePartTable(texts['design.md'])?.rows ?? [] : [];
    if (rows.length && rows.every((r) => r.repo === undefined)) {
      for (const pf of partPlans) {
        if (rows.some((r) => `parts/${r.part}/plan.md` === pf && r.status === 'bỏ')) continue;
        const mods = lines[pf].flatMap((l, i) => (/^\s*-\s*Modify:/.test(l) ? [...l.matchAll(/`([^`]+)`/g)] : [])
          .map((m) => ({ path: m[1].trim().replace(/:\d+(?:-\d+)?(?:,\s*\d+(?:-\d+)?)*$/, ''), line: i + 1 }))
          .filter((m) => m.path && !/\s/.test(m.path)));
        if (mods.length && mods.every((m) => readTest(m.path, pf) === null)) warn(pf, mods[0].line, 'W9', 'Không file Modify: nào của part tồn tại; part ở repo khác thì điền cột Repo ở Bảng part của design.md');
      }
    }
    const contents = [];
    let run = true;
    if (override) {
      for (const p of override) { const c = readTest(p); if (c !== null) contents.push(c); }
    } else {
      for (const pf of planFiles) {
        if (allUntested(pf)) continue;
        const tested = lines[pf].map((l, i) => (testPlans[pf].skipLines.has(i) ? '' : l));
        const { hasFiles, entries } = planTestPaths(tested.join('\n'));
        if (hasFiles && !entries.length) {
          const at = tested.findIndex((l) => l.startsWith('**Files:**'));
          warn(pf, at + 1, 'W8', `${pf} không ghi file test nào trong **Files:**`);
        }
        for (const e of entries) {
          const c = readTest(e.path, pf);
          if (c === OUTSIDE) warn(pf, e.line, 'W9', `File test ${e.path} nằm ngoài repo nên không đọc`);
          else if (c === null) warn(pf, e.line, 'W9', `File test ${e.path} chưa tồn tại`);
          // false: file của part bỏ có repo không còn, không đọc và cũng không báo W9.
          else if (c !== false) contents.push(c);
        }
      }
      // W8/W9 đã báo thiếu file test; lúc lập plan test chưa có nên W7 cho mọi AC chỉ gây nhiễu (và không được xoá **Files:** để im).
      run = contents.length > 0;
    }
    // Mọi plan đều không viết test: AC không có test nào nhắc là đúng ý, W7 chỉ gây nhiễu.
    if (planFiles.length && planFiles.every(allUntested)) run = false;
    if (run) {
      const mentioned = new Set(contents.flatMap((c) => [...acIdsIn(c)]));
      // AC chỉ do task không viết test phủ thì không đòi test; request chỉ dùng dòng chung giữ cách tính cũ.
      const perSide = planFiles.some((pf) => 'BE' in modes[pf] || 'FE' in modes[pf]);
      for (const [id, at] of valid) if (!mentioned.has(id) && !(perSide && untestedAcs.has(id) && !testedAcs.has(id))) warn(at.file, at.line, 'W7', `${id} chưa có test nào nhắc tới`);
      for (const n of noBase ?? []) if (n.planFiles.some((pf) => !allUntested(pf))) warn('design.md', n.line, 'W7', n.msg);
    }
  }

  // Chỉ chạy khi caller cấp readSpec, để lời gọi cũ giữ nguyên hành vi W1–W9.
  if (readSpec && lines['design.md']) {
    const imp = parseImpact(lines['design.md']);
    if (legacy === true) { /* thư mục request cũ: miễn W10 */ } else if (!imp.found) warn('design.md', 1, 'W10', 'design.md thiếu mục "## Ảnh hưởng spec" (liệt kê năng lực bị ảnh hưởng hoặc "Không ảnh hưởng: <lý do>")');
    else if (!imp.entries.length && !imp.none?.reason) warn('design.md', imp.line, 'W10', 'Mục "Ảnh hưởng spec" cần ít nhất một dòng "- <năng-lực>: thêm|đổi|bỏ R<n>" hoặc "Không ảnh hưởng: <lý do>" với lý do không rỗng');
    // Xét theo việc có spec.md nào chưa chứ không theo chữ lý do hay README.md: chưa có spec nào thì mọi "Không ảnh hưởng" giữ vòng lặp không bao giờ có spec đầu tiên.
    else if (imp.none && hasSpecs === false) warn('design.md', imp.line, 'W23', 'Repo chưa có spec sống nào (docs/specs/<năng-lực>/spec.md) nên "Không ảnh hưởng" giữ spec sống trống mãi: chạy skill engineering-spec-backfill (plugin engineering) cho project đã có code, hoặc khai "- <năng-lực>: thêm R1" cho năng lực request này tạo');
    // Mỗi spec đọc và kiểm W14 một lần dù nhiều mục nhắc tới; tên sai định dạng không bao giờ tới readSpec để không đọc ngoài docs/specs.
    const cache = new Map();
    const load = (cap) => {
      if (cache.has(cap)) return cache.get(cap);
      const text = readSpec(cap);
      const spec = typeof text === 'string' ? parseSpec(text, cap) : null;
      cache.set(cap, spec);
      if (spec) {
        const file = `specs/${cap}/spec.md`;
        for (const p of spec.problems) warn(file, p.line, 'W14', p.msg);
        if (linkExists) for (const k of spec.links) {
          const found = linkExists(k.href.replace(/[#?].*$/, ''), cap);
          if (found === OUTSIDE) warn(file, k.line, 'W14', `Link "${k.href}" trỏ ra ngoài repo nên không kiểm`);
          else if (!found) warn(file, k.line, 'W14', `Link "${k.href}" không tồn tại`);
        }
      }
      return spec;
    };
    const staleReported = new Set();
    for (const e of imp.entries) {
      if (!CAP_RE.test(e.cap)) { warn('design.md', e.line, 'W11', `Tên năng lực "${e.cap}" không hợp lệ, cần khớp ^[a-z0-9][a-z0-9-]*$`); continue; }
      const spec = load(e.cap);
      if (!spec) { warn('design.md', e.line, 'W11', `Không có spec cho năng lực "${e.cap}" (docs/specs/${e.cap}/spec.md)`); continue; }
      // Chỉ chạy khi caller cấp changedSpecs (null = không có git/base ref hợp lệ → bỏ qua).
      if (changedSpecs && !changedSpecs.has(e.cap) && !staleReported.has(e.cap) && staleReported.add(e.cap)) warn('design.md', e.line, 'W13', `Năng lực "${e.cap}" được khai báo bị ảnh hưởng nhưng docs/specs/${e.cap}/spec.md chưa đổi kể từ base ref`);
      for (const it of e.items) {
        if (it.action === 'thêm') continue;
        const id = `${e.cap}/R${it.n}`;
        const r = spec.reqs.get(id);
        if (!r) warn('design.md', e.line, 'W12', `${it.action} R${it.n}: spec không có ${id}`);
        else if (it.action === 'bỏ' && !r.removed) warn('design.md', e.line, 'W12', `bỏ R${it.n}: ${id} chưa được gạch ngang kèm "đã bỏ bởi" trong spec`);
      }
    }
  }
  // Chỉ kiểm khi design.md có dòng "- Trạng thái:" để design cũ (không có dòng này) không bị cảnh báo hàng loạt.
  if (lines['design.md']) {
    const at = lines['design.md'].findIndex((l) => STATUS_LINE_RE.test(l));
    if (at >= 0) {
      const status = requestStatusToken(lines['design.md'][at]);
      if (!STATUSES.includes(status)) warn('design.md', at + 1, 'W15', `Trạng thái "${status}" không hợp lệ, cần một trong: ${STATUSES.join(' | ')}`);
      else if (status === 'merged' || status === 'abandoned') {
        for (const pf of planFiles) warn(pf, 1, 'W16', `Request đã ${status}: xoá ${pf} (checklist thực thi, không còn giá trị)`);
      }
      if (mergedInto) warn('design.md', at + 1, 'W25', `nội dung nhánh ${mergedInto.branch} đã có trong ${mergedInto.head}: nếu đã merge vào nhánh gốc, đặt "merged <hash>" và xoá plan.md`);
      // Chỉ link .md dưới docs/decisions mới tới readDecision; link ngoài thư mục này bị bỏ để không đọc file tuỳ ý.
      if (readDecision && (status === 'merged' || mergedInto)) {
        const seenAdr = new Set();
        for (const f of AC_SOURCES) {
          (lines[f] || []).forEach((l, idx) => {
            for (const m of l.matchAll(/\]\(([^)\s]+)\)/g)) {
              const href = path.posix.normalize(m[1].split('#')[0]);
              if (!href.startsWith('../../decisions/') || !href.endsWith('.md') || seenAdr.has(href)) continue;
              seenAdr.add(href);
              if (PROPOSED_RE.test(readDecision(href) ?? '')) warn(f, idx + 1, 'W26', `ADR ${path.posix.basename(href)} còn Proposed khi request đã merged: người chốt Status (engineering-adr)`);
            }
          });
        }
      }
      // Chỉ cảnh báo khi lời gọi khai rõ hasEvol === false: lời gọi cũ (không truyền tuỳ chọn) giữ nguyên đầu ra.
      const day = /^(\d{4}-\d{2}-\d{2})-/.exec(requestName ?? '')?.[1];
      if (status === 'merged' && hasEvol === false && day && day >= EVOL_SINCE) {
        warn('design.md', at + 1, 'W28', 'Request đã merged nhưng chưa có evol.jsonl: chạy tự rà soát (plan-execution/references/self-review.md) hoặc ghi dòng measure với skipped: true');
      }
      if (status === 'merged' && day && day >= MINOR_SINCE) {
        for (const m of openMinors(texts['design.md'])) warn('design.md', m.line, 'W29', `Request đã merged nhưng minor chưa xử lý: "${m.text.slice(2, 62)}…": phân loại vào "## Minor đã phân loại" hoặc ghi "(đã sửa <hash>)" (plan-execution/references/minor-triage.md)`);
      }
    }
  }

  for (const name of strays ?? []) warn(name, 1, 'W27', `${name}: file làm việc nằm ngoài tài liệu quyết định; chuyển sang .aip/runs/<request>/`);
  // Request không có parts/ và không có Bảng part thì không có gì để kiểm: output phải y hệt trước khi có tính năng part.
  const dirs = [...new Set(partDirs ?? Object.keys(texts).map((k) => k.match(/^parts\/([^/]+)\//)?.[1]).filter(Boolean))].sort();
  const table = typeof texts['design.md'] === 'string' ? parsePartTable(texts['design.md']) : null;
  if (dirs.length || table) {
    const byName = new Map();
    for (const r of table?.rows ?? []) if (!byName.has(r.part)) byName.set(r.part, r);
    const depsOf = (p) => (byName.get(p)?.deps ?? []).filter((d) => d !== p);
    const onCycle = (p) => {
      const seenDeps = new Set();
      for (const stack = depsOf(p); stack.length;) {
        const d = stack.pop();
        if (d === p) return true;
        if (!seenDeps.has(d) && seenDeps.add(d)) stack.push(...depsOf(d));
      }
      return false;
    };
    const seen = new Set();
    for (const r of table?.rows ?? []) {
      if (seen.has(r.part)) warn('design.md', r.line, 'W19', `Part "${r.part}" trùng tên với hàng trước trong Bảng part`);
      seen.add(r.part);
      if (!PART_RE.test(r.part)) warn('design.md', r.line, 'W19', `Part "${r.part}" sai định dạng, cần <nn>-<part-slug> (vd 01-a)`);
      // Part đã merged hoặc bỏ không còn chạy: plan của nó được phép xoá (W16 đòi xoá khi request merged).
      else if (typeof texts[`parts/${r.part}/plan.md`] !== 'string' && ['chưa làm', 'đang làm'].includes(r.status)) warn('design.md', r.line, 'W19', `Part "${r.part}" không có parts/${r.part}/plan.md`);
      for (const d of r.deps) {
        if (d === r.part) warn('design.md', r.line, 'W19', `Part "${r.part}" phụ thuộc chính nó`);
        else if (!byName.has(d)) warn('design.md', r.line, 'W19', `Part "${r.part}" phụ thuộc "${d}" không có trong Bảng part`);
        // Part bị phụ thuộc đã merged hoặc bỏ thì không còn chạy, nên không có song song thật với part này.
        else if (r.group && byName.get(d).group?.toLowerCase() === r.group.toLowerCase() && byName.get(d).status !== 'bỏ' && !/^merged\s/.test(byName.get(d).status)) warn('design.md', r.line, 'W19', `Part "${r.part}" phụ thuộc "${d}" cùng nhóm Song song ${r.group}: part phụ thuộc phải chạy sau, không cùng nhóm`);
      }
      if (byName.get(r.part) === r && onCycle(r.part)) warn('design.md', r.line, 'W19', `Part "${r.part}" nằm trong chu trình Phụ thuộc: không có thứ tự chạy hợp lệ`);
      if (!PART_STATUSES.includes(r.status) && !/^merged\s+\S+$/.test(r.status)) warn('design.md', r.line, 'W19', `Part "${r.part}" có Trạng thái "${r.status}" không hợp lệ, cần: ${PART_STATUSES.join(' | ')} | merged <hash>`);
    }
    for (const d of dirs) if (!byName.has(d)) warn(`parts/${d}`, 1, 'W19', `Thư mục parts/${d}/ không có trong Bảng part${table ? '' : ' (design.md thiếu mục "## Bảng part")'}`);
  }
  // AC chỉ ở gốc request để ID duy nhất toàn request; design của part nhắc AC<n>.<m> là dấu hiệu AC bị khai báo lặp.
  for (const f of Object.keys(texts).sort()) {
    if (!/^parts\/[^/]+\/design\.md$/.test(f) || typeof texts[f] !== 'string') continue;
    const at = linesOf(texts[f]).findIndex((l) => (l.match(AC_ANY_RE) || []).length);
    if (at >= 0) warn(f, at + 1, 'W20', 'design của part không được chứa AC<n>.<m>: AC chỉ khai báo ở requirement.md/design.md gốc');
  }
  // Chỉ kiểm khối `calc:` có mặt; không đòi AC có số phải có calc vì số còn là ID, ngày, mã HTTP.
  const calcFiles = [...AC_SOURCES, ...Object.keys(texts).filter((f) => /^parts\/[^/]+\/design\.md$/.test(f)).sort()];
  for (const f of calcFiles) {
    if (typeof texts[f] !== 'string') continue;
    (lines[f] || linesOf(texts[f])).forEach((l, idx) => {
      for (const m of l.matchAll(/`calc:([^`]*)`/g)) {
        const eq = m[1].lastIndexOf('=');
        const raw = eq < 0 ? '' : m[1].slice(eq + 1).trim();
        // Chỉ bỏ qua khối rỗng (câu văn nhắc tên `calc:`) hoặc mẫu có một vế đúng là chỗ trống (<biểu thức>, …, <số>); vế rỗng thật (`2 + 2 =`, `= 4`) vẫn là lỗi.
        const blank = (s) => /^(<biểu thức>|<kết quả>|<số>|…)$/.test(s.trim());
        if (!m[1].trim() || (eq < 0 ? blank(m[1]) : blank(m[1].slice(0, eq)) || blank(raw))) continue;
        // Thập phân dùng '.'; dấu phẩy chỉ nhận ở nhóm hàng nghìn để "1,5" không bị đọc thành 15.
        const written = /^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(raw) ? raw.replace(/,/g, '') : raw;
        let got;
        let err = eq < 0 ? 'thiếu "= <kết quả>"' : !/^-?(\d+(\.\d+)?|\.\d+)$/.test(written) ? `kết quả "${written}" không phải số` : null;
        if (!err) { try { got = evalCalc(m[1].slice(0, eq)); } catch (e) { err = e.message; } }
        if (err) warn(f, idx + 1, 'W22', `calc: biểu thức không hợp lệ (${err})`);
        else if (Math.abs(got - Number(written)) > 1e-9) warn(f, idx + 1, 'W22', `calc ghi ${written} nhưng tính ra ${got}`);
      }
    });
  }
  return warnings;
}

// Gốc project = tổ tiên gần nhất có .git (file hay thư mục); path trong plan được resolve theo gốc này.
function projectRoot(dir, fallback = process.cwd()) {
  for (let d = path.resolve(dir); ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, '.git'))) return d;
    if (path.dirname(d) === d) return fallback;
  }
}

// Tập năng lực có <specsDir>/<cap>/spec.md đổi (kể cả file mới chưa track) kể từ ref; mọi lỗi git → null để W13 im lặng.
// Pathspec lấy theo specsDir thật (readSpec cũng resolve ở đó) nên bố cục lồng repo/pkg/docs/... không bị W13 giả.
function changedSpecsSince(dir, ref, specsDir) {
  const root = projectRoot(dir, null);
  if (!root) return null;
  const rel = path.relative(root, specsDir).split(path.sep).join('/');
  if (!rel || rel.startsWith('..')) return null;
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  try {
    const out = (...args) => git(...args).split(/\r?\n/);
    const names = [...out('diff', '--name-only', ref, '--', rel), ...out('ls-files', '--others', '--exclude-standard', '--', rel)];
    const caps = new Set();
    const prefix = `${rel}/`;
    for (const n of names) {
      const p = n.trim();
      const m = p.startsWith(prefix) && p.slice(prefix.length).match(/^([^/]+)\/spec\.md$/);
      if (m) caps.add(m[1]);
    }
    return caps;
  } catch { return null; }
}

// Trả '' cho file nhị phân hoặc đọc lỗi để không làm hỏng cả lượt kiểm; null chỉ khi path không tồn tại.
function readTestFrom(root) {
  const readFile = (p) => {
    try {
      const buf = fs.readFileSync(p);
      return buf.subarray(0, 8192).includes(0) ? '' : buf.toString('utf8');
    } catch { return ''; }
  };
  const readDir = (p) => {
    let ents;
    try { ents = fs.readdirSync(p, { withFileTypes: true }); } catch { return ''; }
    return ents.map((e) => {
      const q = path.join(p, e.name);
      if (e.isDirectory()) return SKIP_DIRS.has(e.name) ? '' : readDir(q);
      return e.isFile() ? readFile(q) : '';
    }).join('\n');
  };
  return (rel) => {
    const p = path.resolve(root, rel);
    let st;
    try { st = fs.statSync(p); } catch { return null; }
    return st.isDirectory() ? readDir(p) : readFile(p);
  };
}

// --base: file test dùng chung còn ID AC của request khác, nên chỉ dòng thêm từ ref và file chưa track mới phủ AC (W7).
// Lỗi git (ref không có, không phải repo) → đọc cả file như khi không có --base.
function readTestSince(root, ref, readTest) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  return (rel) => {
    const full = readTest(rel);
    if (full === null) return null;
    try {
      const added = git('diff', '--unified=0', '--no-color', ref, '--', rel).split(/\r?\n/)
        .filter((l) => l.startsWith('+') && !l.startsWith('+++')).map((l) => l.slice(1));
      const untracked = git('ls-files', '--others', '--exclude-standard', '--', rel).split(/\r?\n/)
        .filter(Boolean).map((p) => readTest(p) ?? '');
      return [...added, ...untracked].join('\n');
    } catch { return full; }
  };
}

const hasCommit = (cwd, ref) => { try { runGit(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], cwd); return true; } catch { return false; } };

export function main(argv) {
  const usage = () => { console.error('Cách dùng: node check-request.mjs <thư-mục-request> [--tests <path>…] [--base <ref>] [--strict]'); return 2; };
  let dir;
  let strict = false;
  let tests;
  let collecting = false;
  let since = 0;
  let base;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--base') {
      if (collecting && !since) return usage();
      collecting = false;
      // ref không được bắt đầu bằng '-' để git không đọc nó như một option.
      const v = argv[++i];
      if (v === undefined || v === '' || v.startsWith('-') || base !== undefined) return usage();
      base = v;
    } else if (a === '--tests') {
      if (collecting && !since) return usage();
      tests ??= [];
      collecting = true;
      since = 0;
    } else if (a === '--strict') {
      if (collecting && !since) return usage();
      strict = true;
      collecting = false;
    } else if (a.startsWith('--')) return usage();
    else if (collecting) { tests.push(a); since++; }
    else if (dir === undefined) dir = a;
    else return usage();
  }
  if (dir === undefined || (collecting && !since)) return usage();
  const cwd = process.cwd();
  const override = tests?.map((p) => path.resolve(cwd, p));
  for (const p of override || []) {
    if (!fs.existsSync(p)) { console.error(`--tests: không tìm thấy ${p}`); return usage(); }
  }
  try {
    if (!fs.statSync(dir).isDirectory()) throw new Error('không phải thư mục');
  } catch (e) {
    console.error(`Không đọc được thư mục ${dir}: ${e.message}`);
    return usage();
  }
  let names = [];
  try { names = fs.readdirSync(dir); } catch { /* lỗi đọc thư mục bị bắt ở các bước sau */ }
  if (onlyEvolJsonl(names)) { console.log('0 cảnh báo'); return 0; }
  const texts = {};
  for (const f of FILES) {
    const p = path.join(dir, f);
    if (!fs.existsSync(p)) continue;
    try { texts[f] = fs.readFileSync(p, 'utf8'); } catch (e) { console.error(`Không đọc được ${p}: ${e.message}`); return 2; }
  }
  // Chỉ một cấp parts/<x>/; tên thư mục lấy từ readdir để thư mục rỗng vẫn bị W19 nếu ngoài Bảng part.
  const partDirs = [];
  try {
    for (const e of fs.readdirSync(path.join(dir, 'parts'), { withFileTypes: true })) if (e.isDirectory()) partDirs.push(e.name);
  } catch { /* không có parts/ */ }
  partDirs.sort();
  for (const d of partDirs) {
    for (const n of ['plan.md', 'design.md']) {
      const p = path.join(dir, 'parts', d, n);
      if (!fs.existsSync(p)) continue;
      try { texts[`parts/${d}/${n}`] = fs.readFileSync(p, 'utf8'); } catch (e) { console.error(`Không đọc được ${p}: ${e.message}`); return 2; }
    }
  }
  const specsDir = path.resolve(dir, '..', '..', 'specs');
  const readSpec = (cap) => {
    const p = path.resolve(specsDir, cap, 'spec.md');
    if (path.relative(specsDir, p).startsWith('..')) return null;
    try { return fs.readFileSync(p, 'utf8'); } catch { return null; }
  };
  const linkRoot = projectRoot(dir, null) ?? path.resolve(dir, '../../..');
  const linkExists = (href, cap) => {
    const from = path.resolve(specsDir, cap);
    return leavesRoot(linkRoot, href, from) ? OUTSIDE : fs.existsSync(path.resolve(from, href));
  };
  // Thư mục không có tiền tố ngày coi là cũ (không rõ tuổi thì không cảnh báo).
  const dated = path.basename(path.resolve(dir)).match(/^(\d{4}-\d{2}-\d{2})-/);
  const legacy = !dated || dated[1] < SPEC_SINCE;
  const root = projectRoot(dir);
  const readerAt = (at) => (base === undefined ? readTestFrom(at) : readTestSince(at, base, readTestFrom(at)));
  const readRoot = readerAt(root);
  // Part ở repo khác (cột Repo): đường dẫn test tính từ toplevel repo đó, cùng cách với dispatch.mjs; part không còn plan thì bỏ qua.
  const foreign = new Map();
  const rootFor = new Map();
  const bases = base === undefined ? new Map() : repoBases(dir);
  // Theo repo, không theo part: một repo thiếu base chỉ cảnh báo một lần.
  const noBase = new Map();
  for (const r of parsePartTable(texts['design.md'] ?? '')?.rows ?? []) {
    const planFile = `parts/${r.part}/plan.md`;
    if (!r.repo || r.repo === '.') continue;
    // Ô Repo sai bị chặn cả khi part chưa có plan.
    if (r.status !== 'bỏ') {
      try { assertRelativeRepo(r.repo); } catch (e) { console.error(`part ${r.part}: ${e.message}`); return 2; }
    }
    if (typeof texts[planFile] !== 'string') continue;
    let at;
    try {
      at = partRepoDir(dir, r.repo);
      at = runGit(['rev-parse', '--show-toplevel'], at);
    } catch (e) {
      // Part bỏ không chạy nữa: repo không dùng được thì không đọc file test của nó.
      if (r.status === 'bỏ') { foreign.set(planFile, () => false); continue; }
      console.error(at === undefined ? `part ${r.part}: ${e.message}` : `repo ${r.repo} (${at}) của part ${r.part} không phải repo git`);
      return 2;
    }
    rootFor.set(planFile, at);
    if (base === undefined) { foreign.set(planFile, readTestFrom(at)); continue; }
    const ref = [bases.get(r.repo), base].find((x) => x && hasCommit(at, x));
    if (ref === undefined && r.status !== 'bỏ' && !tests) {
      if (!noBase.has(r.repo)) {
        noBase.set(r.repo, { planFiles: [], line: r.line, msg: `repo ${r.repo} không có base để so (ref ${base} không có ở repo đó, ledger root/ không có dòng "Repo ${r.repo}: base <nhánh> <hash>" dùng được): đã đọc cả file test, ID AC cũ có thể làm W7 bỏ sót` });
      }
      noBase.get(r.repo).planFiles.push(planFile);
    }
    foreign.set(planFile, ref === undefined ? readTestFrom(at) : readTestSince(at, ref, readTestFrom(at)));
  }
  // Không có planFile là đường dẫn --tests do người dùng gõ: đọc tuỳ ý.
  const readTest = (rel, planFile) => (planFile !== undefined && leavesRoot(rootFor.get(planFile) ?? root, rel) ? OUTSIDE : (foreign.get(planFile) ?? readRoot)(rel));
  // Chỉ README.md hay thư mục rỗng chưa phải spec: bootstrap cần ít nhất một <năng-lực>/spec.md.
  let hasSpecs = false;
  try { hasSpecs = fs.readdirSync(specsDir, { withFileTypes: true }).some((e) => e.isDirectory() && fs.existsSync(path.join(specsDir, e.name, 'spec.md'))); } catch { /* chưa có docs/specs/ */ }
  const hasEvol = fs.existsSync(path.join(dir, 'evol.jsonl'));
  let strays = [];
  try { strays = strayRequestFiles(dir, { since: STRAY_SINCE }); } catch { /* không đọc được thư mục thì bỏ W27 */ }
  const decisionsDir = path.resolve(dir, '..', '..', 'decisions');
  const readDecision = (href) => {
    const p = path.resolve(dir, href);
    if (path.relative(decisionsDir, p).startsWith('..') || path.extname(p) !== '.md') return null;
    try { return fs.readFileSync(p, 'utf8'); } catch { return null; }
  };
  const mergedInto = inProgressMergedInto({ designPath: path.join(dir, 'design.md') });
  let suiteCommands = [];
  try { suiteCommands = suiteCommandsIn(fs.readFileSync(path.join(root, 'project-knowledge', 'quality-bar.md'), 'utf8')); } catch { /* thiếu file thì W32 chỉ xét cụm "full suite" */ }
  const warnings = checkRequest(texts, { legacy, partDirs, readTest, override, readSpec, linkExists, hasSpecs, requestName: path.basename(path.resolve(dir)), hasEvol, mergedInto, readDecision, strays, changedSpecs: base === undefined ? null : changedSpecsSince(dir, base, specsDir), noBase: [...noBase.values()], suiteCommands });
  for (const w of warnings) console.log(`WARN ${w.file}:${w.line} [${w.code}] ${w.msg}`);
  console.log(`${warnings.length} cảnh báo`);
  return strict && warnings.length ? 1 : 0;
}

// realpath vì trên Windows skill được cài qua junction: argv[1] là đường dẫn junction còn import.meta.url là đường dẫn thật.
const invoked = (() => {
  try { return !!process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href; } catch { return false; }
})();
if (invoked) {
  hardenGit();
  process.exitCode = main(process.argv.slice(2));
}
