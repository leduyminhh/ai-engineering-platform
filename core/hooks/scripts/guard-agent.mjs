#!/usr/bin/env node
// PreToolUse(Agent|Task): chặn một lần mỗi (phiên, subagent_type) khi gọi subagent mà thiếu `model`, để subagent không kế thừa model của phiên (thường opus).
// Lý do deny dặn model gọi lại ngay với `model`; không bao giờ ask. agentModelGuard: once (mặc định) | deny | off; mode open bỏ guard.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { gateForGuard, openEffective } from './gate-config.mjs';
import { globalGateFile } from './gate-file.mjs';

const DEFAULT_TYPES = ['general-purpose'];

const REASON = 'Gọi Agent thiếu `model` nên subagent kế thừa model của phiên (thường opus, đắt). Gọi lại NGAY Agent với `model`: '
  + 'haiku cho việc máy móc, sonnet cho việc logic, opus chỉ cho review toàn nhánh, bảo mật, debug khó. '
  + 'Đây là chặn một lần, không hỏi người dùng; nếu công cụ báo lỗi khi có `model` thì gọi lại không truyền `model` để qua. '
  + 'Tắt guard: "agentModelGuard": "off" trong .claude/aip-gate.json.';

// Chỉ nhận mảng chuỗi; phần tử sai kiểu bị bỏ, khoảng trắng hai đầu được cắt (phân biệt hoa thường).
function typeList(v) {
  return Array.isArray(v) ? v.filter((x) => typeof x === 'string').map((x) => x.trim()).filter(Boolean) : [];
}

const safe = (s) => String(s).replace(/[^\w-]/g, '_');

// deps: { config (tiêm thay cho đọc file; null = không cấu hình), locate, tracked, tmpdir, marker: { has, set } }; mọi lỗi trả null (fail-open).
export function decide(input, deps = {}) {
  try {
    if (input?.tool_name !== 'Agent' && input?.tool_name !== 'Task') return null;
    const ti = input.tool_input;
    if (typeof ti?.model === 'string' && ti.model.trim()) return null;
    const type = typeof ti?.subagent_type === 'string' && ti.subagent_type.trim() ? ti.subagent_type.trim() : DEFAULT_TYPES[0];

    const { config, tracked, globalFile, locate = (d) => gateForGuard(d, { globalFile }) } = deps;
    // Vắng subagent_type được tính là general-purpose (mặc định của công cụ).
    const gate = config === undefined ? locate(input.cwd).gate : { config };
    const cfg = gate?.config && typeof gate.config === 'object' ? gate.config : {};
    if (!typeList(cfg.agentModelTypes).includes(type) && !DEFAULT_TYPES.includes(type)) return null;

    const guard = cfg.agentModelGuard;
    if (guard === 'off') return null;
    // open chỉ hiệu lực khi phiên chạy bypassPermissions (do người dùng bật) và file cấu hình không bị git theo dõi.
    if (input.permission_mode === 'bypassPermissions' && openEffective(gate, input, { tracked })) return null;
    if (guard === 'deny') return { decision: 'deny', reason: REASON };

    const sid = typeof input.session_id === 'string' ? safe(input.session_id) : '';
    if (!sid) return null;
    const mark = path.join(deps.tmpdir(), 'aip-agent-guard', `${sid}-${safe(type)}`);
    if (deps.marker.has(mark)) return null;
    // Không ghi được dấu thì không deny: tránh chặn lặp vô hạn một lời gọi không có cách nhớ đã chặn.
    deps.marker.set(mark);
    return { decision: 'deny', reason: REASON };
  } catch { return null; }
}

function realDeps() {
  return {
    globalFile: globalGateFile(),
    tmpdir: () => os.tmpdir(),
    marker: {
      has: (m) => existsSync(m),
      // flag wx: không đi theo symlink đặt sẵn ở tmpdir; đã tồn tại thì ném lỗi và hook cho qua.
      set: (m) => { mkdirSync(path.dirname(m), { recursive: true }); writeFileSync(m, '', { flag: 'wx' }); },
    },
  };
}

function main() {
  let input;
  // Pipe từ PowerShell 5.1 chèn BOM vào đầu stdin; JSON.parse lỗi sẽ làm hook im lặng cho qua.
  try { input = JSON.parse(readFileSync(0, 'utf8').replace(/^﻿/, '')); } catch { return; }
  const d = decide(input, realDeps());
  if (!d) return;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: d.decision, permissionDecisionReason: d.reason } }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); } catch { /* fail-open: lỗi nội bộ không được chặn phiên làm việc */ }
  // Không process.exit(): để stdout được xả hết khi đầu ra là pipe.
  process.exitCode = 0;
}
