// Marketplace Claude Code đã đăng ký trên máy (chỉ đọc). Claude Code nạp skill và hook của marketplace
// kiểu directory thẳng từ `path` của nó, nên build đè lên đó làm hỏng phiên ở mọi project.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function claudeConfigDir() {
  return process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
}

/** [{name, path}] của marketplace kiểu directory; file thiếu hoặc hỏng → []. */
export function directoryMarketplaces(configDir = claudeConfigDir()) {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(path.join(configDir, 'plugins', 'known_marketplaces.json'), 'utf8').replace(/^\uFEFF/, ''));
  } catch { return []; }
  return Object.entries(data && typeof data === 'object' ? data : {})
    .map(([name, m]) => ({ name, path: m && m.source && m.source.source === 'directory' ? m.source.path : null }))
    .filter((m) => typeof m.path === 'string' && m.path);
}

const within = (child, parent) => {
  const r = path.relative(path.resolve(parent), path.resolve(child));
  return r === '' || (!r.startsWith('..') && !path.isAbsolute(r));
};

/** Marketplace directory mà `dir` trùng, chứa, hoặc nằm trong. */
export function overlappingMarketplaces(dir, list = directoryMarketplaces()) {
  return list.filter((m) => within(m.path, dir) || within(dir, m.path));
}

export const samePath = (a, b) => path.relative(path.resolve(a), path.resolve(b)) === '';
