// Output writer + small helpers shared by the CLI and adapters.
import fs from 'node:fs';
import path from 'node:path';

export function ensureDir(d) { fs.mkdirSync(d, { recursive: true }); }

export function rmrf(d) { fs.rmSync(d, { recursive: true, force: true }); }

// File transform không đổi thì chép byte: đọc utf8 rồi ghi lại sẽ làm hỏng file nhị phân.
function copyFile(src, dst, rel, transform) {
  if (transform) {
    const text = fs.readFileSync(src, 'utf8');
    const out = transform(rel, text);
    if (out !== text) {
      fs.writeFileSync(dst, out, 'utf8');
      return;
    }
  }
  fs.copyFileSync(src, dst);
}

function copyDir(src, dst, rel, transform) {
  ensureDir(dst);
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d, `${rel}/${e.name}`, transform);
    else copyFile(s, d, `${rel}/${e.name}`, transform);
  }
}

/**
 * Materialize the file list an adapter returns into outDir.
 * Each entry is one of:
 *   { path, content }   -> write text file
 *   { path, copyFrom }  -> copy a single file
 *   { path, copyDir }   -> copy a directory tree
 * `path` is always relative to outDir and uses '/' separators.
 * `transform(relPath, text)` (tuỳ chọn) áp lên mọi file ghi ra; trả nguyên text nghĩa là giữ nguyên byte.
 * Returns the number of files written/copied.
 */
export function writeFiles(outDir, files, { transform } = {}) {
  let count = 0;
  for (const f of files) {
    const dest = path.join(outDir, f.path);
    if (f.content != null) {
      ensureDir(path.dirname(dest));
      fs.writeFileSync(dest, transform ? transform(f.path, f.content) : f.content, 'utf8');
      count++;
    } else if (f.copyFrom) {
      ensureDir(path.dirname(dest));
      copyFile(f.copyFrom, dest, f.path, transform);
      count++;
    } else if (f.copyDir) {
      if (fs.existsSync(f.copyDir)) { copyDir(f.copyDir, dest, f.path, transform); count++; }
    }
  }
  return count;
}

// Plain scalar chỉ an toàn khi không mở đầu bằng ký tự cấu trúc YAML và không chứa ": " / " #";
// mô tả tiếng Việt thường có ": " hoặc dấu " nên phải quote, nếu không parser chặt báo "mapping values are not allowed here".
// Chuỗi trông như bool/số/null phải quote, nếu không YAML đọc lại thành kiểu khác.
const PLAIN_UNSAFE = /^[\s"'#&*!|>%@`\[\]{},?:-]|:(?:\s|$)|\s#|\s$|["\n\r\t]|^(?:true|false|null|~|-?\d+(?:\.\d+)?)$/i;

/** Chuỗi YAML an toàn: plain khi vô hại, ngược lại double-quoted kiểu JSON (YAML 1.2 chấp nhận). */
export function yamlScalar(v) {
  const s = String(v);
  return s === '' || PLAIN_UNSAFE.test(s) ? JSON.stringify(s) : s;
}

const plainValue = (v) => (typeof v === 'boolean' || typeof v === 'number' ? String(v) : yamlScalar(v));

/** Emit a YAML frontmatter block from an ordered list of [key, value] pairs. */
export function frontmatter(pairs) {
  const lines = ['---'];
  for (const [k, v] of pairs) {
    if (v === undefined || v === null) continue;
    if (Array.isArray(v)) {
      if (!v.length) continue;
      lines.push(`${k}:`, ...v.map((x) => `  - ${plainValue(x)}`));
    } else if (typeof v === 'object') {
      const es = Object.entries(v).filter(([, x]) => x !== undefined && x !== null);
      if (!es.length) continue;
      lines.push(`${k}:`, ...es.map(([mk, mv]) => `  ${mk}: ${plainValue(mv)}`));
    } else {
      lines.push(`${k}: ${plainValue(v)}`);
    }
  }
  lines.push('---');
  return lines.join('\n');
}
