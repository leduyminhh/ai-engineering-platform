// aip mode|permissions … --scope <dir>: ghi và xem khoá `scopes` của file global (<home>/.claude/aip-gate.json).
// Phần thuần (scopeKeyOf, applyScope) tách khỏi I/O như mode.mjs. Zero-dependency.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { scopeKeyError, normDir, resolveLayered } from '../../core/hooks/scripts/gate-file.mjs';
import { assertNotLinked } from './mode.mjs';
import { layeredLines } from './permissions-cli.mjs';

const fwd = (p) => p.replace(/\\/g, '/');

function accountHome() {
  try { return os.userInfo().homedir; } catch { return null; }
}

// Chỉ đoạn có dạng ~<số> mới hỏi realpath, nên tên thật như `build~2` không bị từ chối; đường dẫn chưa tồn tại để bước statSync báo.
function hasShortName(resolved) {
  const parts = resolved.split(path.sep);
  for (let i = 1; i < parts.length; i++) {
    if (!/~\d/.test(parts[i])) continue;
    try {
      const real = path.basename(fs.realpathSync.native(parts.slice(0, i + 1).join(path.sep)));
      if (real.toLowerCase() !== parts[i].toLowerCase()) return true;
    } catch { /* không tồn tại */ }
  }
  return false;
}

/**
 * Đường dẫn người dùng gõ → khoá scope hợp lệ, hoặc { error, code: 2 }.
 * Đi qua cùng scopeKeyError của resolver để khoá ghi ra không bị resolver bỏ qua.
 */
export function scopeKeyOf(dir, { home = accountHome(), yes = false, mustExist = true } = {}) {
  const fail = (error) => ({ error, code: 2 });
  if (typeof dir !== 'string' || !dir.trim()) return fail('--scope cần một thư mục tuyệt đối');
  // Không trim: dấu cách ở cuối đoạn cuối là một phần tên thư mục trên Windows và phải bị kiểm bên dưới.
  const raw = dir;
  const rawErr = scopeKeyError(raw, {});
  if (rawErr) return fail(`--scope "${raw}": ${rawErr}`);
  const resolved = path.resolve(raw);
  // Resolver không realpath: tên 8.3 hoặc đoạn kết thúc bằng dấu cách/chấm không khớp cwd thật, scope sẽ vô hiệu im lặng.
  if (process.platform === 'win32') {
    if (resolved.split(path.sep).some((s) => /[ .]$/.test(s))) return fail(`--scope "${raw}": có đoạn kết thúc bằng dấu cách hoặc chấm; Windows bỏ ký tự đó nên scope sẽ không khớp`);
    if (hasShortName(resolved)) return fail(`--scope "${raw}": chứa tên rút gọn 8.3; dùng tên đầy đủ của thư mục`);
  }
  const isRoot = path.parse(resolved).root === resolved;
  const isHome = home != null && normDir(resolved) === normDir(home);
  if ((isRoot || isHome) && !yes) {
    return fail(`--scope "${raw}" là ${isRoot ? 'gốc ổ đĩa' : 'thư mục home'}, quyền sẽ phủ mọi project dưới đó; thêm --yes nếu đúng là ý bạn`);
  }
  if (mustExist) {
    let st;
    try { st = fs.statSync(resolved); } catch { return fail(`--scope "${raw}" không tồn tại`); }
    if (!st.isDirectory()) return fail(`--scope "${raw}" không phải thư mục`);
  }
  // Gốc ổ đĩa giữ dấu / cuối (`E:/`): bỏ nó thì `E:` không qua scopeKeyError.
  const key = isRoot ? fwd(resolved) : fwd(resolved).replace(/\/+$/, '');
  const keyErr = scopeKeyError(key, {});
  return keyErr ? fail(`--scope "${raw}": ${keyErr}`) : { key };
}

const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

/**
 * Áp một thay đổi lên `scopes[<key>]` mà không đụng khoá nào khác (kể cả thứ tự).
 * `patch` gộp vào mục; `remove` gỡ cả mục. Hai khoá trùng sau chuẩn hoá thì ném lỗi: resolver bỏ qua cả hai nên không đoán khoá nào cần sửa.
 */
export function applyScope(config, { key, patch, remove = false }) {
  const scopes = config.scopes;
  if (scopes !== undefined && !isObject(scopes)) throw new Error('khoá "scopes" của file global không phải đối tượng; sửa tay trước');
  const entries = Object.entries(scopes ?? {});
  const target = normDir(key);
  // Khoá resolver bỏ qua (tương đối, ~, UNC…) không phải mục thật: normDir giải khoá tương đối theo cwd nên nếu không lọc sẽ khớp nhầm.
  const same = entries.filter(([k]) => !scopeKeyError(k, {}) && normDir(k) === target).map(([k]) => k);
  if (same.length > 1) throw new Error(`hai khoá scope trùng nhau sau chuẩn hoá: ${same.map((k) => JSON.stringify(k)).join(', ')}; gộp tay thành một trước`);
  const existingKey = same[0] ?? null;
  const entry = existingKey ? scopes[existingKey] : undefined;

  if (remove) {
    if (!existingKey) return { config, existingKey, removedKeys: [], changed: false };
    const removedKeys = isObject(entry) ? Object.keys(entry) : [];
    const next = Object.fromEntries(entries.filter(([k]) => k !== existingKey));
    const pinned = isObject(entry) && (entry.mode === 'guarded' || entry.allowEnvFiles === false);
    return { config: { ...config, scopes: next }, existingKey, removedKeys, changed: true, pinned };
  }

  if (entry !== undefined && !isObject(entry)) throw new Error(`mục scope ${JSON.stringify(existingKey)} không phải đối tượng; sửa tay trước`);
  const merged = { ...(entry ?? {}), ...patch };
  const next = existingKey
    ? Object.fromEntries(entries.map(([k, v]) => [k, k === existingKey ? merged : v]))
    : { ...(scopes ?? {}), [key]: merged };
  return { config: { ...config, scopes: next }, existingKey, removedKeys: [], changed: JSON.stringify(entry) !== JSON.stringify(merged) };
}

const FS = { readFileSync: fs.readFileSync, writeFileSync: fs.writeFileSync, renameSync: fs.renameSync, unlinkSync: fs.unlinkSync, mkdirSync: fs.mkdirSync };
const dump = (obj) => JSON.stringify(obj, null, 2) + '\n';
const stripBom = (t) => t.replace(/^\uFEFF/, '');

// null = chưa có file; ném lỗi khi không đọc được hoặc không phải đối tượng JSON.
function readGlobal(globalFile, fsApi) {
  let text;
  try { text = fsApi.readFileSync(globalFile, 'utf8'); } catch (e) {
    if (e.code === 'ENOENT') return { text: null, config: {} };
    throw new Error(`không đọc được ${globalFile}: ${e.message}`);
  }
  let config;
  try { config = JSON.parse(stripBom(text)); } catch { config = null; }
  if (!isObject(config)) throw new Error(`${globalFile} không phải đối tượng JSON hợp lệ; sửa tay trước khi chạy lệnh này`);
  return { text, config };
}

// Ghi qua file tạm cùng thư mục rồi đổi tên; đọc lại file ngay trước khi đổi tên để không đè thay đổi tay xảy ra giữa chừng.
function writeAtomic(globalFile, nextText, before, fsApi) {
  assertNotLinked([globalFile]);
  fsApi.mkdirSync(path.dirname(globalFile), { recursive: true });
  const tmp = `${globalFile}.${process.pid}.tmp`;
  let created = false;
  try {
    fsApi.writeFileSync(tmp, nextText, { encoding: 'utf8', flag: 'wx' });
    created = true;
    if (readGlobal(globalFile, fsApi).text !== before) throw new Error(`${globalFile} đã đổi trong lúc ghi; chạy lại lệnh`);
    fsApi.renameSync(tmp, globalFile);
  } catch (e) {
    // Chỉ xoá file do chính lần ghi này tạo; wx thất bại vì file có sẵn thì đó không phải của ta.
    if (created) { try { fsApi.unlinkSync(tmp); } catch (u) { e.message += ` (không xoá được file tạm ${tmp}: ${u.message})`; } }
    throw e;
  }
}

const LOOSEN_WARN = (key) => [
  `  ⚠ Repo clone về dưới ${key} cũng nhận quyền của scope này; khai scope hẹp nhất có thể.`,
];
const MODE_WARN = [
  '  ⚠ confined/open chỉ có hiệu lực khi phiên chạy bypassPermissions (--permission-mode bypassPermissions hoặc đặt trong settings người dùng); project không tự bật được bypass.',
  '  ⚠ Agent trong phiên bypass vẫn có thể tự sửa file global bằng script do chính nó viết; hook không phải ranh giới chống agent bị chiếm quyền.',
  '  ⚠ Windows native không có sandbox: "trong thư mục" chỉ theo cấu hình hook; muốn nhốt thật hãy dùng WSL2, VM hoặc container.',
];

function mutate({ patch, remove = false }, { dir, dryRun = false, yes = false, globalFile, out = console.log, err = console.error, fsApi = FS }) {
  try {
    if (!globalFile) { err('Lỗi: không xác định được thư mục home của tài khoản nên không biết file global nằm đâu.'); return 1; }
    // Không đòi --yes khi gỡ: scope home hay gốc ổ đĩa đã ghi bằng --yes phải gỡ được bằng lệnh. Mục ghim guarded có thể đang khoét scope nông hơn, nên gỡ nó được cảnh báo riêng bên dưới.
    const k = scopeKeyOf(dir, { yes: yes || remove, mustExist: !remove });
    if (k.error) { err(`Lỗi: ${k.error}`); return k.code; }
    const { text, config } = readGlobal(globalFile, fsApi);
    const r = applyScope(config, { key: k.key, patch, remove });
    if (remove && !r.changed) { out(`Không có scope tại ${k.key}; không ghi gì.`); return 0; }
    const shownKey = r.existingKey ?? k.key;
    const entry = remove ? null : r.config.scopes[shownKey];
    out(remove ? `Gỡ scope ${shownKey}: ${r.removedKeys.length ? r.removedKeys.join(', ') : '(rỗng)'}` : `scopes[${JSON.stringify(shownKey)}] = ${JSON.stringify(entry, null, 2)}`);
    if (dryRun) { out('--dry-run: không ghi file.'); return 0; }
    if (r.changed) writeAtomic(globalFile, dump(r.config), text, fsApi);
    out(`✓ ${remove ? 'đã gỡ scope' : r.changed ? 'đã ghi scope' : 'scope đã đúng, không đổi'} ${shownKey}`);
    out(`  file global: ${globalFile}`);
    if (remove && r.pinned) out('  ⚠ Mục vừa gỡ ghim guarded hoặc allowEnvFiles=false; quyền của scope nông hơn hoặc global có thể áp lại ở thư mục này. Xem dòng hiệu lực bên dưới.');
    if (r.config.mode !== undefined) out('  ⚠ file global có "mode" ở cấp cao nhất: tầng global bỏ qua khoá đó (mode chỉ khai trong scope), lệnh này không đụng tới.');
    const loosens = !remove && (['confined', 'open'].includes(patch.mode) || patch.allowEnvFiles === true);
    if (loosens) for (const l of LOOSEN_WARN(shownKey)) out(l);
    if (!remove && ['confined', 'open'].includes(patch.mode)) for (const l of MODE_WARN) out(l);
    const layered = resolveLayered(path.resolve(dir), { globalFile });
    for (const l of layeredLines(layered, path.resolve(dir), globalFile, false)) out(l);
    if (!remove) {
      const lost = layered.ignored.find((i) => i.key === `scopes.${shownKey}`);
      if (lost) { err(`Lỗi: khoá vừa ghi bị resolver bỏ qua (${lost.reason}); kiểm tra ${globalFile}`); return 1; }
    }
    return 0;
  } catch (e) { err(`Lỗi: ${e.message}`); return 1; }
}

/** aip mode <mode> --scope D và aip permissions env on|off --scope D: patch là { mode } hoặc { allowEnvFiles }. */
export const runScopeSet = (patch, opts) => mutate({ patch }, opts);
/** aip mode unset --scope D. */
export const runScopeUnset = (opts) => mutate({ remove: true }, opts);

// Cùng luật với resolveLayered: khoá sai hoặc trùng sau chuẩn hoá bị bỏ qua.
function classifyScopes(config) {
  const entries = Object.entries(isObject(config.scopes) ? config.scopes : {});
  const count = new Map();
  for (const [key, v] of entries) if (!scopeKeyError(key, v)) count.set(normDir(key), (count.get(normDir(key)) ?? 0) + 1);
  const valid = [];
  const skipped = [];
  for (const [key, v] of entries) {
    const why = scopeKeyError(key, v) ?? (count.get(normDir(key)) > 1 ? 'khoá scope trùng sau chuẩn hoá' : null);
    if (why) skipped.push(`scopes.${key} [${why}]`); else valid.push([key, v]);
  }
  return { valid, skipped };
}

const depthOf = (key) => normDir(key).split('/').filter(Boolean).length;

/** aip mode status --scope D: mục khớp chính xác, scope bao phủ và gate hiệu lực tại D. Chỉ đọc. */
export function runScopeStatus({ dir, globalFile, out = console.log, err = console.error, fsApi = FS }) {
  try {
    if (!globalFile) { err('Lỗi: không xác định được thư mục home của tài khoản nên không biết file global nằm đâu.'); return 1; }
    const k = scopeKeyOf(dir, { yes: true, mustExist: false });
    if (k.error) { err(`Lỗi: ${k.error}`); return k.code; }
    const { text, config } = readGlobal(globalFile, fsApi);
    if (text === null) { out(`Không có file global (${globalFile})`); return 0; }
    out(`File global: ${globalFile}`);
    const { valid } = classifyScopes(config);
    const target = normDir(k.key);
    const exact = valid.find(([key]) => normDir(key) === target);
    out(exact ? `Scope tại ${exact[0]}: ${JSON.stringify(exact[1], null, 2)}` : `Không có scope tại ${k.key}`);
    const covering = valid.filter(([key]) => normDir(key) !== target && target.startsWith(`${normDir(key)}/`)).sort((a, b) => depthOf(a[0]) - depthOf(b[0]));
    if (covering.length) {
      out('Scope bao phủ (nông → sâu):');
      for (const [key, v] of covering) out(`  ${key}  mode=${v.mode ?? '-'}`);
    }
    const root = path.resolve(dir);
    for (const l of layeredLines(resolveLayered(root, { globalFile }), root, globalFile, false)) out(l);
    return 0;
  } catch (e) { err(`Lỗi: ${e.message}`); return 1; }
}

/** aip mode scopes: mọi scope trong file global, mục sai hoặc trùng ở dòng riêng. Chỉ đọc. */
export function runScopes({ globalFile, out = console.log, err = console.error, fsApi = FS }) {
  try {
    if (!globalFile) { err('Lỗi: không xác định được thư mục home của tài khoản nên không biết file global nằm đâu.'); return 1; }
    const { text, config } = readGlobal(globalFile, fsApi);
    if (text === null) { out(`Không có file global (${globalFile})`); return 0; }
    out(`File global: ${globalFile}`);
    const { valid, skipped } = classifyScopes(config);
    let shown = 0;
    for (const [key, v] of valid) {
      const others = Object.keys(v).filter((x) => x !== 'mode');
      out(`${key}  mode=${v.mode ?? '-'}${others.length ? `  khác: ${others.join(', ')}` : ''}`);
      shown++;
    }
    if (!shown) out('Không có scope hợp lệ nào.');
    if (skipped.length) out(`Khoá bị bỏ qua: ${skipped.join(', ')}`);
    if (config.mode !== undefined) out('⚠ "mode" ở cấp cao nhất của file global bị bỏ qua (mode chỉ khai trong scope).');
    return 0;
  } catch (e) { err(`Lỗi: ${e.message}`); return 1; }
}
