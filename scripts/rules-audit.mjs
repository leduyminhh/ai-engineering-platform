#!/usr/bin/env node
// Đo lại mức tuân thủ rule trên các project dùng aip từ transcript Claude Code, chỉ đọc, không ghi, không mạng.
// Đếm từ transcript (&& trong lệnh Bash theo rule 8 đã nạp hay chưa, skill-first), gom project, trailer, baseline; chạy với --help để xem cờ và hạn chế.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { baselineStatus, importsAgentsMd, extractBaselineBlock, BEGIN } from '../cli/lib/managed-block.mjs';
import { parseSince } from '../cli/lib/transcript-usage.mjs';

const RULE8_RE = /One Bash command per call|Một lệnh Bash|Không nối lệnh bằng/;
const ACTION_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit']);
const HEREDOC_RE = /<<-?\s*(['"]?)([A-Za-z_]\w*)\1([^\n]*)\n[\s\S]*?\n[ \t]*\2[ \t]*(?=\n|$)/g;
const QUOTED_RE = /'[^']*'|"(?:\\.|[^"\\])*"/g;

// shortcut: không hiểu cú pháp shell đầy đủ ($(...), comment #, here-string), đủ cho đo tỷ lệ; nâng cấp khi sai số đáng kể.
export function countChain(command) {
  const plain = String(command ?? '').replace(HEREDOC_RE, '<<HEREDOC$3').replace(QUOTED_RE, '""');
  return plain.includes('&&');
}

export function analyzeSession(lines, { sidechain = false } = {}) {
  let instructions = '';
  const bash = { total: 0, chain: 0 };
  const seen = new Set();
  let skillSeen = false;
  let skillFirst = 'na';

  for (const line of lines) {
    let j;
    try { j = JSON.parse(line); } catch { continue; }
    if (j?.type === 'attachment' && j.attachment?.type === 'instructions') {
      for (const f of j.attachment.files ?? []) instructions += `\n${f?.content ?? ''}`;
      continue;
    }
    if (j?.type !== 'assistant' || !Array.isArray(j.message?.content)) continue;
    for (const b of j.message.content) {
      if (b?.type !== 'tool_use' || seen.has(b.id)) continue;
      seen.add(b.id);
      const command = b.input?.command;
      if (b.name === 'Bash') {
        bash.total++;
        if (countChain(command)) bash.chain++;
      }
      if (b.name === 'Skill') skillSeen = true;
      const isAction = ACTION_TOOLS.has(b.name) || (b.name === 'Bash' && /\bgit\s+commit\b/.test(command ?? ''));
      if (isAction && skillFirst === 'na' && !sidechain) skillFirst = skillSeen ? 'applicable-passed' : 'applicable-failed';
    }
  }
  return { sidechain, rule8Loaded: RULE8_RE.test(instructions), bash, skillFirst };
}

export function aggregate(sessions) {
  const chain = { mainLoaded: { total: 0, chain: 0 }, mainNot: { total: 0, chain: 0 }, subLoaded: { total: 0, chain: 0 }, subNot: { total: 0, chain: 0 } };
  const skillFirst = { applicable: 0, passed: 0 };
  for (const s of sessions) {
    const cell = chain[`${s.sidechain ? 'sub' : 'main'}${s.rule8Loaded ? 'Loaded' : 'Not'}`];
    cell.total += s.bash.total;
    cell.chain += s.bash.chain;
    if (s.skillFirst !== 'na') skillFirst.applicable++;
    if (s.skillFirst === 'applicable-passed') skillFirst.passed++;
  }
  return { chain, skillFirst };
}

const HEAD_BYTES = 2 * 1024 * 1024;
const HEAD_LINES = 400;
const AIP_MARK_RE = /AIP — quy tắc nền|using-aip|core:git-workflow|AI-ENGINEERING:BEGIN/;
const WORKTREE_RE = /^(.*?)[\\/]\.claude[\\/]worktrees[\\/][^\\/]+(?:[\\/].*)?$/;
const TRAILER_RE = /^co-authored-by:/im;
const HOOK_DATE = '2026-11-24';

const norm = (p) => {
  const s = p.replace(/\\/g, '/').replace(/\/+$/, '');
  return process.platform === 'win32' ? s.toLowerCase() : s;
};
const entries = (dir) => { try { return fs.readdirSync(dir, { withFileTypes: true }); } catch { return []; } };
const readIf = (file) => { try { return fs.readFileSync(file, 'utf8'); } catch { return null; } };
const isTemp = (p) => { const n = norm(p); return n.startsWith(`${norm(os.tmpdir())}/`) || /\/scratchpad(\/|$)/.test(n); };

// shortcut: chỉ đọc 2 MB đầu mỗi transcript; dòng instructions lớn hơn mức đó có thể làm sót dấu aip, nâng HEAD_BYTES khi thấy sót.
function headLines(file) {
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(HEAD_BYTES);
    const n = fs.readSync(fd, buf, 0, HEAD_BYTES, 0);
    return buf.toString('utf8', 0, n).split('\n').slice(0, HEAD_LINES);
  } catch { return []; } finally { if (fd !== undefined) fs.closeSync(fd); }
}

function cwdOf(lines) {
  for (const line of lines) {
    const m = /"cwd":"((?:[^"\\]|\\.)*)"/.exec(line);
    if (m) {
      try { return JSON.parse(`"${m[1]}"`); } catch { /* dòng cắt cụt: thử dòng sau */ }
    }
  }
  return null;
}

function listTranscripts(claudeDir, sinceMs) {
  const out = [];
  const base = path.join(claudeDir, 'projects');
  for (const slug of entries(base)) {
    if (!slug.isDirectory()) continue;
    const dir = path.join(base, slug.name);
    for (const e of entries(dir)) {
      const p = path.join(dir, e.name);
      if (e.isFile() && e.name.endsWith('.jsonl')) out.push({ file: p, sidechain: false });
      else if (e.isDirectory()) for (const s of entries(path.join(p, 'subagents'))) if (s.isFile() && s.name.endsWith('.jsonl')) out.push({ file: path.join(p, 'subagents', s.name), sidechain: true });
    }
  }
  return sinceMs == null ? out : out.filter((f) => { try { return fs.statSync(f.file).mtimeMs >= sinceMs; } catch { return false; } });
}

/** Gom transcript theo project (worktree quy về gốc); `only` bỏ bước dò dấu aip, `skipTemp` mặc định bỏ project nằm trong thư mục tạm. */
export function discoverProjects({ claudeDir, sinceMs, only, skipTemp = true }) {
  const groups = new Map();
  for (const f of listTranscripts(claudeDir, sinceMs)) {
    const lines = headLines(f.file);
    // Subagent chạy ở thư mục con thuộc project của phiên cha: <slug>/<phiên>/subagents/x.jsonl → <slug>/<phiên>.jsonl.
    const cwd = (f.sidechain && cwdOf(headLines(`${path.dirname(path.dirname(f.file))}.jsonl`))) || cwdOf(lines);
    if (!cwd) continue;
    const root = WORKTREE_RE.exec(cwd)?.[1] ?? cwd;
    const key = norm(root);
    const g = groups.get(key) ?? { path: root, sessionFiles: [], aip: false };
    g.sessionFiles.push(f);
    // skill_listing liệt kê skill của plugin cài toàn cục ở mọi project nên không tính là dấu dùng aip.
    g.aip ||= AIP_MARK_RE.test(lines.filter((l) => !l.includes('"skill_listing"')).join('\n'));
    groups.set(key, g);
  }
  const wanted = only == null ? null : norm(only);
  return [...groups.entries()]
    .filter(([key, g]) => {
      if (wanted !== null) return key === wanted;
      if ((skipTemp && isTemp(g.path)) || !fs.existsSync(g.path)) return false;
      return g.aip || (readIf(path.join(g.path, 'AGENTS.md')) ?? '').includes(BEGIN);
    })
    .map(([, g]) => ({ path: g.path, sessionFiles: g.sessionFiles }))
    .sort((a, b) => a.path.localeCompare(b.path));
}

export function baselineOf(projectPath, templateBlock) {
  const agents = readIf(path.join(projectPath, 'AGENTS.md'));
  const claude = readIf(path.join(projectPath, 'CLAUDE.md'));
  const importsAgents = claude !== null && importsAgentsMd(claude);
  if (agents === null) return { status: 'no-agents', importsAgents };
  const status = baselineStatus(agents, templateBlock);
  return { status: status === 'none' ? 'no-block' : status, importsAgents };
}

/** Repo của project: chính nó nếu có .git, ngược lại thư mục con cấp 1–2 có .git (bỏ node_modules và thư mục ẩn). */
export function repoPaths(projectPath) {
  const hasGit = (p) => fs.existsSync(path.join(p, '.git'));
  if (hasGit(projectPath)) return [projectPath];
  const subdirs = (p) => entries(p).filter((e) => e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules').map((e) => path.join(p, e.name));
  const out = [];
  for (const c of subdirs(projectPath)) {
    if (hasGit(c)) out.push(c);
    else out.push(...subdirs(c).filter(hasGit));
  }
  return out;
}

// shortcut: --since lọc theo ngày committer và dừng duyệt khi gặp commit cũ hơn mốc (lịch sử ngày không đơn điệu bị đếm thiếu); trước/sau chia theo ngày author. Lọc ngày ở JS nếu cần chính xác.
/** Đếm commit có dòng Co-Authored-By của một tác giả, chia trước/sau ngày chốt hook; chỉ `git log` trên nhánh đang checkout, repo lỗi thì bỏ qua. */
export function trailerCounts(repos, { sinceDate, author } = {}) {
  const total = { before: 0, after: 0, commits: 0 };
  for (const cwd of repos) {
    const args = ['log', '--no-merges', '--format=%x1e%as%x1f%B'];
    if (sinceDate != null) args.push(`--since=${new Date(sinceDate).toISOString()}`);
    if (author) args.push('--fixed-strings', `--author=${author}`);
    let raw;
    try { raw = execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { continue; }
    for (const rec of raw.split('\x1e')) {
      if (!rec.trim()) continue;
      const [date, body = ''] = rec.split('\x1f');
      total.commits++;
      if (TRAILER_RE.test(body)) total[date < HOOK_DATE ? 'before' : 'after']++;
    }
  }
  return total;
}

const HELP = `rules-audit: đo mức tuân thủ rule trên các project dùng aip từ transcript Claude Code. Chỉ đọc: không ghi file, không gọi mạng, không sửa project.

Dùng: node scripts/rules-audit.mjs [--since <yyyy-mm-dd|N>] [--project <đường dẫn>] [--anon] [--md] [--author <tên>] [--claude-dir <thư mục>] [--help]

  --since       mốc bắt đầu: ngày yyyy-mm-dd hoặc N ngày gần nhất; lọc transcript theo thời gian sửa file. Mặc định 30 ngày.
  --project     chỉ đo project này (đường dẫn worktree được quy về gốc); bỏ bước dò dấu aip.
  --anon        thay tên project bằng p1..pN. Đầu ra chỉ gồm số đếm, nhãn và tên project (hoặc p1..pN), không đường dẫn.
  --md          in bảng tiếng Việt thay cho JSON.
  --author      tác giả git để đếm trailer; mặc định git config user.name của máy chạy (báo cáo gốc cứng một tên).
  --claude-dir  thư mục chứa projects/ của Claude Code; mặc định ~/.claude.
  --help        in trợ giúp này.

Chỉ số: (1) && trong lệnh Bash, bốn ô rule 8 nạp hoặc chưa × phiên chính hoặc subagent; (2) skill-first; (3) trailer Co-Authored-By trước và từ 2026-11-24; (4) trạng thái baseline và import @AGENTS.md của từng project.
Thoát 1 kèm lý do ra stderr khi thiếu <claude-dir>/projects, tham số sai hoặc không có project nào.

Heuristic:
  - Project dùng aip: còn trên đĩa, không nằm trong thư mục tạm hoặc scratchpad, và trong 400 dòng đầu của một transcript có bootstrap "AIP — quy tắc nền", "using-aip", "core:git-workflow" hoặc marker AI-ENGINEERING:BEGIN, hoặc AGENTS.md có marker. Dòng skill_listing không tính. Gồm cả project chỉ nhận bootstrap của plugin.
  - Rule 8 đã nạp: văn bản attachment instructions chứa "One Bash command per call", "Một lệnh Bash" hoặc "Không nối lệnh bằng"; ba mẫu chữ này là chỗ duy nhất cần cập nhật khi lời rule đổi.
  - &&: lệnh Bash có && sau khi thay nội dung heredoc và bỏ chuỗi trong nháy; không parse shell (comment #, $(...) trong nháy kép đếm sai).
  - Skill-first: đo ở mức phiên chính có hành động (Edit, Write, MultiEdit, NotebookEdit hoặc lệnh Bash chứa git commit); đạt nếu tool_use Skill đứng trước hành động đầu. Skill gọi bằng lệnh gõ tay không sinh tool_use nên có thể bị tính hỏng.
  - Trailer: git log --no-merges --since --author trên nhánh đang checkout, dòng bắt đầu bằng Co-Authored-By:; trước/sau chia theo ngày author, cửa sổ --since theo ngày committer. Repo là project nếu có .git, ngược lại thư mục con cấp 1-2 có .git. commits là số commit của tác giả trong cửa sổ.
  - Baseline: so khối AGENTS.md với template của repo aip đang chạy script; nhãn no-agents, no-block, broken, current, stale.
  - Worktree gom theo cwd về project gốc; hai project trùng tên khác đường dẫn tách riêng.

Hạn chế: số đo là tương quan, không phải thí nghiệm. Chỉ commit của một tác giả. Chỉ đọc 2 MB đầu mỗi transcript khi dò dấu aip. Không đo ở bản này: commit trước khi gọi core:git-workflow (R2), push nhánh bảo vệ, file bí mật, rm -rf, test sau lần sửa cuối, ngôn ngữ. Không nối vào aip-evolve.
`;

const VALUE_FLAGS = new Set(['since', 'project', 'author', 'claude-dir']);
const BOOL_FLAGS = new Set(['anon', 'md', 'help']);
const BASELINE_LABELS = ['no-agents', 'no-block', 'broken', 'current', 'stale'];
const sum = (xs, f) => xs.reduce((n, x) => n + f(x), 0);

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const m = /^--([\w-]+)(?:=(.*))?$/.exec(argv[i]);
    if (!m) throw new Error(`Tham số không hợp lệ: ${argv[i]}`);
    const [, key, inline] = m;
    if (BOOL_FLAGS.has(key)) out[key] = true;
    else if (VALUE_FLAGS.has(key)) {
      const value = inline ?? argv[++i];
      if (!value) throw new Error(`Thiếu giá trị cho --${key}`);
      out[key] = value;
    } else throw new Error(`Cờ không hợp lệ: --${key}`);
  }
  return out;
}

// shortcut: đọc nguyên file transcript vào bộ nhớ từng file một; chuyển sang đọc stream nếu gặp file hàng trăm MB.
const readLines = (file) => { try { return fs.readFileSync(file, 'utf8').split('\n'); } catch { return []; } };

/** Đo các project đã gom; báo cáo không chứa đường dẫn, chỉ tên thư mục cuối của project. */
export function audit({ claudeDir, sinceMs, only, author, templateBlock, skipTemp = true }) {
  const all = [];
  const found = discoverProjects({ claudeDir, sinceMs, only, skipTemp });
  // Repo lồng nhau (project cha không có .git, repo con cũng là project): project sâu nhất nhận repo, đếm trailer một lần.
  const claimed = new Set();
  const repos = new Map();
  for (const p of [...found].sort((a, b) => b.path.length - a.path.length)) {
    const own = repoPaths(p.path).filter((r) => !claimed.has(norm(r)));
    own.forEach((r) => claimed.add(norm(r)));
    repos.set(p, own);
  }
  const projects = found.map((p) => {
    const sessions = p.sessionFiles.map((f) => analyzeSession(readLines(f.file), { sidechain: f.sidechain }));
    all.push(...sessions);
    const main = sessions.filter((s) => !s.sidechain);
    const { chain, skillFirst } = aggregate(sessions);
    return {
      name: path.basename(p.path),
      sessions: { main: main.length, sub: sessions.length - main.length },
      rule8Main: { loaded: main.filter((s) => s.rule8Loaded).length, total: main.length },
      chain,
      skillFirst,
      trailers: trailerCounts(repos.get(p), { sinceDate: sinceMs, author }),
      baseline: baselineOf(p.path, templateBlock),
    };
  });
  const { chain, skillFirst } = aggregate(all);
  return {
    window: { since: new Date(sinceMs).toISOString().slice(0, 10) },
    projects,
    totals: {
      projects: projects.length,
      sessions: { main: sum(projects, (p) => p.sessions.main), sub: sum(projects, (p) => p.sessions.sub) },
      rule8Main: { loaded: sum(projects, (p) => p.rule8Main.loaded), total: sum(projects, (p) => p.rule8Main.total) },
      chain,
      skillFirst,
      trailers: { before: sum(projects, (p) => p.trailers.before), after: sum(projects, (p) => p.trailers.after), commits: sum(projects, (p) => p.trailers.commits) },
      baseline: Object.fromEntries(BASELINE_LABELS.map((l) => [l, projects.filter((p) => p.baseline.status === l).length])),
    },
  };
}

const ratio = (part, total) => (total ? `${part}/${total} (${Math.round((1000 * part) / total) / 10}%)` : '0/0');
const CHAIN_ROWS = [['mainLoaded', 'rule 8 đã nạp, phiên chính'], ['mainNot', 'rule 8 chưa nạp, phiên chính'], ['subLoaded', 'rule 8 đã nạp, subagent'], ['subNot', 'rule 8 chưa nạp, subagent']];

function toMarkdown(r) {
  const t = r.totals;
  const lines = [
    `# Tuân thủ rule từ ${r.window.since}`,
    '',
    `${t.projects} project, ${t.sessions.main} phiên chính, ${t.sessions.sub} phiên subagent.`,
    '',
    '## Chỉ số tổng',
    '',
    '| Chỉ số | Kết quả |',
    '|---|---|',
    ...CHAIN_ROWS.map(([k, label]) => `| \`&&\` — ${label} (lệnh có &&/tổng lệnh) | ${ratio(t.chain[k].chain, t.chain[k].total)} |`),
    `| Rule 8 đã nạp (phiên chính) | ${ratio(t.rule8Main.loaded, t.rule8Main.total)} |`,
    `| Skill-first (đạt/áp dụng) | ${ratio(t.skillFirst.passed, t.skillFirst.applicable)} |`,
    `| Trailer Co-Authored-By trước 2026-11-24 | ${t.trailers.before} |`,
    `| Trailer Co-Authored-By từ 2026-11-24 | ${t.trailers.after} (trên ${t.trailers.commits} commit) |`,
    `| Baseline (số project) | ${BASELINE_LABELS.map((l) => `${l}: ${t.baseline[l]}`).join(', ')} |`,
    '',
    '## Theo project',
    '',
    '| Project | Phiên chính/subagent | Rule 8 nạp | `&&` đã nạp (chính) | `&&` chưa nạp (chính) | Skill-first | Trailer trước/sau | Baseline | Import @AGENTS.md |',
    '|---|---|---|---|---|---|---|---|---|',
    ...r.projects.map((p) => `| ${p.name} | ${p.sessions.main}/${p.sessions.sub} | ${ratio(p.rule8Main.loaded, p.rule8Main.total)} | ${ratio(p.chain.mainLoaded.chain, p.chain.mainLoaded.total)} | ${ratio(p.chain.mainNot.chain, p.chain.mainNot.total)} | ${ratio(p.skillFirst.passed, p.skillFirst.applicable)} | ${p.trailers.before}/${p.trailers.after} | ${p.baseline.status} | ${p.baseline.importsAgents ? 'có' : 'không'} |`),
  ];
  return `${lines.join('\n')}\n`;
}

export function render(report, { md = false, anon = false } = {}) {
  const out = { ...report, projects: report.projects.map((p, i) => ({ ...p, name: anon ? `p${i + 1}` : p.name })) };
  return md ? toMarkdown(out) : `${JSON.stringify(out, null, 2)}\n`;
}

const gitUserName = () => {
  try { return execFileSync('git', ['config', 'user.name'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || undefined; } catch { return undefined; }
};

export function run(argv, { skipTemp = true, now = Date.now() } = {}) {
  try {
    const args = parseArgs(argv);
    if (args.help) return { code: 0, stdout: HELP, stderr: '' };
    const claudeDir = path.resolve(args['claude-dir'] ?? path.join(os.homedir(), '.claude'));
    if (!fs.existsSync(path.join(claudeDir, 'projects'))) throw new Error(`Không thấy thư mục ${path.join(claudeDir, 'projects')}`);
    const sinceMs = parseSince(args.since ?? '30', now);
    if (sinceMs == null) throw new Error(`--since không hợp lệ: ${args.since}`);
    const only = args.project == null ? undefined : (WORKTREE_RE.exec(path.resolve(args.project))?.[1] ?? path.resolve(args.project));
    const templatePath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'core', 'agents', 'AGENTS.template.md');
    const report = audit({ claudeDir, sinceMs, only, author: args.author ?? gitUserName(), templateBlock: extractBaselineBlock(fs.readFileSync(templatePath, 'utf8')), skipTemp });
    if (report.projects.length === 0) throw new Error(`Không có project dùng aip nào có transcript từ ${report.window.since}`);
    return { code: 0, stdout: render(report, { md: args.md, anon: args.anon }), stderr: '' };
  } catch (e) {
    return { code: 1, stdout: '', stderr: `rules-audit: ${e.message}\n` };
  }
}

if (process.argv[1] && (() => { try { return import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href; } catch { return false; } })()) {
  const r = run(process.argv.slice(2));
  process.stdout.write(r.stdout);
  process.stderr.write(r.stderr);
  process.exitCode = r.code;
}
