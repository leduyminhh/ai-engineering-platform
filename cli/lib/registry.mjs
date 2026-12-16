// Sổ project đã `aip init`, để `aip sync` làm mới khối baseline mà không phải vào từng project. Zero-dependency.
// File riêng `<home>/.ai-engineering/projects.json`, không trộn vào manifest.json của install.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * $AIP_REGISTRY_FILE đổi vị trí sổ. $AIE_INSTALL_ROOT (cô lập test) mà không có file sổ tường minh thì trả null:
 * home thật không được dính vào lần chạy bị cô lập, và `scopeRoot` không dùng được vì gốc đó chính là project.
 */
export function registryPath(env = process.env) {
  if (env.AIP_REGISTRY_FILE) return path.resolve(env.AIP_REGISTRY_FILE);
  if (env.AIE_INSTALL_ROOT) return null;
  return path.join(os.homedir(), '.ai-engineering', 'projects.json');
}

// win32 không phân biệt hoa/thường nên hai cách viết cùng một thư mục phải ra cùng khoá.
export const projectKey = (p) => {
  const abs = path.resolve(p);
  return process.platform === 'win32' ? abs.toLowerCase() : abs;
};

/** Sổ thiếu file = rỗng; file hỏng thì ném để không ghi đè mất danh sách cũ. */
export function readRegistry(file) {
  if (!file) return [];
  let text;
  try { text = fs.readFileSync(file, 'utf8'); }
  catch (e) { if (e.code === 'ENOENT') return []; throw e; }
  let data;
  try { data = JSON.parse(text.replace(/^﻿/, '')); }
  catch { throw new Error(`${file} không phải JSON hợp lệ — sửa tay hoặc xoá file rồi chạy lại; chưa ghi gì.`); }
  if (!data || typeof data !== 'object' || !Array.isArray(data.projects) || data.projects.some((p) => typeof p !== 'string')) {
    throw new Error(`${file} không đúng dạng {"projects": [<đường dẫn>]} — sửa tay hoặc xoá file rồi chạy lại; chưa ghi gì.`);
  }
  return data.projects;
}

/** Thêm các đường dẫn chưa có (so theo `projectKey`), giữ thứ tự cũ. @returns {string[]} các mục thật sự được thêm */
export function addProjects(file, roots) {
  if (!file) return [];
  const projects = readRegistry(file);
  const seen = new Set(projects.map(projectKey));
  const added = [];
  for (const r of roots) {
    const abs = path.resolve(r);
    if (seen.has(projectKey(abs))) continue;
    seen.add(projectKey(abs));
    added.push(abs);
  }
  if (!added.length) return [];
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ projects: [...projects, ...added] }, null, 2) + '\n', 'utf8');
  return added;
}

/** Ghi nhớ project sau `aip init` thành công; lỗi sổ chỉ thành cảnh báo vì init đã xong việc chính. @returns {string|null} cảnh báo */
export function rememberProject(root, file = registryPath()) {
  try { addProjects(file, [root]); return null; }
  catch (e) { return `không ghi được sổ project (${e.message}); aip init vẫn xong, aip sync sẽ chưa thấy project này.`; }
}
