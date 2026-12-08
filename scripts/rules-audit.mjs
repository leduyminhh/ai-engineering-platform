#!/usr/bin/env node
// Đo lại mức tuân thủ rule trên các project dùng aip từ transcript Claude Code, chỉ đọc, không ghi, không mạng.
// Phần này: đếm từ transcript (&& trong lệnh Bash theo rule 8 đã nạp hay chưa, skill-first), gom project, trailer, baseline; CLI và đầu ra thêm ở task sau.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { baselineStatus, importsAgentsMd, BEGIN } from '../cli/lib/managed-block.mjs';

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
    const cwd = cwdOf(lines);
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

/** Đếm commit có dòng Co-Authored-By của một tác giả, chia trước/sau ngày chốt hook; chỉ `git log` trên nhánh đang checkout, repo lỗi thì bỏ qua. */
// shortcut: --since lọc theo ngày committer và dừng duyệt khi gặp commit cũ hơn mốc (lịch sử ngày không đơn điệu bị đếm thiếu); trước/sau chia theo ngày author. Lọc ngày ở JS nếu cần chính xác.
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
