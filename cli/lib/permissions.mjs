import fs from 'node:fs';
import path from 'node:path';
import { CORE_DIR } from './plugins.mjs';

export const POLICY_PATH = path.join(CORE_DIR, 'permissions', 'policy.json');

export const POLICY_VERSION = 2;

// Mỗi nhóm bắt buộc gắn một action cố định để file sinh ra không âm thầm hạ mức bảo vệ.
const REQUIRED_GROUPS = { secrets: 'deny', git_push: 'ask', network: 'ask', production_deploy: 'ask', allow: 'allow' };

// Nhóm allow chỉ được chứa 8 lệnh cụ thể chỉ đọc. echo, find, git diff bị loại vì khớp theo tiền tố nên còn khớp cả dạng ghi (> file, -delete, --output); một rule rộng hơn (`Bash(*)`, `Bash(rm *)`) vô hiệu hoá lớp ask/deny.
const ALLOW_COMMANDS = ['ls', 'cat', 'pwd', 'head', 'tail', 'grep', 'wc', 'git status'];
const ALLOW_RULES = new Set(ALLOW_COMMANDS.map((c) => `Bash(${c} *)`));

// Khoá native mà một policy được phép khai; policy mặc định của aip không khai khoá nào (chưa kiểm với Claude Code thật).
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
      else if (action === 'allow' && !ALLOW_RULES.has(r)) errs.push(`${name}: chỉ nhận 8 lệnh cụ thể chỉ đọc (${ALLOW_COMMANDS.join(', ')}), đang là ${JSON.stringify(r)}`);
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

const stripBom = (text) => text.replace(/^\uFEFF/, '');
const ACTIONS = ['allow', 'deny', 'ask'];

function deepEqual(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => Object.hasOwn(b, k) && deepEqual(a[k], b[k]));
}

// Dạng settings.json mà `aip mode confined|open` ghi: không còn rule nào, dùng để phân biệt với bản sinh đầy đủ.
export const EMPTY_PERMISSIONS = JSON.stringify({ permissions: { deny: [], ask: [] } }, null, 2) + '\n';

// Cùng định dạng `aip init --full` ghi.
export const generated = (allowEnvFiles) =>
  JSON.stringify(buildClaudePermissions(loadPolicy(), { allowEnvFiles }), null, 2) + '\n';

// Hợp của hai biến thể allowEnvFiles ở cả ba mảng, để không sót rule nào khi liệt kê hay nhận diện.
export function aipRules(policy = loadPolicy()) {
  const set = new Set();
  for (const flag of [false, true]) {
    const { permissions } = buildClaudePermissions(policy, { allowEnvFiles: flag });
    for (const action of ACTIONS) for (const r of permissions[action]) set.add(r);
  }
  return set;
}

export function leftoverIn(settingsText, policy = loadPolicy()) {
  let parsed;
  try { parsed = JSON.parse(stripBom(settingsText)); } catch { return []; }
  const p = parsed?.permissions;
  const rules = ACTIONS.flatMap((a) => (Array.isArray(p?.[a]) ? p[a] : []));
  const aip = aipRules(policy);
  return [...new Set(rules.filter((r) => aip.has(r)))];
}

// So theo tập hợp từng mảng nên đổi thứ tự phần tử không làm mất nhận diện; thiếu mảng là rỗng.
// Khoá nào ngoài những gì aip sinh (khoá gốc trừ `model: "sonnet"`, defaultMode, khoá native khác giá trị policy) là dấu của người dùng: trả false để aip mode không thay cả file và làm mất khoá đó.
export function isAipGenerated(settingsText, allowEnvFiles, policy = loadPolicy()) {
  return matchesPermissions(settingsText, buildClaudePermissions(policy, { allowEnvFiles: allowEnvFiles === true }).permissions, true);
}

// Dạng cố định do policy version 1 sinh (chưa có nhóm allow); file thiếu một rule so với dạng này là sửa tay, không phải bản v1.
const LEGACY_V1_DENY = ['Read(.env)', 'Read(.env.local)', 'Read(.env.production)', 'Read(.env.development)'];
const LEGACY_V1_ASK = ['Bash(git push *)', 'WebFetch', 'Bash(curl *)', 'Bash(wget *)', 'Bash(kubectl apply *)', 'Bash(terraform apply *)', 'Bash(helm upgrade *)'];

export function isLegacyGenerated(settingsText, allowEnvFiles) {
  return matchesPermissions(settingsText, { deny: allowEnvFiles === true ? [] : LEGACY_V1_DENY, ask: LEGACY_V1_ASK, allow: [] });
}

// `model: "sonnet"` là khoá gốc duy nhất `aip init --full` ghi ngoài `permissions`; chỉ bản hiện tại mới có (allowInitModel), bản v1 thì không.
function matchesPermissions(settingsText, expected, allowInitModel = false) {
  let parsed;
  try { parsed = JSON.parse(stripBom(settingsText)); } catch { return false; }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || Object.keys(parsed).some((k) => k !== 'permissions' && !(allowInitModel && k === 'model' && parsed.model === 'sonnet'))) return false;
  const p = parsed.permissions;
  if (!p || typeof p !== 'object' || Array.isArray(p)) return false;
  const nativeOk = Object.keys(p).every((k) => ACTIONS.includes(k) || (ROOT_KEYS.includes(k) && expected[k] !== undefined && deepEqual(p[k], expected[k])));
  return nativeOk && ACTIONS.every((a) => {
    const actual = p[a] === undefined ? [] : p[a];
    if (!Array.isArray(actual) || !actual.every((r) => typeof r === 'string')) return false;
    const want = new Set(expected[a]);
    const got = new Set(actual);
    return got.size === want.size && [...got].every((r) => want.has(r));
  });
}

const settingsError = (message) => Object.assign(new Error(message), { code: 'E_SETTINGS_INVALID' });

const unique = (list) => [...new Set(list)];

// Độ chặt của mảng: deny thắng ask thắng allow.
const STRICTNESS = { allow: 1, ask: 2, deny: 3 };

/**
 * Đồng bộ ba mảng rule và các khoá native của settings.json theo policy mà không đụng rule hay khoá người dùng.
 * Rule của policy nằm ở mảng chặt hơn mảng policy khai là rule người dùng siết chặt: giữ nguyên, không thêm vào mảng policy;
 * chỉ gỡ khi mảng hiện tại lỏng hơn, hoặc rule không còn ở mảng nào của policy (biến thể allowEnvFiles hiện tại).
 * Thuần: không đọc, không ghi file. Text trả về giữ nguyên byte khi không có gì đổi.
 */
export function syncSettings(text, policy, { allowEnvFiles = false } = {}) {
  let parsed;
  try { parsed = JSON.parse(stripBom(text)); } catch (e) { throw settingsError(`không phải JSON hợp lệ: ${e.message}`); }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw settingsError('không phải đối tượng JSON');
  const before = JSON.stringify(parsed);
  const expected = buildClaudePermissions(policy, { allowEnvFiles }).permissions;
  const aip = aipRules(policy);
  if (!parsed.permissions || typeof parsed.permissions !== 'object' || Array.isArray(parsed.permissions)) parsed.permissions = {};
  const p = parsed.permissions;

  const file = {};
  for (const action of ['deny', 'ask', 'allow']) {
    if (p[action] !== undefined && !Array.isArray(p[action])) throw settingsError(`permissions.${action} phải là mảng`);
    file[action] = p[action] ?? [];
  }
  // Mảng policy khai cho từng rule ở biến thể hiện tại; rule khai ở nhiều mảng thì lấy mảng chặt nhất.
  const level = new Map();
  for (const a of ACTIONS) for (const r of expected[a]) if (!level.has(r) || STRICTNESS[a] > STRICTNESS[level.get(r)]) level.set(r, a);

  const diff = { deny: null, ask: null, allow: null, keys: { added: [], warned: [] } };
  for (const action of ['deny', 'ask', 'allow']) {
    const current = file[action];
    const inFile = new Set(current);
    // Rule thuộc người dùng, hoặc rule policy mà người dùng đã đặt ở mảng chặt hơn mảng policy khai.
    const kept = (r) => !aip.has(r) || (level.has(r) && STRICTNESS[action] > STRICTNESS[level.get(r)]);
    const heldStricter = (r) => ACTIONS.some((a) => STRICTNESS[a] > STRICTNESS[action] && file[a].includes(r));
    const want = expected[action].filter((r) => level.get(r) === action && (inFile.has(r) || !heldStricter(r)));
    const present = current.filter((r) => !kept(r));
    // Giữ nguyên mảng khi rule aip trong đó đã đúng bộ và đúng thứ tự: tránh đảo vị trí rule người dùng mà không có lý do.
    const settled = current.length === inFile.size && deepEqual(present, want);
    const next = settled ? current : unique([...current.filter(kept), ...want]);
    const removed = unique(present.filter((r) => !want.includes(r)));
    diff[action] = {
      added: want.filter((r) => !inFile.has(r)),
      removed,
      unchanged: unique(current).filter((r) => !removed.includes(r)),
    };
    p[action] = next;
  }

  const warnings = [];
  for (const key of ROOT_KEYS) {
    if (expected[key] === undefined) continue;
    if (p[key] === undefined) { p[key] = structuredClone(expected[key]); diff.keys.added.push(key); }
    else if (!deepEqual(p[key], expected[key])) { warnings.push({ key, user: p[key], policy: expected[key] }); diff.keys.warned.push(key); }
  }

  const changed = JSON.stringify(parsed) !== before;
  return { text: changed ? JSON.stringify(parsed, null, 2) + '\n' : text, diff, warnings };
}
