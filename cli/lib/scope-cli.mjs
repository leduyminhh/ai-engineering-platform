// aip mode|permissions … --scope <dir>: ghi và xem khoá `scopes` của file global (<home>/.claude/aip-gate.json).
// Phần thuần (scopeKeyOf, applyScope) tách khỏi I/O như mode.mjs. Zero-dependency.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { scopeKeyError, normDir } from '../../core/hooks/scripts/gate-file.mjs';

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
    return { config: { ...config, scopes: next }, existingKey, removedKeys, changed: true };
  }

  if (entry !== undefined && !isObject(entry)) throw new Error(`mục scope ${JSON.stringify(existingKey)} không phải đối tượng; sửa tay trước`);
  const merged = { ...(entry ?? {}), ...patch };
  const next = existingKey
    ? Object.fromEntries(entries.map(([k, v]) => [k, k === existingKey ? merged : v]))
    : { ...(scopes ?? {}), [key]: merged };
  return { config: { ...config, scopes: next }, existingKey, removedKeys: [], changed: JSON.stringify(entry) !== JSON.stringify(merged) };
}
