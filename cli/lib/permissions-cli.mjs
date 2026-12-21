// Lớp I/O của `aip permissions sync|status`; phần tính toán thuần nằm ở permissions.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { EMPTY_PERMISSIONS, generated, loadPolicy, syncSettings } from './permissions.mjs';
import { cliGate, assertNotLinked } from './mode.mjs';
import { modeName } from '../../core/hooks/scripts/gate-config.mjs';
import { MCP_NONE, globalGateFile } from '../../core/hooks/scripts/gate-file.mjs';

function readText(file) {
  try { return fs.readFileSync(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; e.message = `không đọc được ${file}: ${e.message}`; throw e; }
}

function writeText(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, 'utf8');
}

export const PERMISSIONS_USAGE = 'Cách dùng: aip permissions sync|status [--dry-run] | env on|off --scope <thư mục> | help';
const ARRAYS = ['allow', 'deny', 'ask'];
const stripBom = (t) => t.replace(/^\uFEFF/, '');

export function runPermissions(sub, { root, dryRun = false, out = console.log, err = console.error, run, globalFile = globalGateFile() } = {}) {
  try { return runUnsafe(sub, { root, dryRun, out, err, run, globalFile }); } catch (e) { err(`Lỗi: ${e.message}`); return 1; }
}

function runUnsafe(sub, { root, dryRun, out, err, run, globalFile }) {
  if (sub !== 'sync' && sub !== 'status') { err(PERMISSIONS_USAGE); return 2; }
  const file = path.join(root, '.claude', 'settings.json');
  const info = cliGate(root, { run, globalFile });
  if (info.bad) { err(`Lỗi: ${info.bad} không phải đối tượng JSON hợp lệ; sửa tay trước khi chạy aip permissions.`); return 1; }
  const allowEnvFiles = !info.ignored.includes('allowEnvFiles') && info.config?.allowEnvFiles === true;
  const mode = modeName(info.ignored.includes('mode') ? undefined : info.config?.mode);
  const policy = loadPolicy();
  const old = readText(file);
  // Báo link ngay cả khi --dry-run hoặc file đã khớp để lỗi môi trường lộ ra sớm; status chỉ đọc nên không kiểm.
  if (sub === 'sync') assertNotLinked([file]);
  if (sub === 'status') for (const l of layeredLines(info.layered, root, globalFile, allowEnvFiles)) out(l);
  return sub === 'status'
    ? status({ old, file, policy, allowEnvFiles, out })
    : sync({ old, file, policy, allowEnvFiles, mode, dryRun, out, err });
}

// Khối gate hiệu lực theo tầng của status. Nhiều nguồn thì rút `project <file>` thành `project` cho gọn.
const shortLabel = (l) => (l.startsWith('project ') ? 'project' : l);
const reasonText = (r) => (r === 'file project bị git theo dõi' ? 'đang được git theo dõi' : r.replace(/^sai kiểu \(cần (\w+)\)$/, 'sai kiểu, cần $1'));
export function layeredLines(layered, root, globalFile, allowEnvFiles) {
  if (!globalFile) return [];
  if (!fs.existsSync(globalFile)) return [`Không có file global (${globalFile})`];
  const { config, sources, ignored } = layered;
  const lines = [`Gate hiệu lực tại ${root}`];
  for (const [k, v] of Object.entries(config ?? {})) {
    const src = sources[k].length === 1 ? sources[k][0] : sources[k].map(shortLabel).join(' + ');
    lines.push(`  ${k} = ${k === 'mcpAllow' && v.includes(MCP_NONE) ? 'không server nào được phép (giao các tầng rỗng)' : JSON.stringify(v)} [${src}]`);
  }
  if (ignored.length) lines.push(`Khoá bị bỏ qua: ${ignored.map((i) => `${i.key} [${shortLabel(i.layer)}: ${reasonText(i.reason)}]`).join(', ')}`);
  // settings.json thường được commit cho cả nhóm nên sync/init chỉ xét allowEnvFiles của file project chưa bị git theo dõi.
  if (config?.allowEnvFiles === true && !allowEnvFiles) {
    lines.push(`allowEnvFiles hiệu lực = true từ ${sources.allowEnvFiles.join(' + ')} nhưng settings.json vẫn giữ rule secrets (sync và init chỉ xét file project chưa bị git theo dõi).`);
  }
  return lines;
}

// Rule do người dùng viết có thể chứa ký tự điều khiển (OSC, ESC); in dạng \xNN để terminal không thực thi.
const show = (r) => String(r).replace(/[\u0000-\u001f\u007f-\u009f]/g, (c) => `\\x${c.charCodeAt(0).toString(16).padStart(2, '0')}`);

function printDiff(diff, warnings, out) {
  for (const name of ARRAYS) {
    const d = diff[name];
    out(`${name}: +${d.added.length} -${d.removed.length} =${d.unchanged.length}`);
    for (const r of d.added) out(`  + ${show(r)}`);
    for (const r of d.removed) out(`  - ${show(r)}`);
    for (const r of d.unchanged) out(`  = ${show(r)}`);
  }
  for (const k of diff.keys.added) out(`+ khoá ${k}`);
  for (const w of warnings) out(`⚠ ${w.key}: file=${JSON.stringify(w.user)} policy=${JSON.stringify(w.policy)}`);
}

function sync({ old, file, policy, allowEnvFiles, mode, dryRun, out, err }) {
  const open = mode === 'confined' || mode === 'open';
  let text;
  let diff;
  let warnings = [];
  if (old === null) {
    text = open ? EMPTY_PERMISSIONS : generated(allowEnvFiles);
    ({ diff, warnings } = syncSettings(open ? EMPTY_PERMISSIONS : '{}', policy, { allowEnvFiles }));
    out(`Chưa có ${file}: sẽ tạo mới${open ? ' bản rỗng (mode ' + mode + ')' : ''}.`);
  } else {
    if (open && stripBom(old) === EMPTY_PERMISSIONS) {
      out(`settings.json là bản rỗng của mode ${mode} nên giữ nguyên. Muốn có policy chuẩn: aip mode guarded (sau đó aip permissions sync).`);
      return 0;
    }
    try { ({ text, diff, warnings } = syncSettings(old, policy, { allowEnvFiles })); } catch (e) {
      if (e.code === 'E_SETTINGS_INVALID') { err(`Lỗi: ${file}: ${e.message}; sửa tay trước khi chạy aip permissions sync.`); return 1; }
      throw e;
    }
  }
  if (old !== null || !open) printDiff(diff, warnings, out);
  if (text === old) out('settings.json đã khớp policy, không có thay đổi.');
  else if (old !== null && !ARRAYS.some((n) => diff[n].added.length || diff[n].removed.length) && !diff.keys.added.length) out('Sắp lại thứ tự hoặc bỏ trùng lặp trong mảng rule; rule và khoá không đổi.');
  if (text === old) return 0;
  if (dryRun) { out('--dry-run: không ghi file.'); return 0; }
  writeText(file, text);
  out(`✓ đã ghi ${file}`);
  return 0;
}

function status({ old, file, policy, allowEnvFiles, out }) {
  out(`Nguồn policy: core/permissions/policy.json (version ${policy.version})`);
  if (old === null) { out(`settings.json: không có file (${file}); chạy aip permissions sync để tạo.`); return 0; }
  let parsed;
  try { parsed = JSON.parse(stripBom(old)); } catch (e) { out(`settings.json: JSON hỏng (${e.message}); sửa tay rồi chạy lại.`); return 0; }
  const expected = JSON.parse(generated(allowEnvFiles)).permissions;
  const p = parsed?.permissions && typeof parsed.permissions === 'object' && !Array.isArray(parsed.permissions) ? parsed.permissions : {};
  let sync;
  try { sync = syncSettings(old, policy, { allowEnvFiles }); } catch (e) { out(`settings.json: ${e.message}`); }
  if (stripBom(old) === EMPTY_PERMISSIONS) out('settings.json: bản rỗng (dùng cho mode confined/open); aip permissions sync bỏ qua khi mode đó đang hiệu lực.');
  for (const name of ARRAYS) {
    const have = Array.isArray(p[name]) ? p[name] : [];
    // Rule policy mà người dùng đã đặt ở mảng chặt hơn: sync giữ nguyên và không thêm lại, nên không tính là thiếu.
    const missing = sync ? sync.diff[name].added : expected[name].filter((r) => !have.includes(r));
    const held = sync ? expected[name].filter((r) => !have.includes(r) && !missing.includes(r)) : [];
    const extra = sync?.diff[name].removed ?? [];
    const total = expected[name].length - held.length;
    out(`${name}: ${total - missing.length}/${total}${missing.length ? ` — thiếu: ${missing.join(', ')}` : ''}${held.length ? ` — đã ở mảng chặt hơn: ${held.join(', ')}` : ''}${extra.length ? ` — thừa: ${extra.join(', ')}` : ''}`);
  }
  for (const k of sync?.diff.keys.added ?? []) out(`khoá ${k}: chưa có (sync sẽ thêm)`);
  for (const w of sync?.warnings ?? []) out(`⚠ ${w.key}: file=${JSON.stringify(w.user)} policy=${JSON.stringify(w.policy)}`);
  return 0;
}
