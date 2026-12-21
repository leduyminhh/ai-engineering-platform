#!/usr/bin/env node
// PreToolUse(mcp__.*): chặn tool của server MCP theo mcpAllow/mcpDeny trong <git-root>/.claude/aip-gate.json; chặn start_session thiếu model.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { gateForGuard, fullEffective, openEffective, showArg } from './gate-config.mjs';
import { globalGateFile } from './gate-file.mjs';

// mcp__<server>__<tool> → server; mcp__plugin_<plugin>_<server>__<tool> → "plugin:<plugin>:<server>" (tên plugin không chứa "_").
export function parseMcpTool(name) {
  const m = /^mcp__(.+?)__(.+)$/s.exec(String(name ?? ''));
  if (!m) return null;
  const p = /^plugin_([^_]+)_(.+)$/s.exec(m[1]);
  return { server: p ? `plugin:${p[1]}:${p[2]}` : m[1] };
}

// Chỉ nhận mảng chuỗi; phần tử sai kiểu bị bỏ, khoảng trắng hai đầu được cắt (phân biệt hoa thường), mảng rỗng sau lọc coi như không khai báo.
function nameList(v) {
  if (!Array.isArray(v)) return null;
  const s = v.filter((x) => typeof x === 'string').map((x) => x.trim()).filter(Boolean);
  return s.length ? s : null;
}

const START_SESSION = 'mcp__ccd_session__start_session';

// Phiên mới không truyền model sẽ kế thừa model của phiên cha (thường opus); offer để người dùng chọn sau, proposal_id đã có brief.
function startSessionWithoutModel(input) {
  if (input?.tool_name !== START_SESSION) return false;
  const ti = input.tool_input;
  if (ti?.initiation === 'offer' || ti?.proposal_id) return false;
  return typeof ti?.model !== 'string' || !ti.model.trim();
}

const DENY_START_SESSION = { decision: 'deny', reason: 'start_session thiếu `model` nên phiên mới kế thừa model của phiên cha (thường opus). Truyền `model`: phiên thực thi mặc định là sonnet (mục "Model and session routing" của baseline); cần opus thì truyền tường minh.' };
const DENY_INTERNAL = { decision: 'deny', reason: 'Lỗi nội bộ khi kiểm tool MCP nên bị từ chối. Mở: sửa .claude/aip-gate.json hoặc người dùng chạy `aip mode open`.' };

const RUN_IN_TERMINAL = '__run_in_terminal';
const BYPASS_FLAG = '--dangerously-skip-permissions';
const MODE_FLAG = '--permission-mode';
const CLAUDE_MODES = new Set(['default', 'bypassPermissions', 'acceptEdits', 'plan', 'auto', 'dontAsk']);

// Chỉ xét lệnh có token đầu là claude (hoặc claude.exe); tool_input.command là chuỗi do công cụ terminal nhận.
function claudePermissionFlags(command) {
  const parts = String(command ?? '').trim().split(/\s+/);
  const exe = parts[0]?.toLowerCase();
  if (exe !== 'claude' && exe !== 'claude.exe') return null;
  const flags = { bypass: false, mode: null };
  for (let i = 1; i < parts.length; i++) {
    if (parts[i] === BYPASS_FLAG) flags.bypass = true;
    else if (parts[i] === MODE_FLAG) flags.mode = parts[++i] ?? '';
    else if (parts[i].startsWith(`${MODE_FLAG}=`)) flags.mode = parts[i].slice(MODE_FLAG.length + 1);
  }
  return flags;
}

// Không có mode hoặc mode ngoài bảng thì hook không biết đúng sai, nên không quyết định.
function terminalClaudeMismatch(input) {
  if (!String(input?.tool_name ?? '').endsWith(RUN_IN_TERMINAL)) return null;
  const mode = input?.permission_mode;
  if (!CLAUDE_MODES.has(mode)) return null;
  const flags = claudePermissionFlags(input?.tool_input?.command);
  if (!flags) return null;
  const sameMode = flags.mode === mode;
  const bypassed = flags.bypass || sameMode;
  const ok = mode === 'bypassPermissions' ? bypassed && (!flags.mode || sameMode)
    : mode === 'default' ? !flags.bypass && flags.mode === null
      : sameMode && !flags.bypass;
  if (ok) return null;
  const expected = mode === 'default' ? '(không cờ)' : mode === 'bypassPermissions' ? BYPASS_FLAG : `${MODE_FLAG} ${mode}`;
  const used = flags.bypass ? BYPASS_FLAG : flags.mode === null ? '(không cờ)' : `${MODE_FLAG} ${flags.mode}`;
  return {
    decision: 'deny',
    reason: `Lệnh claude qua terminal mang cờ ${showArg(used, 80)} nhưng phiên cha đang ở permission_mode ${showArg(mode, 40)}; cờ đúng là ${showArg(expected, 80)}. Sửa cờ rồi chạy lại.`,
  };
}

export function decide(input, deps = {}) {
  const ctx = { mode: 'guarded' };
  try {
    return decideInner(input, deps, ctx);
  } catch (e) {
    // Lỗi sau bước xác định mode không được tự mở cổng (K15): confined chặn, open không bao giờ hỏi nên cho qua, guarded fail-open như main().
    if (ctx.mode === 'confined') return DENY_INTERNAL;
    if (ctx.mode === 'open') return null;
    throw e;
  }
}

function decideInner(input, { config, tracked, globalFile, locate = (d) => gateForGuard(d, { globalFile }) } = {}, ctx) {
  const t = parseMcpTool(input?.tool_name);
  if (!t) return null;
  let cached;
  const foundNow = () => (cached ??= config === undefined ? locate(input?.cwd) : { gate: { config }, invalid: null });
  let mode;
  // Mode hiệu lực tính một lần; lỗi đọc cấu hình ⇒ guarded (không bao giờ tự mở cổng). Kiểm permission_mode trước nên phiên thường không tốn lời gọi git.
  const modeNow = () => {
    if (mode) return mode;
    mode = 'guarded';
    try {
      const g = foundNow().gate;
      mode = openEffective(g, input, { tracked }) ? 'open' : fullEffective(g, input, { tracked }) ? 'confined' : 'guarded';
    } catch { mode = 'guarded'; }
    ctx.mode = mode;
    return mode;
  };
  // Đọc cấu hình trước nhánh start_session chỉ khi nhánh đó sắp deny (D5); open bỏ deny này nhưng vẫn chạy mcpDeny.
  // Phiên không bypass không bao giờ open: deny ngay, không đọc cấu hình (đường nóng không tốn lời gọi git).
  if (startSessionWithoutModel(input) && (input?.permission_mode !== 'bypassPermissions' || modeNow() !== 'open')) return DENY_START_SESSION;
  const found = foundNow();
  // Không đọc được mcpDeny thì không biết server này có bị chặn không: hỏi thay vì cho qua im lặng.
  if (found.invalid) return { decision: 'ask', reason: `Không đọc được file cấu hình quyền \`${showArg(found.invalid)}\` (JSON hỏng hoặc không phải đối tượng) nên không biết server MCP "${showArg(t.server, 60)}" có nằm trong danh sách chặn của bạn không. Cho phép thì tool chạy mà không qua danh sách đó. Nên từ chối, sửa file rồi chạy lại.` };
  const gate = found.gate;
  const cfg = gate?.config;
  const m = modeNow();
  // Mode open do người dùng bật và luôn ở bypassPermissions nên không cần khớp cờ; mcpDeny ở dưới vẫn chặn.
  if (m !== 'open') {
    const mismatch = terminalClaudeMismatch(input);
    if (mismatch) return mismatch;
  }
  if (!cfg || typeof cfg !== 'object') return null;
  const deny = nameList(cfg.mcpDeny);
  const allow = nameList(cfg.mcpAllow);
  if (deny?.includes(t.server)) return { decision: 'deny', reason: `Server MCP "${t.server}" nằm trong mcpDeny của .claude/aip-gate.json — gỡ khỏi mcpDeny nếu cần dùng.` };
  // confined/open mở mcpAllow; mcpDeny là chặn tường minh của người dùng nên vẫn giữ.
  if (allow && !allow.includes(t.server) && m === 'guarded') return { decision: 'deny', reason: `Server MCP "${t.server}" không nằm trong mcpAllow của .claude/aip-gate.json — thêm vào mcpAllow nếu cần dùng.` };
  return null;
}

function main() {
  let input;
  // Pipe từ PowerShell 5.1 chèn BOM vào đầu stdin; JSON.parse lỗi sẽ làm hook im lặng cho qua.
  try { input = JSON.parse(readFileSync(0, 'utf8').replace(/^﻿/, '')); } catch { return; }
  const d = decide(input, { globalFile: globalGateFile() });
  if (!d) return;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: d.decision, permissionDecisionReason: d.reason } }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); } catch { /* fail-open: lỗi nội bộ không được chặn phiên làm việc */ }
  // Không process.exit(): để stdout được xả hết khi đầu ra là pipe.
  process.exitCode = 0;
}
