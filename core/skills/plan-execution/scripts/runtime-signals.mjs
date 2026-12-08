#!/usr/bin/env node
// Tách tín hiệu lỗi runtime (người dùng ngắt, từ chối tool, câu sửa, agent tự nhận sai) từ transcript Claude Code.
// Chỉ đọc transcript, không mạng; mọi đoạn trích qua scrub rồi cắt 300 ký tự trước khi ra khỏi script.
// Cách dùng: node runtime-signals.mjs scan <requestDir> [--claude-dir <dir>] [--out <file>]; exit 0 khi chạy xong, 2 khi sai cách dùng.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { scrub } from './secret-scrub.mjs';
import { workspaceDirs } from './workspace.mjs';

const MAX_CHARS = 300;
// Giới hạn đầu vào của scrub: lookahead của long-alnum là bậc hai trên chuỗi gạch nối rất dài.
const SCRUB_CAP = 4000;
const INTERRUPT = '[Request interrupted by user';
const INTERRUPT_TOOL = '[Request interrupted by user for tool use]';

// So trên chữ thường sau NFC; \b của regex không dùng được với chữ có dấu nên câu tiếng Việt so chuỗi con.
const CORRECTION_VI = ['sai rồi', 'làm lại', 'sửa lại', 'không phải', 'không đúng', 'hiểu sai', 'đã bảo', 'đã nói là',
  'nhầm rồi', 'hoàn tác', 'đừng làm', 'dừng lại'];
const CORRECTION_EN = [/\bwrong\b/, /\bredo\b/, /\bundo\b/, /\brevert\b/, /\bnot what i\b/, /misunderst/, /\bnot right\b/,
  /\bi (?:told|said) you\b/, /\bdon'?t do that\b/];
const SELF_ADMIT_VI = ['tôi nhầm', 'tôi đã sai', 'xin lỗi'];
const SELF_ADMIT_EN = [/\bmy mistake\b/, /\bi was wrong\b/, /\bi made an error\b/];

export function readJsonl(file) {
  const entries = [];
  let skippedLines = 0;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    let obj;
    try { obj = JSON.parse(line); } catch { skippedLines++; continue; }
    if (!obj || typeof obj !== 'object' || typeof obj.type !== 'string') { skippedLines++; continue; }
    entries.push(obj);
  }
  return { entries, skippedLines };
}

export function clip(text) {
  if (text == null) return null;
  const s = String(text);
  let out = scrub(s.slice(0, SCRUB_CAP));
  // Token có thể bị cắt đôi ở ranh SCRUB_CAP và không còn khớp mẫu: bỏ cụm cuối.
  if (s.length > SCRUB_CAP) out = out.replace(/\S*$/, '');
  const chars = Array.from(out);
  return chars.length > MAX_CHARS || s.length > SCRUB_CAP ? `${chars.slice(0, MAX_CHARS - 1).join('')}…` : out;
}

function textOf(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return null;
  const parts = content.filter((b) => b && b.type === 'text' && typeof b.text === 'string').map((b) => b.text);
  return parts.length ? parts.join('\n') : null;
}

function resultText(content) {
  const block = Array.isArray(content) ? content.find((b) => b && b.type === 'tool_result') : null;
  if (!block) return null;
  return typeof block.content === 'string' ? block.content : textOf(block.content);
}

const norm = (t) => t.normalize('NFC').toLowerCase();
const matches = (t, vi, en) => { const s = norm(t); return vi.some((p) => s.includes(p)) || en.some((re) => re.test(s)); };

export function extractSignals(entries, { sidechain = false, keep = () => true } = {}) {
  const rows = entries.filter((e) => (e.type === 'user' || e.type === 'assistant') && e.isMeta !== true);
  const isSide = (e) => sidechain || e.isSidechain === true;
  const userText = (e) => (e.type === 'user' && !isSide(e) ? textOf(e.message?.content) : null);
  const isPrompt = (e) => { const t = userText(e); return t != null && !t.startsWith('<') && !t.startsWith(INTERRUPT); };
  const byUuid = new Map(rows.map((e) => [e.uuid, e]));
  const used = new Set();
  const nextPrompt = (i) => {
    for (let j = i + 1; j < rows.length; j++) {
      if (isPrompt(rows[j]) && keep(rows[j])) { used.add(j); return clip(userText(rows[j])); }
    }
    return null;
  };
  const signal = (kind, e, extra) => ({
    kind, timestamp: e.timestamp ?? null, sessionId: e.sessionId ?? null, sidechain: isSide(e), tool: null, nextPrompt: null, ...extra,
  });

  const out = [];
  const pending = [];
  let prevRejected = false;
  rows.forEach((e, i) => {
    const wasRejected = prevRejected;
    prevRejected = false;
    if (e.type === 'assistant') {
      const t = textOf(e.message?.content);
      if (t && keep(e) && matches(t, SELF_ADMIT_VI, SELF_ADMIT_EN)) out.push(signal('self-admit', e, { excerpt: clip(t) }));
      return;
    }
    if (isSide(e)) return;
    if (e.toolDenialKind === 'user-rejected') {
      prevRejected = true;
      if (!keep(e)) return;
      const src = byUuid.get(e.sourceToolAssistantUUID);
      const toolUseId = Array.isArray(e.message?.content) ? e.message.content.find((b) => b?.type === 'tool_result')?.tool_use_id : undefined;
      const uses = Array.isArray(src?.message?.content) ? src.message.content.filter((b) => b?.type === 'tool_use') : [];
      const use = uses.find((b) => b.id === toolUseId) ?? uses[0];
      out.push(signal('user-rejected', e, { tool: use?.name ?? null, excerpt: clip(resultText(e.message?.content)), nextPrompt: nextPrompt(i) }));
      return;
    }
    const t = userText(e);
    if (t == null) return;
    if (t.startsWith(INTERRUPT)) {
      if (wasRejected && t.startsWith(INTERRUPT_TOOL)) return;
      if (keep(e)) out.push(signal('interrupt', e, { excerpt: clip(t), nextPrompt: nextPrompt(i) }));
      return;
    }
    if (!t.startsWith('<') && keep(e) && matches(t, CORRECTION_VI, CORRECTION_EN)) pending.push([i, signal('correction', e, { excerpt: clip(t) })]);
  });
  // Câu sửa xét sau cùng vì một dòng đã làm nextPrompt của ngắt/từ chối không được tính lại.
  for (const [i, s] of pending) if (!used.has(i)) out.push(s);
  return out;
}

const MAX_SIGNALS = 50;
const PRIORITY = ['user-rejected', 'interrupt', 'self-admit', 'correction'];
const NO_TRANSCRIPT = 'không tìm thấy transcript';
// Nhánh có dạng của một request: dòng ở nhánh request khác bị bỏ kể cả khi phiên có nhắc đường dẫn request này.
const REQUEST_BRANCH = /^(?:feature|fix)\/|^worktree-.+-p\d{2}$/;
const USAGE = 'cách dùng: runtime-signals.mjs scan <requestDir> [--claude-dir <dir>] [--out <file>]';

export const projectDirName = (absPath) => String(absPath).replace(/[^A-Za-z0-9]/g, '-');

export function requestBranches(requestName) {
  const slug = requestName.replace(/^\d{4}-\d{2}-\d{2}-/, '');
  const slugs = slug.startsWith('fix-') ? [slug, slug.slice(4)] : [slug];
  return slugs.flatMap((s) => [`feature/${s}`, `fix/${s}`, `worktree-${s}-p<nn>`]);
}

const branchMatcher = (list) => (b) => list.some((p) => (p.endsWith('<nn>')
  ? b.startsWith(p.slice(0, -4)) && /^\d{2}$/.test(b.slice(p.length - 4))
  : b === p));

const dirEntries = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }); } catch { return []; } };

// Chọn theo tiền tố mã hoá thay vì `git worktree list` để worktree đã bị dọn vẫn được đọc.
function sessionFiles(claudeDir, mainRoot) {
  const code = projectDirName(mainRoot);
  const root = path.join(claudeDir, 'projects');
  const out = [];
  for (const p of dirEntries(root)) {
    if (!p.isDirectory() || !(p.name === code || p.name.startsWith(`${code}--claude-worktrees-`))) continue;
    const dir = path.join(root, p.name);
    for (const f of dirEntries(dir)) {
      if (!f.isFile() || !f.name.endsWith('.jsonl')) continue;
      const subDir = path.join(dir, f.name.slice(0, -'.jsonl'.length), 'subagents');
      const subs = dirEntries(subDir).filter((s) => s.isFile() && s.name.endsWith('.jsonl')).map((s) => path.join(subDir, s.name));
      out.push({ main: path.join(dir, f.name), subs });
    }
  }
  return out;
}

export function scan({ requestDir, claudeDir, mainRoot }) {
  const request = path.basename(path.resolve(requestDir));
  const isOurs = branchMatcher(requestBranches(request));
  const day = /^(\d{4}-\d{2}-\d{2})-/.exec(request)?.[1];
  const since = day ? `${day}T00:00:00Z` : '';
  const esc = request.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const mentionRe = new RegExp(`(?:docs[\\\\/]requests|\\.aip[\\\\/]runs)[\\\\/]${esc}(?![\\w-])`);
  let skippedLines = 0;
  let sessions = 0;
  let unreadable = 0;
  const all = [];
  for (const s of sessionFiles(claudeDir, mainRoot)) {
    const parsed = [];
    for (const [file, side] of [[s.main, false], ...s.subs.map((f) => [f, true])]) {
      try {
        const r = readJsonl(file);
        skippedLines += r.skippedLines;
        parsed.push([r.entries, side]);
      } catch { unreadable++; }
    }
    const mentions = parsed.some(([entries, side]) => !side && entries.some((e) => e.type === 'user' && e.isSidechain !== true
      && mentionRe.test(textOf(e.message?.content) ?? '')));
    // Lọc ngày chỉ cho ghép theo đường dẫn: thư mục bugfix -fix- mang ngày kết thúc, còn nhánh thì có từ đầu.
    const keep = (e) => {
      const b = e.gitBranch ?? '';
      if (isOurs(b)) return true;
      if (REQUEST_BRANCH.test(b)) return false;
      return mentions && String(e.timestamp ?? '') >= since;
    };
    let matched = false;
    for (const [entries, side] of parsed) {
      if (entries.some((e) => (e.type === 'user' || e.type === 'assistant') && keep(e))) matched = true;
      all.push(...extractSignals(entries, { sidechain: side, keep }));
    }
    if (matched) sessions++;
  }
  const rank = (x) => PRIORITY.indexOf(x.kind);
  all.sort((a, b) => rank(a) - rank(b) || String(a.timestamp ?? '').localeCompare(String(b.timestamp ?? '')));
  const signals = all.slice(0, MAX_SIGNALS);
  const droppedCount = all.length - signals.length;
  const notes = [];
  if (sessions === 0) notes.push(`${NO_TRANSCRIPT} cho ${request}`);
  if (unreadable) notes.push(`không đọc được ${unreadable} file transcript`);
  return { request, sessions, skippedLines, droppedCount, truncated: droppedCount > 0, note: notes.length ? notes.join('; ') : null, signals };
}

const real = (p) => { try { return fs.realpathSync.native(p); } catch { return path.resolve(p); } };
// Đường dẫn đích sau khi giải junction và `..` của thư mục cha; null khi cha không tồn tại hoặc đích không phải file thường.
function resolveOut(out) {
  const abs = path.resolve(out);
  let st = null;
  try { st = fs.lstatSync(abs); } catch { /* chưa có file: hợp lệ */ }
  // Symlink treo không giải được bằng realpath mà writeFileSync vẫn đi theo, có thể vào repo: từ chối mọi symlink.
  if (st && (st.isSymbolicLink() || !st.isFile() || st.nlink > 1)) return null;
  let resolved;
  try { resolved = path.join(fs.realpathSync.native(path.dirname(abs)), path.basename(abs)); } catch { return null; }
  // realpath của cha UNC trả dạng \\host\C$\… không so được với gốc repo dạng C:\…: từ chối mọi đích UNC.
  return process.platform === 'win32' && resolved.startsWith('\\\\') ? null : resolved;
}
const cmpKey = (p) => (process.platform === 'win32' ? p.toLowerCase() : p);
const isInside = (child, root) => {
  const rel = path.relative(cmpKey(root), cmpKey(child));
  return rel === '' || (rel.split(path.sep)[0] !== '..' && !path.isAbsolute(rel));
};

export function main(argv, deps = {}) {
  const stdout = deps.stdout ?? ((s) => process.stdout.write(s));
  const stderr = deps.stderr ?? ((s) => process.stderr.write(s));
  const fail = (msg) => { stderr(`${msg}\n${USAGE}\n`); return 2; };
  const [cmd, ...rest] = argv;
  if (cmd !== 'scan') return fail(`lệnh lạ: ${cmd ?? '(trống)'}`);
  let requestDir;
  let claudeDir;
  let out;
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--claude-dir' || a === '--out') {
      if (i + 1 >= rest.length) return fail(`${a} thiếu giá trị`);
      if (a === '--out') out = rest[++i];
      else claudeDir = rest[++i];
    } else if (a.startsWith('--')) return fail(`cờ lạ: ${a}`);
    else if (requestDir === undefined) requestDir = a;
    else return fail(`thừa đối số: ${a}`);
  }
  if (requestDir === undefined) return fail('thiếu <requestDir>');
  let { mainRoot, cwdRoot } = deps;
  if (mainRoot === undefined || cwdRoot === undefined) {
    const d = workspaceDirs(requestDir);
    mainRoot ??= d.main;
    cwdRoot ??= d.top;
  }
  let target;
  if (out !== undefined) {
    target = resolveOut(out);
    if (!target) return fail(`--out không hợp lệ (thư mục cha không tồn tại, hoặc đích là thư mục, symlink, hard link hay đường UNC): ${out}`);
    // Kết quả chứa trích đoạn hội thoại: không để nó rơi vào cây làm việc rồi bị commit.
    for (const root of [cwdRoot, mainRoot]) if (isInside(target, real(root))) return fail(`--out nằm trong repo ${root}; ghi ra thư mục ngoài repo (vd os.tmpdir())`);
  }
  const res = scan({ requestDir, claudeDir: claudeDir || process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), mainRoot });
  const json = `${JSON.stringify(res, null, 2)}\n`;
  if (!target) stdout(json);
  else try { fs.writeFileSync(target, json, { mode: 0o600 }); } catch (e) { return fail(`--out không ghi được: ${e.code ?? e.message}`); }
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exit(main(process.argv.slice(2)));
