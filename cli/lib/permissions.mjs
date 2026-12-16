import fs from 'node:fs';
import path from 'node:path';
import { CORE_DIR } from './plugins.mjs';

export const POLICY_PATH = path.join(CORE_DIR, 'permissions', 'policy.json');

export const POLICY_VERSION = 2;

// Mỗi nhóm bắt buộc gắn một action cố định để file sinh ra không âm thầm hạ mức bảo vệ.
const REQUIRED_GROUPS = { secrets: 'deny', git_push: 'ask', network: 'ask', production_deploy: 'ask', allow: 'allow' };

// Nhóm allow chỉ được chứa lệnh đọc cụ thể; một rule rộng hơn (`Bash(*)`, `Bash(rm *)`) vô hiệu hoá lớp ask/deny.
const ALLOW_COMMANDS = ['ls', 'cat', 'echo', 'pwd', 'head', 'tail', 'grep', 'find', 'wc', 'git status', 'git diff'];
const ALLOW_RULES = new Set(ALLOW_COMMANDS.map((c) => `Bash(${c} *)`));

const ROOT_KEYS = ['additionalDirectories', 'blockWritesOutsideWorkingDirectories', 'blockReadsOutsideWorkingDirectories', 'sandbox'];

// Chỉ các dạng quy tắc đã đối chiếu tài liệu; ký tự điều khiển bị loại để một quy tắc không thể chứa quy tắc khác.
const RULE_PATTERNS = [
  /^Read\([^()\x00-\x1f\x7f]+\)$/,
  /^Bash\([^()\x00-\x1f\x7f*]*[^()\x00-\x1f\x7f* ] \*\)$/,
  /^WebFetch$/,
  /^WebFetch\(domain:[^()\x00-\x1f\x7f]+\)$/,
  /^mcp__[A-Za-z0-9_-]+__\*$/,
];

// Cờ duy nhất một nhóm được phép dùng để tự bỏ khỏi file sinh ra.
const OMIT_FLAG = 'allowEnvFiles';

export function loadPolicy(file = POLICY_PATH) {
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
}

export function isValidRule(rule) {
  return typeof rule === 'string' && RULE_PATTERNS.some((re) => re.test(rule));
}

export function checkPolicy(policy) {
  const errs = [];
  if (policy && typeof policy === 'object' && policy.version !== POLICY_VERSION) errs.push(`policy: version phải là ${POLICY_VERSION}, đang là ${JSON.stringify(policy.version)}`);
  if (!policy || typeof policy !== 'object' || !policy.groups || typeof policy.groups !== 'object') {
    return ['policy: thiếu đối tượng groups'];
  }
  for (const name of Object.keys(policy.groups)) {
    if (!Object.hasOwn(REQUIRED_GROUPS, name)) errs.push(`nhóm lạ: ${name}`);
  }
  for (const [name, action] of Object.entries(REQUIRED_GROUPS)) {
    const g = policy.groups[name];
    if (!g) { errs.push(`thiếu nhóm: ${name}`); continue; }
    if (Object.hasOwn(g, 'omitWhen') && g.omitWhen !== OMIT_FLAG) errs.push(`${name}: omitWhen chỉ nhận "${OMIT_FLAG}", đang là ${JSON.stringify(g.omitWhen)}`);
    if (g.action !== action) errs.push(`${name}: action phải là ${action}, đang là ${JSON.stringify(g.action)}`);
    if (!Array.isArray(g.rules) || g.rules.length === 0) { errs.push(`${name}: rules rỗng`); continue; }
    for (const r of g.rules) {
      if (!isValidRule(r)) errs.push(`${name}: quy tắc không hợp lệ ${JSON.stringify(r)}`);
      else if (action === 'allow' && !ALLOW_RULES.has(r)) errs.push(`${name}: chỉ nhận lệnh đọc cụ thể (${ALLOW_COMMANDS.join(', ')}), đang là ${JSON.stringify(r)}`);
    }
  }
  for (const key of Object.keys(policy)) {
    if (key !== 'version' && key !== 'groups' && !ROOT_KEYS.includes(key)) errs.push(`policy: khoá cấp gốc lạ ${key}`);
  }
  const dirs = policy.additionalDirectories;
  if (dirs !== undefined && !(Array.isArray(dirs) && dirs.every((d) => typeof d === 'string' && (path.posix.isAbsolute(d) || path.win32.isAbsolute(d))))) {
    errs.push('policy: additionalDirectories phải là mảng đường dẫn tuyệt đối');
  }
  for (const key of ['blockWritesOutsideWorkingDirectories', 'blockReadsOutsideWorkingDirectories']) {
    if (policy[key] !== undefined && typeof policy[key] !== 'boolean') errs.push(`policy: ${key} phải là boolean`);
  }
  const sb = policy.sandbox;
  if (sb !== undefined && !(sb && typeof sb === 'object' && !Array.isArray(sb) && typeof sb.enabled === 'boolean')) errs.push('policy: sandbox phải là object có enabled kiểu boolean');
  return errs;
}

// Không bao giờ xuất defaultMode: chế độ mặc định của phiên là quyết định của người dùng, không phải của aip.
export function buildClaudePermissions(policy, flags = {}) {
  const out = { deny: new Set(), ask: new Set(), allow: new Set() };
  for (const g of Object.values(policy.groups)) {
    if (g.omitWhen === OMIT_FLAG && flags[OMIT_FLAG] === true) continue;
    if (!Object.hasOwn(out, g.action)) throw new Error(`policy: action phải là deny, ask hoặc allow, đang là ${JSON.stringify(g.action)}`);
    for (const r of g.rules) out[g.action].add(r);
  }
  const permissions = { deny: [...out.deny], ask: [...out.ask], allow: [...out.allow] };
  for (const key of ROOT_KEYS) if (policy[key] !== undefined) permissions[key] = policy[key];
  return { permissions };
}
