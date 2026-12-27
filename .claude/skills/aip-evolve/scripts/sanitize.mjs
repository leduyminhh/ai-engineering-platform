// Bộ lọc trước khi ghi evolution/clusters.md: dữ liệu đến từ project của người dùng, file ghi nằm trong repo aip.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { scrub } from '../../../../core/skills/plan-execution/scripts/secret-scrub.mjs';
import { hideSecrets } from './diagnose.mjs';

export const REPO_DIRS = ['core', 'plugins', 'workflows', 'templates', path.join('.claude', 'skills')];
export const REDACTED = '[đã lọc]';
// 7 là độ dài băm rút gọn của git: ngắn hơn thì tiền tố băm trùng ngẫu nhiên với từ hex thường và lọc nhầm.
const MIN_HASH = 7;
const HASH_RE = new RegExp(`[0-9a-f]{${MIN_HASH},}`, 'gi');

export function buildRepoFiles(root) {
  const files = new Set();
  const walk = (dir) => {
    for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, d.name);
      if (d.isDirectory()) walk(p);
      else files.add(path.relative(root, p).split(path.sep).join('/'));
    }
  };
  for (const d of REPO_DIRS) if (fs.existsSync(path.join(root, d))) walk(path.join(root, d));
  return files;
}

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function hashesOf(name) {
  return ['sha256', 'sha1', 'md5'].map((a) => crypto.createHash(a).update(name).digest('hex'));
}

export function sanitizeText(text, { projectNames = [], repoFiles = new Set() } = {}) {
  // Che bí mật trước lọc đường dẫn (lọc đường dẫn cắt đôi URL); hideSecrets chạy trước scrub vì cần còn tên khoá.
  let s = scrub(hideSecrets(String(text ?? '')));
  s = s.replace(/`[^`]*`?/g, REDACTED);
  // Đường dẫn: ổ đĩa Windows, UNC, POSIX tuyệt đối, rồi tương đối có dấu / hoặc \.
  s = s.replace(/[A-Za-z]:[\\/][^\s,;:()"'<>]*/g, REDACTED);
  s = s.replace(/\\\\[^\s,;:()"'<>]+/g, REDACTED);
  s = s.replace(/(^|[^\p{L}\p{N}_.-])\/[^\s,;:()"'<>]+/gu, `$1${REDACTED}`);
  s = s.replace(/[\p{L}\p{N}_.-]+(?:[\\/][\p{L}\p{N}_.-]+)+[\\/]?/gu, REDACTED);
  for (const name of projectNames.filter(Boolean)) {
    s = s.replace(new RegExp(escRe(name), 'gi'), REDACTED);
    for (const h of hashesOf(name)) s = s.replace(HASH_RE, (m) => (h.startsWith(m.toLowerCase()) ? REDACTED : m));
  }
  const basenames = [...repoFiles].map((f) => f.slice(f.lastIndexOf('/') + 1));
  // Tên file có đuôi chỉ giữ khi trỏ tới một file có thật của aip (vd finish.md, design.template.md).
  s = s.replace(/(?<![\p{L}\p{N}_.-])[\p{L}\p{N}_-]+(?:\.[\p{L}\p{N}_-]+)*\.[A-Za-z][A-Za-z0-9]{0,9}(?![\p{L}\p{N}_-])/gu, (m) => (basenames.some((b) => b === m || b.startsWith(`${m}.`)) ? m : REDACTED));
  return s;
}
