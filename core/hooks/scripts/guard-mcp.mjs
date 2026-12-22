#!/usr/bin/env node
// PreToolUse(mcp__.*): chặn tool của server MCP theo mcpAllow/mcpDeny trong <git-root>/.claude/aip-gate.json; chặn start_session thiếu model; kiểm cờ permission_mode của lệnh claude qua terminal.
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

// Tách theo khoảng trắng ngoài nháy; dấu nháy bao bị bỏ, nội dung có khoảng trắng trong nháy là một token.
// escape=true: "\" tiêu thụ ký tự kế sau như POSIX; escape=false: "\" là ký tự thường (đường dẫn Windows kết thúc bằng "\").
function splitTokens(command, escape) {
  const tokens = [];
  const s = String(command ?? '').trim();
  let cur = '';
  let started = false;
  let quote = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quote) {
      if (quote === '"' && escape && ch === '\\') {
        if (i + 1 < s.length) cur += s[i += 1];
        else cur += ch;
      } else if (ch === quote) quote = null;
      else cur += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      started = true;
    } else if (/\s/.test(ch)) {
      if (started) tokens.push(cur);
      cur = '';
      started = false;
    } else {
      cur += ch;
      started = true;
    }
  }
  if (started) tokens.push(cur);
  return tokens;
}

// Chỉ xét lệnh có token đầu là claude (hoặc claude.exe); tool_input.command là chuỗi do công cụ terminal nhận.
function claudeFlagsFromTokens(parts) {
  const exe = parts[0]?.toLowerCase();
  if (exe !== 'claude' && exe !== 'claude.exe') return null;
  const flags = { bypass: false, mode: null };
  // Quét toàn bộ token sau tên lệnh: giá trị cờ trong nháy không dừng quét, còn prompt trong nháy là một token nên chữ trong đó không thành cờ.
  for (let i = 1; i < parts.length; i++) {
    const p = parts[i];
    if (p === BYPASS_FLAG) flags.bypass = true;
    else if (p === MODE_FLAG) {
      const v = parts[++i] ?? '';
      flags.mode = v === 'default' ? null : v;
    } else if (p.startsWith(`${MODE_FLAG}=`)) {
      const v = p.slice(MODE_FLAG.length + 1);
      flags.mode = v === 'default' ? null : v;
    }
  }
  return flags;
}

// Dấu \" trong nháy kép mơ hồ giữa escape kiểu POSIX và backslash cuối đường dẫn Windows nên tách cả hai cách hiểu, lọc trùng bộ cờ.
function claudePermissionFlags(command) {
  const sets = [];
  const seen = new Set();
  for (const escape of [true, false]) {
    const flags = claudeFlagsFromTokens(splitTokens(command, escape));
    if (!flags) continue;
    const key = JSON.stringify([flags.bypass, flags.mode]);
    if (seen.has(key)) continue;
    seen.add(key);
    sets.push(flags);
  }
  return sets.length ? sets : null;
}

// Không có mode hoặc mode ngoài bảng thì hook không biết đúng sai, nên không quyết định.
function terminalClaudeMismatch(input) {
  if (!String(input?.tool_name ?? '').endsWith(RUN_IN_TERMINAL)) return null;
  const mode = input?.permission_mode;
  if (!CLAUDE_MODES.has(mode)) return null;
  const sets = claudePermissionFlags(input?.tool_input?.command);
  if (!sets) return null;
  // Hợp cờ giữa hai cách tách: cờ thấy được ở cách tách còn lại không được gây deny oan.
  const bypass = sets.some((f) => f.bypass);
  const modes = [...new Set(sets.map((f) => f.mode).filter((m) => m !== null))];
  const candidates = modes.length ? modes : [null];
  for (const flagsMode of candidates) {
    const sameMode = flagsMode === mode;
    const bypassed = bypass || sameMode;
    const ok = mode === 'bypassPermissions' ? bypassed && (!flagsMode || sameMode)
      : mode === 'default' ? !bypass && flagsMode === null
        : sameMode && !bypass;
    if (ok) continue;
    const expected = mode === 'default' ? '(không cờ)' : mode === 'bypassPermissions' ? BYPASS_FLAG : `${MODE_FLAG} ${mode}`;
    const seen = [];
    if (bypass) seen.push(BYPASS_FLAG);
    if (flagsMode !== null) seen.push(`${MODE_FLAG} ${flagsMode}`);
    const used = seen.length ? seen.join(' + ') : '(không cờ)';
    return {
      decision: 'deny',
      reason: `Lệnh claude qua terminal mang cờ ${showArg(used, 80)} nhưng phiên cha đang ở permission_mode ${showArg(mode, 40)}; cờ đúng là ${showArg(expected, 80)}. Sửa cờ rồi chạy lại.`,
    };
  }
  return null;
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
  const cfgObj = cfg && typeof cfg === 'object' ? cfg : null;
  const deny = nameList(cfgObj?.mcpDeny);
  const allow = nameList(cfgObj?.mcpAllow);
  // mcpDeny là chặn tường minh của người dùng nên báo trước lệch cờ và vẫn chặn ở mode open.
  if (deny?.includes(t.server)) return { decision: 'deny', reason: `Server MCP "${t.server}" nằm trong mcpDeny của .claude/aip-gate.json — gỡ khỏi mcpDeny nếu cần dùng.` };
  // Mode open do người dùng bật và luôn ở bypassPermissions nên không cần khớp cờ.
  if (m !== 'open') {
    const mismatch = terminalClaudeMismatch(input);
    if (mismatch) return mismatch;
  }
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
