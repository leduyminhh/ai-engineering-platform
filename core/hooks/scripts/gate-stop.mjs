#!/usr/bin/env node
// Stop/SubagentStop: chặn một lần khi lượt hiện tại đã sửa file code mà chưa chạy test/lint/build nào sau lần sửa cuối.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveGate, classifyPath } from './gate-config.mjs';
import { trustedValue, gateTracked, globalGateFile } from './gate-file.mjs';
import { evolRemind } from './evol-remind.mjs';
import { handoffAuto, makeHandoffDeps } from './handoff-auto.mjs';

const EDIT_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit']);
const SHELL_TOOLS = new Set(['Bash', 'PowerShell']);
const DOC_FILE = /\.(md|mdx|txt|rst|adoc)$/i;
const GITIGNORE_FILE = /(^|[\\/])\.gitignore$/;
// Contract trong docs/contracts/ không có test nào chạy được; neo theo cwd để repo nằm trong thư mục tên "docs" vẫn bị chặn.
const DOC_DIR = /^docs[\\/]contracts[\\/]/i;
export const DEFAULT_EXEMPT_AGENTS = ['data-migration-writer'];

// Neo ^ vào đầu từng đoạn lệnh để "echo npm test" hay "cat test/a.js" không bị tính là đã chạy test.
const DEFAULT_TEST_PATTERNS = [
  /^(?:\S*[\\/])?(vitest|jest|mocha|tsc|eslint|pytest|ruff|mypy|rspec)(\.(exe|cmd))?(\s|$)/,
  /^bundle exec rspec\b/,
  /^node\s+(--test\b|(\.[\\/])?test[\\/])/,
  /^(\.[\\/])?mvnw?(\.cmd)?\b.*\b(test|verify|compile)\b/,
  /^(\.[\\/])?gradlew?(\.bat)?\b.*\b(test|check|build)\b/,
  /^(?:\S*[\\/])?(python3?|py)(\.exe)?\s+(-m\s+(pytest|unittest)\b|\S*manage\.py\s+test\b)/,
  /^(uv|poetry|pipenv) run (python3? -m )?(pytest|unittest|ruff|mypy)\b/,
  /^(go (test|build|vet)|cargo (test|build|check|clippy)|dotnet (test|build))\b/,
  /^make(\s+-\S+)*\s+(test|check)\b/,
];

const SCRIPT = /^(test|build|lint|typecheck|type-check|check)(:[\w:-]*)?$/;
const TOOL = /^(vitest|jest|mocha|playwright test|tsc|eslint)\b/;
// Tuỳ chọn nhận một giá trị riêng (npm --prefix app, pnpm -C app); '-w' của pnpm là cờ nên không nằm trong tập của pnpm.
const VALUE_OPTS = { npm: ['--prefix', '-w', '--workspace'], pnpm: ['-C', '--dir', '--filter', '-F'], yarn: ['--cwd'], bun: ['--cwd', '--filter'] };

// Duyệt theo token thay vì regex lồng nhau để thời gian khớp luôn tuyến tính.
function skipOptions(tokens, i, withValue = []) {
  while (i < tokens.length && tokens[i].startsWith('-')) i += withValue.includes(tokens[i]) ? 2 : 1;
  return i;
}

function isPackageCommand(tokens) {
  const mgr = tokens[0];
  const rest = tokens.slice(1);
  const withValue = VALUE_OPTS[mgr];
  let i = skipOptions(rest, 0, withValue);
  if (mgr === 'yarn' && rest[i] === 'workspace') i = skipOptions(rest, i + 2, withValue);
  const sub = rest[i];
  if (!sub) return false;
  if (sub === 'run' || sub === 'run-script') return SCRIPT.test(rest[skipOptions(rest, i + 1, withValue)] || '');
  if (sub === 'exec' || sub === 'dlx' || sub === 'x') return TOOL.test(rest.slice(skipOptions(rest, i + 1, withValue)).join(' '));
  if (mgr === 'npm') return sub === 'test' || sub === 't' || sub === 'tst';
  return SCRIPT.test(sub) || TOOL.test(rest.slice(i).join(' '));
}

function isNpxCommand(tokens) {
  const rest = tokens.slice(1);
  return TOOL.test(rest.slice(skipOptions(rest, 0, ['-p', '--package'])).join(' '));
}

// Bỏ tiền tố không đổi ý nghĩa lệnh: VAR=x, time, env, timeout <n>.
function stripPrefixes(seg) {
  for (let s = seg.trim(); ; ) {
    const n = s.replace(/^(?:\w+=\S*|time|env|timeout\s+\d+\w*)\s+/, '');
    if (n === s) return s;
    s = n;
  }
}

export function isTestCommand(command, extra = []) {
  const patterns = [...DEFAULT_TEST_PATTERNS, ...extra];
  return String(command || '').split(/&&|\|\||;|\||\n/)
    .map(stripPrefixes)
    .some((seg) => {
      if (!seg) return false;
      const tokens = seg.split(/\s+/);
      if (Object.hasOwn(VALUE_OPTS, tokens[0]) && isPackageCommand(tokens)) return true;
      if (['npx', 'bunx', 'pnpx'].includes(tokens[0]) && isNpxCommand(tokens)) return true;
      return patterns.some((re) => re.test(seg));
    });
}

function parseLine(raw) {
  try { return JSON.parse(raw); } catch { return null; }
}

function isPromptLine(o) {
  // isCompactSummary: auto-compact giữa lượt chèn dòng user tóm tắt; coi là prompt mới thì các lần sửa trước đó bị bỏ sót.
  if (o?.type !== 'user' || o.isMeta || o.isCompactSummary === true) return false;
  const c = o.message?.content;
  return typeof c === 'string' || (Array.isArray(c) && c.some((p) => p?.type !== 'tool_result'));
}

// Chỉ parse từ cuối lên tới prompt người dùng gần nhất: transcript dài hàng MB không phải parse hết.
function currentTurn(text, wholeFile) {
  const lines = text.split('\n');
  const out = [];
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!lines[i].trim()) continue;
    const o = parseLine(lines[i]);
    if (!wholeFile && isPromptLine(o)) break;
    if (o) out.push(o);
  }
  return out.reverse();
}

export function decide(input, deps = {}) {
  try {
    const { readFile = (p) => readFileSync(p, 'utf8'), loadConfig, globalFile, loadGate = (d) => resolveGate(d, { globalFile }), tracked = gateTracked, env = process.env, resolveRoots = (d) => resolveGate(d, { globalFile })?.roots } = deps;
    if (input?.stop_hook_active === true || String(env.AIP_STOP_GATE || '').toLowerCase() === 'off') return null;
    const cwd = path.resolve(input?.cwd || '.');
    // `loadConfig` (seam test) tiêm cấu hình không có `file`, nên được coi là đáng tin như cấu hình tiêm ở fullEffective.
    const gate = loadConfig ? { config: loadConfig(cwd) } : loadGate(cwd);
    // File ngoài project (vd script tạm trong scratchpad) không có test nào của project chạy được; chỉ xét file dưới cwd hoặc gốc git.
    const roots = [cwd, ...(resolveRoots(cwd) ?? [])];
    if (trustedValue(gate, 'stopGate', { tracked }) === false) return null;
    const sub = input?.hook_event_name === 'SubagentStop';
    if (sub) {
      const listed = trustedValue(gate, 'exemptAgents', { tracked });
      const exempt = Array.isArray(listed) ? listed : DEFAULT_EXEMPT_AGENTS;
      if (exempt.includes(String(input.agent_type || '').split(':').pop())) return null;
    }
    const file = sub ? input.agent_transcript_path : input?.transcript_path;
    if (typeof file !== 'string' || !file) return null;
    const extra = [];
    const listedTests = trustedValue(gate, 'testCommands', { tracked });
    for (const s of Array.isArray(listedTests) ? listedTests : []) {
      if (typeof s !== 'string') continue;
      try { extra.push(new RegExp(s)); } catch { /* regex sai chỉ bỏ qua mẫu đó */ }
    }
    let pos = 0;
    let lastEdit = -1;
    let lastTest = -1;
    const edited = [];
    for (const o of currentTurn(readFile(file), sub)) {
      if (o.type !== 'assistant' || !Array.isArray(o.message?.content)) continue;
      for (const part of o.message.content) {
        if (part?.type !== 'tool_use') continue;
        pos++;
        const inp = part.input;
        if (EDIT_TOOLS.has(part.name)) {
          const p = inp?.file_path ?? inp?.notebook_path;
          if (typeof p !== 'string' || !p || DOC_FILE.test(p) || GITIGNORE_FILE.test(p) || DOC_DIR.test(path.relative(cwd, path.resolve(cwd, p))) || classifyPath(p, cwd, roots, false) === 'outside') continue;
          lastEdit = pos;
          if (!edited.includes(p)) edited.push(p);
        } else if (SHELL_TOOLS.has(part.name) && typeof inp?.command === 'string' && isTestCommand(inp.command, extra)) {
          lastTest = pos;
        }
      }
    }
    if (lastEdit < 0 || lastTest > lastEdit) return null;
    // Chỉ gợi ý "stopGate": false khi khoá đó sẽ có hiệu lực: ngoài repo git (gate null) hook không đọc aip-gate.json, file đã bị git theo dõi thì khoá bị bỏ qua (hỏi git lúc chặn, hiếm).
    const fileOff = gate != null && (!gate.file || tracked(gate.file) === false);
    return {
      decision: 'block',
      reason: `Lượt này đã sửa ${edited.length} file code (${edited.slice(0, 3).join(', ')}${edited.length > 3 ? ', …' : ''}) nhưng chưa chạy test/lint/build nào sau lần sửa cuối. `
        + `Hãy chạy kiểm tra liên quan và báo kết quả, hoặc nói rõ vì sao bỏ qua. (Người dùng có thể tắt gate này bằng AIP_STOP_GATE=off${fileOff ? ' hoặc "stopGate": false trong .claude/aip-gate.json' : ''}.)`,
    };
  } catch { return null; }
}

function main() {
  let input;
  // Pipe từ PowerShell 5.1 chèn BOM vào đầu stdin; JSON.parse lỗi sẽ làm hook im lặng cho qua.
  try { input = JSON.parse(readFileSync(0, 'utf8').replace(/^﻿/, '')); } catch { return; }
  const globalFile = globalGateFile();
  const d = decide(input, { globalFile });
  if (!d) {
    const msg = remind(input, globalFile);
    if (msg) process.stdout.write(JSON.stringify({ systemMessage: msg.systemMessage }));
    return;
  }
  process.stdout.write(JSON.stringify({ decision: d.decision, reason: d.reason }));
}

// Chỉ nhắc, không chặn: lỗi bất kỳ của việc dò ledger không được làm hỏng nhánh chặn ở trên.
// Hai nguồn (nháp handoff, nhắc evol) ghép thành một systemMessage, handoff trước.
function remind(input, globalFile) {
  try {
    const cwd = path.resolve(input?.cwd || '.');
    const gate = resolveGate(cwd, { globalFile });
    const msgs = [];
    try { const h = handoffAuto(input, makeHandoffDeps(input, gate)); if (h?.systemMessage) msgs.push(h.systemMessage); } catch { /* handoff lỗi không được che nhắc evol */ }
    const e = evolRemindFor(input, cwd, gate);
    if (e?.systemMessage) msgs.push(e.systemMessage);
    return msgs.length ? { systemMessage: msgs.join('\n') } : null;
  } catch { return null; }
}

function evolRemindFor(input, cwd, gate) {
  try {
    const cfg = gate?.config ?? {};
    return evolRemind(input, {
      main: gate?.main ?? gate?.top ?? cwd,
      roots: [...new Set([cwd, ...(gate?.roots ?? [])])],
      maxAgeHours: Number.isFinite(cfg.handoffMaxAgeHours) ? cfg.handoffMaxAgeHours : 24,
      readdir: (p) => readdirSync(p),
      stat: (p) => statSync(p),
      readFile: (p) => readFileSync(p, 'utf8'),
      exists: (p) => existsSync(p),
      tmpdir: () => os.tmpdir(),
      marker: {
        has: (m) => existsSync(m),
        // flag wx: không đi theo symlink đặt sẵn ở tmpdir; đã tồn tại thì ném lỗi và hook im lặng.
        set: (m) => writeFileSync(m, '', { flag: 'wx' }),
      },
      now: () => Date.now(),
      env: process.env,
    });
  } catch { return null; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); } catch { /* fail-open: lỗi nội bộ không được chặn phiên làm việc */ }
  // Không process.exit(): để stdout được xả hết khi đầu ra là pipe.
  process.exitCode = 0;
}
