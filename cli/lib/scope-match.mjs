// Phân loại và so khớp khoá `scopes` của file global theo đúng luật của resolveLayered; dùng chung cho lệnh xem và cho aip mode. Zero-dependency.
import fs from 'node:fs';
import { scopeKeyError, normDir } from '../../core/hooks/scripts/gate-file.mjs';
import { modeName } from '../../core/hooks/scripts/gate-config.mjs';

const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Cùng luật với resolveLayered: khoá sai hoặc trùng sau chuẩn hoá bị bỏ qua.
export function classifyScopes(config) {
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

export const depthOf = (key) => normDir(key).split('/').filter(Boolean).length;

/**
 * Mode do các scope bao phủ `dir` đặt, không tính file project: scope sâu nhất có khoá `mode`; null khi không scope nào đặt hoặc file global không đọc được.
 */
export function scopeModeAt(dir, globalFile) {
  let g;
  try { g = JSON.parse(fs.readFileSync(globalFile, 'utf8').replace(/^\uFEFF/, '')); } catch { return null; }
  if (!isObject(g)) return null;
  const target = normDir(dir);
  const covering = classifyScopes(g).valid
    .filter(([key, v]) => typeof v.mode === 'string' && (target === normDir(key) || target.startsWith(`${normDir(key)}/`)))
    .sort((x, y) => depthOf(x[0]) - depthOf(y[0]));
  const deepest = covering.at(-1);
  return deepest ? { key: deepest[0], mode: modeName(deepest[1].mode) } : null;
}
