#!/usr/bin/env node
// Đo "floor tĩnh": chữ nạp sẵn vào một phiên cài đủ plugin của repo này, đếm bằng code point (xuống dòng chuẩn LF để
// hai hệ điều hành cho cùng số; file đọc từ đĩa được bỏ chú thích HTML khối trước, xem stripBlockComments). Floor thật của phiên còn gồm system prompt của Claude Code nên không bằng số này [Inference].
// Cách dùng: [--json] [--lock] — in từng thành phần và tổng; --lock ghi test/floor/floor.lock.json khi số đo hạ, exit 1 khi tăng.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT, loadCore, loadWorkflows, loadPlugins } from '../cli/lib/plugins.mjs';
import { offeredCatalog } from '../cli/lib/install.mjs';
import { BOOTSTRAP } from '../core/hooks/scripts/session-start.mjs';

const LOCK_FILE = path.join(REPO_ROOT, 'test', 'floor', 'floor.lock.json');
export const KEYS = ['baseline', 'claudeMd', 'claudeTemplates', 'skillListing', 'agentListing', 'bootstrap'];

const lf = (text) => text.replace(/\r\n/g, '\n');
const cp = (text) => [...lf(text)].length;

// Trang Memory của Claude Code: chú thích HTML khối trong CLAUDE.md bị bỏ trước khi nạp, trong code block thì giữ. Với file
// @import (AGENTS.md) tài liệu không nói; chỉ có một quan sát ở phiên viết request html-maintainer-notes [Unverified]; chú thích
// giữa dòng cũng [Unverified]. Chú thích ở dòng cuối không có xuống dòng làm mất xuống dòng liền trước (lệch 1 ký tự, bỏ qua).
export function stripBlockComments(text) {
  const lines = lf(text).split('\n');
  const out = [];
  let fence = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const f = line.match(/^ {0,3}(`{3,}|~{3,})/);
    if (fence) {
      out.push(line);
      if (f && f[1][0] === fence.ch && f[1].length >= fence.len && /^ {0,3}(`+|~+)\s*$/.test(line)) fence = null;
      continue;
    }
    if (f) fence = { ch: f[1][0], len: f[1].length };
    else if (/^\s*<!--/.test(line)) {
      // Chỉ bỏ khi dòng đóng không còn chữ sau `-->`; không đóng hoặc còn chữ thì đếm như văn bản thường (đếm thừa hơn thiếu).
      let end = -1;
      for (let j = i; j < lines.length && end < 0; j++) if (lines[j].indexOf('-->', j === i ? lines[j].indexOf('<!--') + 4 : 0) !== -1) end = j;
      if (end >= 0 && lines[end].slice(lines[end].indexOf('-->', end === i ? line.indexOf('<!--') + 4 : 0) + 3).trim() === '') { i = end; continue; }
    }
    out.push(line);
  }
  return out.join('\n');
}

const readCp = (file) => cp(stripBlockComments(fs.readFileSync(file, 'utf8')));

// Cùng tập với loadRoutingDocs() của routing-score: skill đã xuất bản, bỏ core/principles.
function offeredSkillIds() {
  return new Set(offeredCatalog().plugins.flatMap((p) => p.skillIds).filter((s) => s !== 'core/principles'));
}

export function skillListing() {
  const groups = [loadCore(), loadWorkflows(), ...loadPlugins()].filter(Boolean);
  const desc = new Map(groups.flatMap((g) => g.stages.map((s) => [`${g.id}/${s.id}`, s.description || ''])));
  const ids = offeredSkillIds();
  for (const g of groups) if (g.id === 'workflows') for (const s of g.stages) ids.add(`workflows/${s.id}`);
  return [...ids].sort().map((full) => `- ${full.replace('/', ':')}: ${desc.get(full) || ''}`).join('\n');
}

export function agentListing() {
  const ids = offeredSkillIds();
  return loadPlugins()
    .flatMap((p) => p.agents.filter((a) => a.skills.every((s) => ids.has(s))).map((a) => `- ${p.id}:${a.id}: ${a.description}`))
    .sort().join('\n');
}

export function measureFloor({ root = REPO_ROOT } = {}) {
  const components = {
    baseline: readCp(path.join(root, 'core', 'agents', 'AGENTS.template.md')),
    claudeMd: readCp(path.join(root, 'CLAUDE.md')),
    claudeTemplates: readCp(path.join(root, 'templates', 'init', 'CLAUDE.md')) + readCp(path.join(root, 'templates', 'init-minimal', 'CLAUDE.md')),
    skillListing: cp(skillListing()),
    agentListing: cp(agentListing()),
    bootstrap: cp(BOOTSTRAP),
  };
  return { components, total: KEYS.reduce((s, k) => s + components[k], 0) };
}

// Khoá chỉ hạ: một thành phần (hoặc tổng) vượt khoá là fail dù thành phần khác hạ, để khoá không bị đổi chác.
export function lockDecision({ measured, locked }) {
  const next = { components: { ...measured.components }, total: measured.total };
  if (!locked) return { action: 'write', lock: next };
  const pairs = [...KEYS.map((k) => [measured.components[k], locked.components?.[k]]), [measured.total, locked.total]];
  if (pairs.some(([m, l]) => typeof l === 'number' && m > l)) return { action: 'fail', lock: locked };
  if (pairs.every(([m, l]) => m === l)) return { action: 'keep', lock: locked };
  return { action: 'write', lock: next };
}

function main(argv) {
  const m = measureFloor({ root: REPO_ROOT });
  if (argv.includes('--json')) console.log(JSON.stringify(m, null, 2));
  else {
    for (const k of KEYS) console.log(`${k}: ${m.components[k]}`);
    console.log(`total: ${m.total}`);
  }
  if (!argv.includes('--lock')) return 0;
  const locked = fs.existsSync(LOCK_FILE) ? JSON.parse(fs.readFileSync(LOCK_FILE, 'utf8')) : null;
  const d = lockDecision({ measured: m, locked });
  if (d.action === 'fail') { console.error('số đo cao hơn file khoá, không ghi'); return 1; }
  if (d.action === 'write') {
    fs.mkdirSync(path.dirname(LOCK_FILE), { recursive: true });
    fs.writeFileSync(LOCK_FILE, JSON.stringify(d.lock, null, 2) + '\n');
    console.error(`đã ghi ${path.relative(REPO_ROOT, LOCK_FILE)}`);
  }
  return 0;
}

const invoked = (() => {
  try { return !!process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href; } catch { return false; }
})();
if (invoked) process.exitCode = main(process.argv.slice(2));
