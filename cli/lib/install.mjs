// install / check / uninstall logic — file-copy theo provider × scope, track bằng manifest.
// Zero-dependency. Build output (build/<provider>/) là nguồn copy; tự build nếu thiếu.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, execSync } from 'node:child_process';
import { directoryMarketplaces, samePath } from './claude-marketplaces.mjs';
import { REPO_ROOT, loadPlugins, loadCore, loadMarketplace, loadPublished, loadWorkflows } from './plugins.mjs';
import { expandWorkflowDeps, missingDeps, WORKFLOW_PROVIDERS } from './workflows.mjs';
import { scopeRoot, manifestPath, PROVIDER_LAYOUT, PROVIDERS } from './paths.mjs';
import { pack } from './pack.mjs';
import { BEGIN as MB_BEGIN, END as MB_END, removeManagedBlock, importsAgentsMd, extractBaselineBlock, baselineStatus } from './managed-block.mjs';

// ── phát hiện môi trường ───────────────────────────────────────────────────
/** true nếu kit chạy từ trong node_modules (đã cài như package) → KHÔNG link vào đó
 *  (link sẽ gãy khi npm update/gỡ kit); thay vào đó copy để bản cài self-contained. */
export function linkDisabledForRoot(repoRoot) {
  return repoRoot.split(/[\\/]+/).includes('node_modules');
}
const USE_LINK = !linkDisabledForRoot(REPO_ROOT);

const BUILD_DIR = path.join(REPO_ROOT, 'build');

// ── fs helpers ───────────────────────────────────────────────────────────────
function copyFileRec(src, dest, files, skipped) {
  // File đã có mà không phải do lần cài này đặt → của người dùng/công cụ khác, không đè.
  if (skipped && fs.existsSync(dest) && !files.includes(dest)) { skipped.push(dest); return; }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  files.push(dest);
}
function copyDirRec(src, destDir, files, skipped) {
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(destDir, e.name);
    if (e.isDirectory()) copyDirRec(s, d, files, skipped);
    else copyFileRec(s, d, files, skipped);
  }
}
/** Dọn các thư mục cha rỗng từ `start` lên tới (không gồm) `stopAt`. */
function pruneEmptyDirs(start, stopAt) {
  let dir = start;
  while (dir.startsWith(stopAt) && dir !== stopAt) {
    try {
      if (fs.readdirSync(dir).length === 0) { fs.rmdirSync(dir); dir = path.dirname(dir); }
      else break;
    } catch { break; }
  }
}
/** Xóa file rồi dọn các thư mục cha rỗng (an toàn — không đụng file người dùng). */
function removeFileAndPruneEmpty(file, stopAt) {
  try { fs.rmSync(file, { force: true }); } catch { /* ignore */ }
  pruneEmptyDirs(path.dirname(file), stopAt);
}

/** Kiểu symlink theo nền tảng: Windows dùng junction cho THƯ MỤC (không cần admin). */
function symlinkType(isDir) {
  if (process.platform === 'win32') return isDir ? 'junction' : 'file';
  return isDir ? 'dir' : 'file';
}
/** true nếu `p` là symlink HOẶC junction (readlink chạy được cho cả hai; ném với dir thật). */
function isLinkPath(p) { try { fs.readlinkSync(p); return true; } catch { return false; } }
function linksTo(link, src) { try { return path.resolve(path.dirname(link), fs.readlinkSync(link)) === path.resolve(src); } catch { return false; } }

/** Gỡ một LINK an toàn: unlink (symlink) / rmdir (junction) — KHÔNG xóa nội dung target. */
function removeLinkAndPruneEmpty(link, stopAt) {
  try {
    const st = fs.lstatSync(link);
    if (st.isSymbolicLink()) fs.unlinkSync(link);   // symlink (file/dir POSIX)
    else if (st.isDirectory()) fs.rmdirSync(link);  // junction Windows (chỉ gỡ reparse point)
    else fs.unlinkSync(link);                        // file (copy-fallback) — phòng hờ
  } catch { /* ignore */ }
  pruneEmptyDirs(path.dirname(link), stopAt);
}

// ── manifest ─────────────────────────────────────────────────────────────────
// Ba trường của entry plugin-mode đi vào dòng lệnh `claude` (cmd.exe trên Windows); manifest có thể đến từ repo lạ.
const CLI_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
function safeForCli(entry) {
  if (entry?.mode !== 'plugin') return true;
  const values = [entry.marketplace, entry.cliScope, ...[entry.plugins].flat()];
  const bad = values.filter((v) => v !== undefined && !(typeof v === 'string' && CLI_NAME.test(v)));
  if (bad.length) console.warn(`[aip] Bỏ qua bản cài plugin có giá trị không hợp lệ trong manifest: ${bad.map((v) => JSON.stringify(v)).join(', ')}. ` +
    'Plugin đã cài thật thì gỡ bằng `claude plugin uninstall`.');
  return !bad.length;
}

function readManifest(scope) {
  const p = manifestPath(scope);
  if (!fs.existsSync(p)) return { version: 1, installs: [] };
  // Manifest hỏng không được coi là trống: lần gỡ kế sẽ xoá nó và mọi file đã cài mất dấu.
  let m;
  try { m = JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '')); } catch (e) {
    throw new Error(`Manifest hỏng, không đọc được: ${p} (${e.message}). Sửa hoặc xoá thủ công rồi chạy lại; aip không tự ghi đè.`);
  }
  if (!m || !Array.isArray(m.installs)) throw new Error(`Manifest sai dạng (thiếu mảng "installs"): ${p}. Sửa hoặc xoá thủ công rồi chạy lại; aip không tự ghi đè.`);
  m.installs = m.installs.filter(safeForCli);
  return m;
}
function writeManifest(scope, m) {
  const p = manifestPath(scope);
  if (!m.installs.length) {
    try { fs.rmSync(p, { force: true }); } catch { /* */ }
    // Dọn thư mục .ai-engineering nếu đã rỗng (best-effort; còn file khác → rmdir ném, bỏ qua).
    try { fs.rmdirSync(path.dirname(p)); } catch { /* không rỗng hoặc không tồn tại */ }
    return;
  }
  fs.mkdirSync(path.dirname(p), { recursive: true }); // đảm bảo .ai-engineering tồn tại trước khi ghi
  // Ghi qua file tạm rồi rename để ngắt giữa chừng không để lại manifest cụt.
  const tmp = `${p}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(m, null, 2) + '\n');
  fs.renameSync(tmp, p);
}

// ── khối baseline legacy ───────────────────────────────────────────────────────
// Khối baseline thuộc `aip init` ở project; install không ghi nữa. aip cũ ghi khối vào file chỉ dẫn
// global (~/.claude/CLAUDE.md, ~/.codex/AGENTS.md) và lưu `managed[]` trong entry: chỉ ở scope global
// mới gỡ, vì ở project khối đó nay do init sở hữu.
function cleanLegacyManaged(root, scope, entries) {
  if (scope !== 'global') return;
  for (const rel of new Set(entries.flatMap((e) => e.managed || []))) {
    // manifest có thể bị sửa tay: không đụng file ngoài root.
    const abs = typeof rel === 'string' && !path.isAbsolute(rel) ? path.join(root, rel) : null;
    const back = abs && path.relative(root, abs);
    if (!abs || back.startsWith('..') || path.isAbsolute(back)) {
      console.warn(`[aip] Bỏ qua managed[] không hợp lệ trong manifest (ngoài ${root} hoặc không phải đường dẫn tương đối): ${JSON.stringify(rel)}`);
      continue;
    }
    if (isLinkPath(abs)) {
      console.warn(`[aip] Bỏ qua khối baseline cũ ở ${rel}: là symlink/junction, gỡ sẽ sửa file đích.`);
      continue;
    }
    if (!fs.existsSync(abs)) continue;
    const text = fs.readFileSync(abs, 'utf8');
    const next = removeManagedBlock(text);
    if (next === text) {
      if (text.includes(MB_BEGIN) || text.includes(MB_END)) console.warn(`[aip] ${rel} có marker khối baseline hỏng — giữ nguyên, sửa tay.`);
      continue;
    }
    if (next.trim() === '') removeFileAndPruneEmpty(abs, root);
    else fs.writeFileSync(abs, next);
  }
}

// ── build ensure ─────────────────────────────────────────────────────────────
export function ensureBuilt(provider) {
  execFileSync('node', ['cli/build.mjs', '--target', provider], { cwd: REPO_ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
}

// ── claude plugin-mode (cài THẬT như plugin qua `claude` CLI, không phải skills phẳng) ───────
// Khác mode 'skills' (copy/symlink vào .claude/skills/): mode 'plugin' đăng ký build/claude làm
// marketplace dạng directory rồi `claude plugin install <id>@<mkt>` để Claude quản lý như plugin
// thật (namespaced <id>:<skill>, core tự kéo qua dependencies). aip không tự ghi settings.json
// — uỷ cho `claude` CLI (nguồn chuẩn) để check/uninstall do chính Claude Code theo dõi.

/** scope của aip → --scope của `claude plugin` (global = toàn máy = user). */
export function claudeCliScope(scope) { return scope === 'global' ? 'user' : 'project'; }

// Bản sao chỉ dựng từ nhánh đã merge, không từ nhánh đang checkout của repo phát triển.
const SNAPSHOT_REF = 'master';

/**
 * Thư mục marketplace dạng directory mà `claude plugin marketplace add` trỏ tới: bản sao cố định
 * ngoài cây làm việc. Claude Code nạp hook/skill thẳng từ đây, nên không được là build/ của repo.
 */
export function claudeMarketplaceDir() { return path.join(scopeRoot('global'), '.ai-engineering', 'marketplace', 'claude'); }

/**
 * Dựng lại bản sao marketplace claude. Git checkout: cây của commit `ref` qua index tạm (không đụng
 * index, cây làm việc, nhánh), build bằng cli/build.mjs của chính commit đó; commit không đổi thì giữ
 * bản sao. Gói npm: build của gói. Đổi chỗ bằng rename để cửa sổ thiếu file ngắn nhất.
 */
export function refreshClaudeSnapshot({ repoRoot = REPO_ROOT, dest = claudeMarketplaceDir(),
  ref = process.env.AIP_SNAPSHOT_REF || SNAPSHOT_REF } = {}) {
  const git = (args, env = {}) => execFileSync('git', ['-C', repoRoot, ...args],
    { encoding: 'utf8', stdio: 'pipe', env: { ...process.env, ...env } }).trim();
  const fromGit = shouldGitPull(repoRoot);
  let commit = null;
  if (fromGit) {
    try { commit = git(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]); } catch { /* báo dưới */ }
    if (!commit) throw new Error(`Không tìm thấy "${ref}" trong ${repoRoot}: bản sao plugin chỉ dựng từ nhánh đã merge (đổi bằng AIP_SNAPSHOT_REF).`);
    let cur = null;
    try { cur = JSON.parse(fs.readFileSync(path.join(dest, '.aip-snapshot.json'), 'utf8')); } catch { /* chưa có */ }
    if (cur && cur.commit === commit && fs.existsSync(path.join(dest, '.claude-plugin', 'marketplace.json'))) {
      return { dir: dest, ref, commit, reused: true };
    }
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-snapshot-'));
  const next = `${dest}.new`, old = `${dest}.old`;
  const rm = (p) => { try { fs.rmSync(p, { recursive: true, force: true }); } catch { /* file đang mở: để lần sau dọn */ } };
  try {
    let src = repoRoot;
    if (fromGit) {
      src = path.join(tmp, 'src');
      const env = { GIT_INDEX_FILE: path.join(tmp, 'index') };
      git(['read-tree', commit], env);
      git(['checkout-index', '-a', `--prefix=${src.split(path.sep).join('/')}/`], env);
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    rm(next);
    execFileSync(process.execPath, [path.join(src, 'cli', 'build.mjs'), '--target', 'claude', '--out', next],
      { cwd: src, stdio: ['ignore', 'ignore', 'pipe'] });
    fs.writeFileSync(path.join(next, '.aip-snapshot.json'),
      JSON.stringify({ ref: fromGit ? ref : null, commit, builtAt: new Date().toISOString() }, null, 2) + '\n');
    rm(old);
    if (fs.existsSync(dest)) fs.renameSync(dest, old);
    try { fs.renameSync(next, dest); } catch (err) { if (fs.existsSync(old)) fs.renameSync(old, dest); throw err; }
  } catch (err) {
    rm(next);
    const detail = (err.stderr || err.message || '').toString().trim().split('\n').filter(Boolean).slice(-1)[0];
    throw new Error(`Dựng bản sao plugin ở ${dest} lỗi, giữ bản cũ: ${detail}. File đang bị khoá thì đóng phiên Claude rồi chạy lại.`);
  } finally {
    rm(tmp);
    rm(old);
  }
  return { dir: dest, ref: fromGit ? ref : null, commit, reused: false };
}

/** Marketplace đang đăng ký ở đường dẫn khác bản sao (vd build/ của repo) thì gỡ trước khi add lại. */
function registerClaudeMarketplace(cmd) {
  const reg = directoryMarketplaces().find((m) => m.name === cmd.marketplace);
  if (reg && !samePath(reg.path, cmd.dir)) runClaudeCli(cmd.marketplaceRemove, { tolerate: true });
  runClaudeCli(cmd.add, { tolerate: true }); // đã đăng ký đúng chỗ thì `claude` báo trùng → bỏ qua
}

/**
 * PURE: dựng đúng các argv cho `claude plugin …` (không thực thi — để test argv tất định).
 * core KHÔNG cài tường minh trong `installs`: domain plugin tự kéo core qua dependency "core" trong
 * plugin.json. NHƯNG cache plugin của Claude key theo VERSION — nếu core@<ver> đã cache (bản cũ, cài
 * trước khi thêm skill dùng chung mới) thì `plugin install` domain sẽ no-op dependency core ("already
 * installed") và KHÔNG re-copy → git-workflow không tới Claude. Nên trước khi cài domain phải:
 *   marketplaceUpdate (làm mới snapshot nguồn = build/claude) + coreUninstall (gỡ core cũ) → lần cài
 *   domain kế tiếp kéo LẠI core TƯƠI qua dependency (đã xác nhận: "+ 1 dependency: core", re-copy đủ skill).
 * @returns {{cliScope:string, marketplace:string, dir:string, add:string[], marketplaceUpdate:string[],
 *            coreUninstall:string[], installs:string[][], uninstalls:string[][], marketplaceRemove:string[]}}
 */
export function claudePluginCommands({ pluginIds, scope, marketplaceName, marketplaceDir }) {
  const cliScope = claudeCliScope(scope);
  const at = (id) => `${id}@${marketplaceName}`;
  return {
    cliScope,
    marketplace: marketplaceName,
    dir: marketplaceDir,
    add: ['plugin', 'marketplace', 'add', marketplaceDir, '--scope', cliScope],
    marketplaceUpdate: ['plugin', 'marketplace', 'update', marketplaceName],
    coreUninstall: ['plugin', 'uninstall', at('core'), '--scope', cliScope, '-y'],
    installs: pluginIds.map((id) => ['plugin', 'install', at(id), '--scope', cliScope]),
    uninstalls: pluginIds.map((id) => ['plugin', 'uninstall', at(id), '--scope', cliScope, '-y']),
    marketplaceRemove: ['plugin', 'marketplace', 'remove', marketplaceName, '--scope', cliScope],
  };
}

/**
 * PURE: argv để REFRESH plugin-mode (dùng cho `aip update`). Cache plugin của Claude key theo
 * VERSION (backend/2.0.0); kit đổi nội dung nhưng không bump version → `plugin install`/`plugin update`
 * no-op ("already at latest") và cache KHÔNG được re-copy. Refresh đúng = `marketplace update <mkt>`
 * (làm mới snapshot nguồn) + với TỪNG plugin: uninstall (-y, tolerate) rồi install (force re-copy).
 * @returns {{marketplaceUpdate:string[], pairs:Array<{id:string, uninstall:string[], install:string[]}>}}
 */
export function claudePluginRefreshCommands({ pluginIds, scope, marketplaceName }) {
  const cliScope = claudeCliScope(scope);
  const at = (id) => `${id}@${marketplaceName}`;
  // core PHẢI được refresh TƯỜNG MINH: lúc install đầu core chỉ được kéo theo qua dependency của
  // domain plugin, KHÔNG cài riêng. Cache plugin của Claude key theo VERSION (cache/<mkt>/core/1.0.0);
  // uninstall/install domain plugin KHÔNG re-copy core khi version core không đổi → SKILL DÙNG CHUNG
  // mới thêm vào core (vd git-workflow) không bao giờ tới Claude. `plugin update`/`install` cũng no-op
  // ("already at latest"). Chỉ uninstall(-y) rồi install core mới buộc re-copy từ snapshot marketplace
  // vừa `marketplace update`. Prepend core (dedup) để nó được làm mới TRƯỚC các domain plugin.
  const ids = [...new Set(['core', ...pluginIds])];
  return {
    marketplaceUpdate: ['plugin', 'marketplace', 'update', marketplaceName],
    pairs: ids.map((id) => ({
      id,
      uninstall: ['plugin', 'uninstall', at(id), '--scope', cliScope, '-y'],
      install: ['plugin', 'install', at(id), '--scope', cliScope],
    })),
  };
}

/** Bọc 1 đối số shell trên Windows (execSync nối chuỗi) — chỉ thêm "" khi có ký tự cần bảo vệ. */
function shQuote(arg) { return /[\s"&|<>^()]/.test(arg) ? `"${arg.replace(/"/g, '\\"')}"` : arg; }

/**
 * Chạy `claude <argv>`. Trên Windows `claude` là shim (.cmd) → dùng shell. Trả {ok, out|err}.
 * KHÔNG ném khi lệnh fail (để gọi nơi khác quyết định bỏ qua, vd marketplace add trùng); CHỈ
 * ném khi không tìm thấy `claude` trên PATH (ENOENT) — báo lỗi rõ cho người dùng.
 */
function runClaudeCli(argv, { tolerate = false, timeout } = {}) {
  try {
    const out = process.platform === 'win32'
      ? execSync(['claude', ...argv].map(shQuote).join(' '), { encoding: 'utf8', stdio: 'pipe', timeout })
      : execFileSync('claude', argv, { encoding: 'utf8', stdio: 'pipe', timeout });
    return { ok: true, out: String(out || '') };
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      throw new Error("Không tìm thấy lệnh 'claude' trên PATH. Cần cài Claude Code CLI để dùng --as-plugin.");
    }
    if (!tolerate) {
      const detail = (err.stderr || err.stdout || err.message || '').toString().trim().split('\n')[0];
      throw new Error(`'claude ${argv.join(' ')}' lỗi: ${detail}`);
    }
    return { ok: false, err };
  }
}

/** Thuần: đọc output `claude plugin list`, trả plugin của marketplace này kèm version đã cài. */
export function parseClaudePluginList(text, marketplaceName) {
  const out = [];
  let cur = null;
  for (const raw of String(text || '').split('\n')) {
    const line = raw.trim();
    const head = line.match(/^❯\s+([a-z0-9-]+)@(.+)$/);
    if (head) { cur = head[2] === marketplaceName ? { id: head[1], version: null } : null; if (cur) out.push(cur); continue; }
    const ver = line.match(/^Version:\s*(\S+)/);
    if (ver && cur) cur.version = ver[1];
  }
  return out;
}

// CLI liệt kê bản ghi scope project/local của mọi project kèm projectPath; bản ghi của project khác không thuộc root đang kiểm.
const sameDir = (a, b) => path.relative(path.resolve(a), path.resolve(b)) === '';

/** Output `claude plugin list --json`; null khi không phải JSON để caller rơi về parser text (CLI cũ). */
export function parseClaudePluginJson(text, marketplaceName, root) {
  let data;
  try { data = JSON.parse(String(text || '')); } catch { return null; }
  const rows = Array.isArray(data) ? data : (data && Array.isArray(data.installed) ? data.installed : null);
  if (!rows) return null;
  return rows
    .filter((r) => r && typeof r.id === 'string' && r.id.endsWith(`@${marketplaceName}`))
    .filter((r) => !root || typeof r.projectPath !== 'string' || sameDir(r.projectPath, root))
    .map((r) => ({ id: r.id.slice(0, -(`@${marketplaceName}`.length)), version: r.version || null }));
}

/** Thuần: plugin vừa đã cài dạng plugin vừa nằm trong lựa chọn skills-mode (theo thứ tự lựa chọn, không trùng). */
export function claudePluginOverlap(installedIds, selectedPluginIds) {
  const installed = new Set(installedIds || []);
  return [...new Set(selectedPluginIds || [])].filter((id) => installed.has(id));
}

/** Cảnh báo (không chặn) khi skills-mode sắp cài skill của plugin đã cài dạng plugin → skill hiện hai lần. */
function warnClaudePluginDuplicates(effSet, root) {
  if (process.env.AIE_INSTALL_ROOT) return; // test cô lập: không hỏi claude CLI thật
  let installed = [];
  try {
    const j = runClaudeCli(['plugin', 'list', '--json'], { tolerate: true, timeout: 15000 });
    if (!j.ok) return;
    installed = (parseClaudePluginJson(j.out, loadMarketplace().name, root) || []).map((e) => e.id);
  } catch { return; } // không có CLI → bỏ qua im lặng
  const selected = [...new Set([...effSet].map((sid) => sid.split('/')[0]))];
  const dup = claudePluginOverlap(installed, selected);
  if (dup.length) {
    console.warn(`[aip] đã cài dạng plugin: ${dup.join(', ')} — skill sẽ xuất hiện hai lần; gỡ một trong hai ` +
      `(claude plugin uninstall <id>@${loadMarketplace().name}, hoặc aip uninstall).`);
  }
}

/** Đối chiếu version plugin đã cài trong Claude Code với nguồn; không có CLI → available=false, không ném. */
function claudeDoctor(root) {
  const mkt = loadMarketplace().name;
  let entries = null;
  try {
    const j = runClaudeCli(['plugin', 'list', '--json'], { tolerate: true, timeout: 15000 });
    if (j.ok) entries = parseClaudePluginJson(j.out, mkt, root);
  } catch { /* rơi về text */ }
  if (!entries) {
    let out;
    try { out = runClaudeCli(['plugin', 'list'], { tolerate: true, timeout: 15000 }); } catch { return { available: false, stale: [] }; }
    if (!out.ok) return { available: false, stale: [] };
    entries = parseClaudePluginList(out.out, mkt);
  }
  const wf = loadWorkflows();
  const source = new Map([loadCore(), ...loadPlugins(), ...(wf ? [wf] : [])].map((u) => [u.id, u.version]));
  const stale = entries
    .filter((e) => e.version && source.has(e.id) && e.version !== source.get(e.id))
    .map((e) => ({ id: e.id, installed: e.version, source: source.get(e.id) }));
  return { available: true, stale };
}

/** Cài claude dạng plugin: đăng ký marketplace (idempotent) rồi install từng plugin đã chọn. */
function installClaudePlugin({ pluginIds, scope }) {
  const { dir } = refreshClaudeSnapshot();
  const marketplaceName = loadMarketplace().name;
  const cmd = claudePluginCommands({ pluginIds, scope, marketplaceName, marketplaceDir: dir });
  registerClaudeMarketplace(cmd);
  // FORCE core tươi trước khi cài domain (xem chú thích claudePluginCommands): làm mới snapshot rồi gỡ
  // core cũ để domain plugin kéo LẠI core tươi qua dependency — bust cache key-theo-version. Cả hai
  // tolerate: marketplace chưa từng update / core chưa cài đều không sao.
  runClaudeCli(cmd.marketplaceUpdate, { tolerate: true });
  runClaudeCli(cmd.coreUninstall, { tolerate: true });
  for (const argv of cmd.installs) runClaudeCli(argv); // domain plugins → kéo core tươi; ném nếu lỗi thật
  return { marketplace: marketplaceName, cliScope: cmd.cliScope, dir };
}

/**
 * PURE: cho danh sách entry SẼ GỠ + entry GIỮ LẠI, trả Set marketplace an toàn để gỡ — tức
 * marketplace của entry plugin-mode bị gỡ mà KHÔNG còn entry giữ lại nào (cùng marketplace) dùng.
 * Tránh yank marketplace khi vẫn còn plugin khác của nó. Export để test. (cùng scope trong 1 manifest)
 */
export function marketplacesToRemove(removeEntries, keepEntries) {
  const kept = new Set(keepEntries.filter((e) => e.mode === 'plugin').map((e) => e.marketplace));
  const out = new Set();
  for (const e of removeEntries) {
    if (e.mode === 'plugin' && !kept.has(e.marketplace)) out.add(e.marketplace);
  }
  return out;
}

/** Gỡ một manifest entry kiểu plugin: uninstall từng plugin + (tuỳ chọn) gỡ marketplace. Tolerant. */
function uninstallClaudePlugin(entry, { removeMarketplace = true } = {}) {
  const cliScope = entry.cliScope || claudeCliScope(entry.scope);
  for (const id of entry.plugins) {
    runClaudeCli(['plugin', 'uninstall', `${id}@${entry.marketplace}`, '--scope', cliScope, '-y'], { tolerate: true });
  }
  if (removeMarketplace) {
    runClaudeCli(['plugin', 'marketplace', 'remove', entry.marketplace, '--scope', cliScope], { tolerate: true });
  }
}

// ── plugin resolution ────────────────────────────────────────────────────────
export function knownPluginIds() { return loadPlugins().map((p) => p.id); }

function workflowsModel() {
  const wf = loadWorkflows();
  return { workflows: wf ? wf.stages : [], agents: loadPlugins().flatMap((p) => p.agents) };
}
function catalogIds() { return new Set(skillCatalog().plugins.flatMap((p) => p.skillIds)); }

/** Manifest có thể còn ghi skill mà nguồn đã gỡ (vd workflow bị bỏ); cài lại với ID đó sẽ ném lỗi nên bỏ qua kèm cảnh báo. */
function dropRetiredSkills(skills, { warn = true } = {}) {
  const ids = catalogIds();
  const gone = skills.filter((s) => !ids.has(s));
  if (gone.length && warn) console.warn(`[aip] Bỏ skill không còn trong nguồn: ${gone.join(', ')}`);
  return skills.filter((s) => ids.has(s));
}

/** Provider chưa có đích cho workflow: bỏ workflow khỏi lựa chọn để không kéo closure vô ích. */
export function stripUnsupportedWorkflows(provider, entry) {
  if (WORKFLOW_PROVIDERS.includes(provider)) return entry;
  const plugins = (entry.plugins || []).filter((p) => p !== 'workflows');
  const skills = (entry.skills || []).filter((s) => !s.startsWith('workflows/'));
  if (plugins.length !== (entry.plugins || []).length || skills.length !== (entry.skills || []).length) {
    console.warn(`[aip] ${provider} chưa hỗ trợ workflow — bỏ qua phần workflows.`);
  }
  return { ...entry, plugins, skills };
}

/** Danh mục skill NGUỒN theo plugin (core đầu tiên, workflows ngay sau nếu có stage). KHÔNG gồm
 *  generated <id>-principles. core mang thêm baseline `core/principles` (adapter sinh từ core.principles,
 *  không có trong loadSkills). */
export function skillCatalog() {
  const core = loadCore();
  const wf = loadWorkflows();
  const groups = [core, ...(wf && wf.stages.length ? [wf] : []), ...loadPlugins()];
  const plugins = groups.map((p) => ({
    id: p.id,
    skillIds: [
      ...(p.id === 'core' ? ['core/principles'] : []),
      ...p.stages.map((s) => `${p.id}/${s.id}`),
    ],
  }));
  return { plugins };
}
/** Plugin id ĐÃ published (có ≥1 skill) CÓ trên đĩa. `_published.json` vắng → mọi plugin. */
export function publishedPluginIds(published = loadPublished()) {
  const ids = loadPlugins().map((p) => p.id);
  if (!published) return ids;
  return ids.filter((id) => published[id]);
}

/**
 * Catalog wizard được phép OFFER: core + skill đã published. Mỗi plugin published theo '*' (mọi skill)
 * hoặc mảng skill lẻ (chỉ những `plugin/skill` đó). KHÁC skillCatalog (đầy đủ, gate flag/dev).
 * published vắng (null) → offer tất cả. Nhận map để test.
 */
export function offeredCatalog(published = loadPublished()) {
  const cat = skillCatalog();
  if (!published) return cat;
  const plugins = [];
  let wfGroup = null;
  for (const p of cat.plugins) {
    if (p.id === 'core') { plugins.push(p); continue; }
    if (p.id === 'workflows') { wfGroup = p; continue; }
    const sel = published[p.id];
    if (!sel) continue;
    if (sel === '*') { plugins.push(p); continue; }
    const allow = new Set(sel);
    const skillIds = p.skillIds.filter((s) => allow.has(s));
    if (skillIds.length) plugins.push({ ...p, skillIds });
  }
  // workflows chưa có trong _published.json (giai đoạn này) — offer từng workflow riêng khi closure
  // (requires + skill của agent) nằm gọn trong tập skill ĐÃ ĐƯỢC OFFER, tránh mời workflow trỏ tới
  // skill người dùng không thấy trong wizard.
  if (wfGroup) {
    const offered = new Set(plugins.flatMap((x) => x.skillIds));
    const model = workflowsModel();
    const skillIds = wfGroup.skillIds.filter((sid) =>
      [...expandWorkflowDeps(new Set([sid]), model).required].every((s) => offered.has(s)));
    if (skillIds.length) plugins.splice(1, 0, { ...wfGroup, skillIds });
  }
  return { plugins };
}

/** Các `plugin/skill` NGUỒN của một plugin (rỗng nếu plugin không tồn tại). */
export function allSkillsOf(pluginId) {
  const p = skillCatalog().plugins.find((x) => x.id === pluginId);
  return p ? [...p.skillIds] : [];
}

/** Chuẩn hoá lựa chọn → {plugins, skills}. plugins=khối; skills=lẻ (plugin/skill). Ném nếu id lạ. */
export function resolveSelection({ plugins = [], skills = [] } = {}) {
  const cat = skillCatalog();
  const validPlugins = new Set(cat.plugins.map((p) => p.id));
  const bySkill = new Map();          // 'plugin/skill' -> true
  const byBare = new Map();           // 'skill' -> ['plugin/skill', ...]
  for (const p of cat.plugins) for (const sid of p.skillIds) {
    bySkill.set(sid, true);
    const bare = sid.split('/')[1];
    byBare.set(bare, [...(byBare.get(bare) || []), sid]);
  }
  const pluginSel = (plugins === 'all')
    ? cat.plugins.map((p) => p.id)
    : (Array.isArray(plugins) ? plugins : (plugins ? [plugins] : []));
  const badP = pluginSel.filter((id) => !validPlugins.has(id));
  if (badP.length) throw new Error(`Plugin không tồn tại: ${badP.join(', ')} (có: ${[...validPlugins].join(', ')})`);

  const skillSel = new Set();
  const rawSkills = Array.isArray(skills) ? skills : (skills ? [skills] : []);
  for (const raw of rawSkills) {
    if (raw.includes('/')) {
      if (!bySkill.has(raw)) throw new Error(`Skill không tồn tại: ${raw}`);
      skillSel.add(raw);
    } else {
      const cands = byBare.get(raw);
      if (!cands) throw new Error(`Skill không tồn tại: ${raw} (có: ${[...bySkill.keys()].join(', ')})`);
      if (cands.length > 1) throw new Error(`Skill "${raw}" mơ hồ, ghi rõ plugin/skill: ${cands.join(', ')}`);
      skillSel.add(cands[0]);
    }
  }
  // quy về khối: plugin có mọi con đã chọn (qua --plugin HOẶC đủ skill lẻ) → plugins
  const wholeSet = new Set(pluginSel);
  for (const p of cat.plugins) {
    if (wholeSet.has(p.id)) continue;
    if (p.skillIds.length && p.skillIds.every((sid) => skillSel.has(sid))) wholeSet.add(p.id);
  }
  // Mặc định: nếu người dùng KHÔNG nói gì về core → nhận whole core baseline (principles + git-workflow).
  // Wizard luôn phát core/principles (locked) → hasExplicitCore=true → narrow được bằng bỏ tick git-workflow.
  const hasExplicitCore = wholeSet.has('core') || [...skillSel].some((s) => s.startsWith('core/'));
  if (!hasExplicitCore) wholeSet.add('core');
  // dedup: bỏ skill đã nằm trong khối
  const coveredByWhole = new Set();
  for (const id of wholeSet) for (const sid of allSkillsOf(id)) coveredByWhole.add(sid);
  const outSkills = [...skillSel].filter((s) => !coveredByWhole.has(s)).sort();
  return { plugins: [...wholeSet].sort(), skills: outSkills };
}

/** PURE: tập plugin (dedup) suy từ lựa chọn — dùng cho claude plugin-mode (whole-plugin only). */
export function pluginsFromSelection({ plugins = [], skills = [] } = {}) {
  const out = new Set(plugins);
  for (const s of skills) out.add(s.split('/')[0]);
  return [...out];
}

/**
 * PURE: skill nguồn chưa published (draft) trong danh sách `plugin/skill`. core/workflows không bao giờ
 * draft; published=null → không giới hạn. Plugin-mode chỉ cài bản marketplace nên các skill này bị rơi.
 */
export function draftSkillsIn(skillIds, published) {
  if (!published) return [];
  return skillIds.filter((sid) => {
    const plug = sid.split('/')[0];
    if (plug === 'core' || plug === 'workflows') return false;
    const sel = published[plug];
    return sel !== '*' && !(Array.isArray(sel) && sel.includes(sid));
  });
}

/** Cảnh báo skill draft bị rơi khi cài/làm mới plugin-mode (marketplace chỉ chứa skill published). */
function warnDraftSkillsDropped({ plugins = [], skills = [] }) {
  const ids = [...new Set([...plugins.flatMap(allSkillsOf), ...skills])];
  const drafts = draftSkillsIn(ids, loadPublished());
  if (!drafts.length) return;
  console.warn(`[aip] claude plugin-mode KHÔNG chứa skill draft: ${drafts.join(', ')}. ` +
    'Các skill này chỉ có ở chế độ skills: aip install --provider claude --skill <plugin/skill> (không dùng --as-plugin).');
}

/** Tập `plugin/skill` để LỌC đặt file: core/principles ép bật; khối mở rộng theo kit HIỆN TẠI;
 *  skill lẻ cố định; MỌI plugin active kèm generated `<id>-principles` (baseline, không có trong loadSkills). */
export function effectiveSkills(entry, { withDeps = true } = {}) {
  let out = new Set(['core/principles']);
  const plugins = entry.plugins || [];
  const skills = entry.skills || [];
  for (const p of plugins) for (const sid of allSkillsOf(p)) out.add(sid);
  for (const sid of skills) out.add(sid);
  // workflow đã chọn kéo theo closure (requires + skill của agent) — tắt khi chỉ cần tính
  // "phần giữ lại" (vd uninstall), tránh coi skill kéo theo là lựa chọn tường minh.
  if (withDeps) out = expandWorkflowDeps(out, workflowsModel()).skills;
  // plugin active (có ≥1 skill hiệu lực HOẶC là khối) → kèm generated <id>-principles
  const activePlugins = new Set(plugins);
  for (const sid of out) activePlugins.add(sid.split('/')[0]);
  for (const pid of activePlugins) {
    // workflows không có principles riêng (adapter không sinh `workflows-principles`).
    if (pid === 'core' || pid === 'workflows') continue;
    out.add(`${pid}/${pid}-principles`);
  }
  return out;
}

// ── copy theo layout từng provider ──────────────────────────────────────────

/**
 * Đặt `src` vào `dest`. Ưu tiên symlink (ctx.useLink); merge an toàn để KHÔNG đè thư mục
 * sẵn có của project; lỗi/không hỗ trợ → copy + cảnh báo MỘT lần. Ghi đường dẫn đã tạo vào
 * ctx.links (link) hoặc ctx.files (copy).
 */
function placeEntry(src, dest, ctx) {
  const isDir = fs.statSync(src).isDirectory();

  if (!ctx.useLink) { // môi trường npm (node_modules) → copy thuần
    if (isDir) copyDirRec(src, dest, ctx.files, ctx.skipped); else copyFileRec(src, dest, ctx.files, ctx.skipped);
    return;
  }

  // dest là THƯ MỤC THẬT (không phải link) + src là thư mục → merge từng child (tránh đè dir project)
  if (isDir && fs.existsSync(dest) && !isLinkPath(dest) && fs.statSync(dest).isDirectory()) {
    for (const e of fs.readdirSync(src, { withFileTypes: true })) {
      placeEntry(path.join(src, e.name), path.join(dest, e.name), ctx);
    }
    return;
  }

  // Bản cài trước của ta đã được gỡ từ manifest trước khi cài lại, nên thứ còn đó (file/thư mục thật, hoặc link
  // không trỏ về src này và không do lần cài này đặt) là của người dùng/công cụ khác (vd .agents/skills dùng chung) → bỏ qua.
  if (isLinkPath(dest) ? !ctx.links.includes(dest) && !linksTo(dest, src) : fs.existsSync(dest) && !ctx.files.includes(dest)) {
    ctx.skipped.push(dest);
    return;
  }

  try {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (fs.existsSync(dest) || isLinkPath(dest)) removeLinkAndPruneEmpty(dest, ctx.root); // dọn dest cũ
    fs.symlinkSync(path.resolve(src), dest, symlinkType(isDir)); // junction cần target tuyệt đối
    ctx.links.push(dest);
  } catch (err) {
    if (!ctx.warned) {
      ctx.warned = true;
      console.warn(`[aip] Không tạo được symlink (${err.code || err.message}); chuyển sang copy. ` +
        `Bản cài sẽ KHÔNG tự cập nhật khi rebuild.`);
    }
    if (isDir) copyDirRec(src, dest, ctx.files, ctx.skipped); else copyFileRec(src, dest, ctx.files, ctx.skipped);
  }
}

/**
 * Đặt file từ BUILD OUTPUT vào scope root, LỌC thuần theo tập skill hiệu lực `effSetArg`
 * (`Set<'plugin/skill'>` từ effectiveSkills). Chỉ skill-dir có id trong tập mới được đặt — KHÔNG
 * tự ép core: chính sách "mặc định nhận whole core / narrow được bằng chọn lẻ" nằm ở resolveSelection.
 */
function installOne(provider, effSetArg, scope) {
  const layout = PROVIDER_LAYOUT[provider];
  if (!layout) throw new Error(`Provider không hỗ trợ: ${provider}`);
  const root = scopeRoot(scope);
  const pbuild = path.join(BUILD_DIR, provider);
  if (!fs.existsSync(pbuild)) throw new Error(`Chưa build ${provider} (build/${provider} không có).`);
  const ctx = { files: [], links: [], skipped: [], useLink: USE_LINK, warned: false, root };
  const effSet = new Set(effSetArg); // LỌC thuần: chỉ đặt skill-dir có id trong tập (không tự ép core)
  const pluginActive = (id) => { for (const s of effSet) if (s.startsWith(`${id}/`)) return true; return false; };
  // Cursor, Antigravity: rule/AGENTS.md của plugin đã inline principles core nên bản core riêng chỉ đặt khi đứng một mình.
  const otherBundle = [...effSet].some((s) => { const id = s.split('/')[0]; return id !== 'core' && fs.existsSync(path.join(pbuild, id)); });
  const bundleActive = (id) => pluginActive(id) && !(id === 'core' && otherBundle);
  const agentSkills = new Map(loadPlugins().flatMap((p) => p.agents).map((a) => [a.id, a.skills]));
  // Agent chỉ hữu ích khi mọi skill nó gói đã có mặt, tránh agent trỏ tới skill chưa cài.
  const agentActive = (id) => { const s = agentSkills.get(id); return !!s && s.every((x) => effSet.has(x)); };

  if (layout.kind === 'claude') {
    const claudeRoot = path.join(root, '.claude');
    // drafts/ giữ skill chưa published (không vào marketplace) nhưng skills-mode vẫn cài được.
    for (const rootName of ['plugins', 'drafts']) {
      const pluginsDir = path.join(pbuild, rootName);
      if (!fs.existsSync(pluginsDir)) continue;
      for (const id of fs.readdirSync(pluginsDir)) {
        const pdir = path.join(pluginsDir, id);
        if (!fs.statSync(pdir).isDirectory()) continue;
        for (const comp of fs.readdirSync(pdir, { withFileTypes: true })) {
          // Hook cần ${CLAUDE_PLUGIN_ROOT} nên chỉ chạy ở plugin-mode; skills-mode không cài.
          if (!comp.isDirectory() || comp.name === '.claude-plugin' || comp.name === 'hooks') continue;
          const srcComp = path.join(pdir, comp.name);
          const destComp = path.join(claudeRoot, comp.name);
          if (comp.name === 'agents') {
            for (const f of fs.readdirSync(srcComp)) {
              if (!f.endsWith('.md') || !agentActive(path.basename(f, '.md'))) continue;
              fs.mkdirSync(destComp, { recursive: true });
              placeEntry(path.join(srcComp, f), path.join(destComp, f), ctx);
            }
            continue;
          }
          for (const skill of fs.readdirSync(srcComp, { withFileTypes: true })) { // comp='skills' → từng skill-dir
            if (!skill.isDirectory()) continue;
            if (!effSet.has(`${id}/${skill.name}`)) continue;
            fs.mkdirSync(destComp, { recursive: true });         // dir TỔNG HỢP là thật (gộp nhiều plugin)
            placeEntry(path.join(srcComp, skill.name), path.join(destComp, skill.name), ctx);
          }
        }
      }
    }
  } else if (layout.kind === 'codex') {
    // Docs Codex hiện hành chỉ còn `.agents/skills` (repo) và `~/.agents/skills` (user); `.codex/skills`
    // vẫn được nạp ở Codex 0.147 nhưng không còn trong docs. Agent TOML giữ `.codex/agents`.
    const skillsRoot = path.join(root, '.agents', 'skills');
    for (const id of fs.readdirSync(pbuild)) {
      const adir = path.join(pbuild, id, 'agents');
      if (fs.existsSync(adir)) {
        for (const f of fs.readdirSync(adir)) {
          if (!f.endsWith('.toml') || !agentActive(path.basename(f, '.toml'))) continue;
          placeEntry(path.join(adir, f), path.join(root, '.codex', 'agents', f), ctx);
        }
      }
      const sdir = path.join(pbuild, id, 'skills');
      if (!fs.existsSync(sdir) || !fs.statSync(sdir).isDirectory()) continue;
      for (const skill of fs.readdirSync(sdir, { withFileTypes: true })) {
        if (!skill.isDirectory()) continue; // mỗi skill = 1 thư mục (SKILL.md + assets)
        if (!effSet.has(`${id}/${skill.name}`)) continue;
        placeEntry(path.join(sdir, skill.name), path.join(skillsRoot, skill.name), ctx);
      }
    }
  } else if (layout.kind === 'cursor') {
    // Cursor: rules (<id>-00-principles always-on) + Agent Skills (gọi bằng /skill-id).
    const rulesDir = path.join(root, '.cursor', 'rules');
    const skillsRoot = path.join(root, '.cursor', 'skills');
    for (const id of fs.readdirSync(pbuild)) {
      const base = path.join(pbuild, id);
      if (!fs.existsSync(base) || !fs.statSync(base).isDirectory()) continue;
      const rulesSrc = path.join(base, '.cursor', 'rules');
      if (bundleActive(id) && fs.existsSync(rulesSrc)) {
        for (const e of fs.readdirSync(rulesSrc, { withFileTypes: true })) {
          placeEntry(path.join(rulesSrc, e.name), path.join(rulesDir, e.name), ctx);
        }
      }
      const skillsSrc = path.join(base, '.cursor', 'skills');
      if (!fs.existsSync(skillsSrc)) continue;
      for (const skill of fs.readdirSync(skillsSrc, { withFileTypes: true })) {
        if (!skill.isDirectory()) continue;
        if (!effSet.has(`${id}/${skill.name}`)) continue;
        placeEntry(path.join(skillsSrc, skill.name), path.join(skillsRoot, skill.name), ctx);
      }
    }
  } else if (layout.kind === 'agents') {
    // Antigravity: 1 bundle/plugin (AGENTS.md + docs/workflow/<skill>[.md]). Skill dùng chung của core
    // được gộp vào docs/workflow của TỪNG plugin (giữ id gốc core/<skill>) → lọc theo cả hai tiền tố.
    const activeIds = [...new Set([...effSet].map((s) => s.split('/')[0]))]
      .filter((id) => bundleActive(id) && fs.existsSync(path.join(pbuild, id)));
    const single = activeIds.length === 1;
    const shipWorkflow = (id, name) => effSet.has(`${id}/${name}`) || effSet.has(`core/${name}`);
    for (const id of activeIds) {
      const src = path.join(pbuild, id);
      const dest = single ? root : path.join(root, `cowork-${provider}`, id);
      for (const top of fs.readdirSync(src, { withFileTypes: true })) {
        if (top.name === 'docs') {
          const wf = path.join(src, 'docs', 'workflow');
          if (!fs.existsSync(wf)) continue;
          // Skill có asset là thư mục `<id>/`, còn lại là file phẳng `<id>.md`.
          for (const skill of fs.readdirSync(wf, { withFileTypes: true })) {
            const skillId = skill.isDirectory() ? skill.name : skill.name.replace(/\.md$/, '');
            if (!shipWorkflow(id, skillId)) continue;
            placeEntry(path.join(wf, skill.name), path.join(dest, 'docs', 'workflow', skill.name), ctx);
          }
        } else {
          placeEntry(path.join(src, top.name), path.join(dest, top.name), ctx); // plugin-level (AGENTS.md…)
        }
      }
    }
  }
  if (ctx.skipped.length) {
    console.warn(`[aip] Bỏ qua ${ctx.skipped.length} đường dẫn đã tồn tại và không do aip cài (giữ nguyên, không đè):\n` +
      ctx.skipped.map((f) => `  - ${path.relative(root, f)}`).join('\n'));
  }
  return { files: ctx.files, links: ctx.links };
}

/**
 * Cài providers × plugins ở scope cho trước. Ghi manifest. Trả về tóm tắt.
 * @param {{providers:string[], plugins:string|string[], scope:'project'|'global',
 *          mode?:'skills'|'plugin'}} opts
 *   mode 'plugin' (mặc định 'skills') CHỈ áp dụng cho provider claude — cài qua `claude` CLI
 *   như plugin thật; provider khác luôn ở mode 'skills' (copy/symlink).
 */
export function install({ providers, plugins, skills, scope = 'project', mode = 'skills' }) {
  if (!USE_LINK) console.warn('[aip] Cài qua npm (node_modules) → dùng copy thay vì symlink (bản cài self-contained).');
  const provs = !providers || providers === 'all' ? PROVIDERS : (Array.isArray(providers) ? providers : [providers]);
  const root = scopeRoot(scope);
  const m = readManifest(scope);
  const results = [];
  for (const provider of provs) {
    if (provider === 'claude' && mode === 'plugin') {
      // plugin-mode CHỈ cài NGUYÊN plugin (claude CLI không tách skill). Suy tập plugin DOMAIN từ
      // lựa chọn (khối + plugin của skill lẻ); loại core — core tự kéo qua dependency, không cài tường minh.
      const sel = resolveSelection({ plugins, skills });
      const inferred = pluginsFromSelection(sel).filter((id) => id !== 'core');
      warnDraftSkillsDropped({ plugins: inferred, skills: sel.skills });
      if ((sel.skills || []).length) {
        console.warn('[aip] claude --as-plugin cài NGUYÊN plugin (không tách skill). ' +
          `Cài cả: ${inferred.join(', ')}. Dùng mode skills nếu muốn chọn lẻ.`);
      }
      // CỘNG DỒN: gộp với plugin đã cài cùng mode (install thêm, không thay thế); cùng plugin → refresh.
      const prev = m.installs.find((e) => e.provider === 'claude' && e.mode === 'plugin');
      const effPlugins = prev ? [...new Set([...(prev.plugins || []), ...inferred])] : inferred;
      uninstallEntries(m, root, scope, (e) => e.provider === 'claude'); // gỡ bản claude cũ (skills HOẶC plugin)
      const info = installClaudePlugin({ pluginIds: effPlugins, scope });
      m.installs.push({
        provider: 'claude', mode: 'plugin', plugins: effPlugins, scope,
        marketplace: info.marketplace, cliScope: info.cliScope,
        files: [], links: [], installedAt: new Date().toISOString(),
      });
      results.push({ provider: 'claude', plugins: effPlugins, mode: 'plugin', marketplace: info.marketplace });
      writeManifest(scope, m); // ghi sau từng provider: provider sau lỗi không được làm mất dấu provider đã xong
      continue;
    }
    ensureBuilt(provider); // plugin-mode dựng bản sao riêng, không đụng build/ của repo

    // CỘNG DỒN: union khối+lẻ với entry cùng provider (skills-mode) — install thêm, không thay thế.
    const sel = resolveSelection({ plugins, skills });
    const prev = m.installs.find((e) => e.provider === provider && e.mode !== 'plugin');
    const effPlugins = prev ? [...new Set([...(prev.plugins || []), ...sel.plugins])] : sel.plugins;
    const effSkills = prev ? [...new Set([...dropRetiredSkills(prev.skills || []), ...sel.skills])] : sel.skills;
    // chuẩn hoá dedup: skill lẻ đã nằm trong khối → bỏ khỏi skills (khối đã phủ)
    const covered = new Set();
    for (const id of effPlugins) for (const s of allSkillsOf(id)) covered.add(s);
    const skillsFinal = effSkills.filter((s) => !covered.has(s));
    const entry = stripUnsupportedWorkflows(provider, { provider, plugins: effPlugins, skills: skillsFinal, scope });
    const deps = expandWorkflowDeps(effectiveSkills(entry, { withDeps: false }), workflowsModel());
    const miss = missingDeps(deps.required, catalogIds());
    // Ném TRƯỚC khi gỡ bản cũ để lỗi không để lại bản cài dở.
    if (miss.length) throw new Error(`Workflow cần skill không có trong bản cài nguồn: ${miss.join(', ')}`);
    // Chỉ thay bản skills-mode: bản plugin-mode của claude do `claude` CLI quản lý, gỡ nó ở đây là gỡ cả plugin của máy.
    uninstallEntries(m, root, scope, (e) => e.provider === provider && e.mode !== 'plugin');
    const effSet = effectiveSkills(entry);
    if (provider === 'claude') warnClaudePluginDuplicates(effSet, root);
    const { files, links } = installOne(provider, effSet, scope);
    const rel = (arr) => arr.map((f) => path.relative(root, f).split(path.sep).join('/'));
    const relF = rel(files), relL = rel(links);
    m.installs.push({ ...entry, files: relF, links: relL, installedAt: new Date().toISOString() });
    results.push({ provider, plugins: entry.plugins, skills: entry.skills, linked: relL.length, copied: relF.length, count: relF.length + relL.length, pulled: deps.pulled });
    writeManifest(scope, m);
  }
  // Cài claude → đóng gói sẵn skill cho Cowork (Cowork không đọc kho plugin local; phải upload .zip).
  let coworkPack = null;
  if (provs.includes('claude')) {
    try { coworkPack = pack(); } catch (e) { console.warn('[aip] đóng gói Cowork lỗi:', e.message); }
  }
  return { root, scope, results, coworkPack };
}

/**
 * Đích tuyệt đối của một mục manifest, null khi không được dùng để xoá (manifest có thể đi kèm repo lạ).
 * Phải xoá đúng giá trị đã kiểm: join và resolve cho đích khác nhau với đường dẫn tuyệt đối.
 */
function pathInRoot(root, rel) {
  if (path.isAbsolute(rel)) return null;
  const abs = path.resolve(root, rel);
  const back = path.relative(root, abs);
  return !back || back === '..' || back.startsWith(`..${path.sep}`) || path.isAbsolute(back) ? null : abs;
}

/** AGENTS.md là file thường mang khối `aip init` là file người dùng đang dùng, không còn chỉ là bản cài. */
function holdsBaselineBlock(file) {
  if (path.basename(file) !== 'AGENTS.md' || !fs.existsSync(file) || !fs.statSync(file).isFile()) return false;
  const text = fs.readFileSync(file, 'utf8');
  return text.includes(MB_BEGIN) || text.includes(MB_END);
}

/** Gỡ file và link của một entry; trả số mục đã gỡ. */
function removeEntryPaths(root, entry) {
  let removed = 0;
  const drop = (rel, remove, isLinkEntry) => {
    const abs = pathInRoot(root, rel);
    if (!abs) {
      console.warn(`[aip] Bỏ qua đường dẫn ngoài ${root} trong manifest: ${JSON.stringify(rel)}`);
      return;
    }
    // Link còn nguyên trỏ vào bản build: đọc xuyên qua nó sẽ giữ nhầm bản cài.
    const intactLink = isLinkEntry && fs.lstatSync(abs, { throwIfNoEntry: false })?.isSymbolicLink();
    if (!intactLink && holdsBaselineBlock(abs)) {
      console.warn(`[aip] Giữ ${rel}: có khối baseline của aip init. Xoá tay nếu không cần.`);
      return;
    }
    remove(abs, root);
    removed++;
  };
  for (const rel of entry.files) drop(rel, removeFileAndPruneEmpty, false);
  for (const rel of (entry.links || [])) drop(rel, removeLinkAndPruneEmpty, true);
  return removed;
}

function uninstallEntries(m, root, scope, predicate) {
  const keep = [], remove = [];
  for (const e of m.installs) (predicate(e) ? remove : keep).push(e);
  const dropMkts = marketplacesToRemove(remove, keep); // marketplace không còn ai giữ lại dùng
  const done = new Set();                              // gỡ mỗi marketplace tối đa 1 lần
  let removed = 0;
  for (const e of remove) {
    if (e.mode === 'plugin') {
      const drop = dropMkts.has(e.marketplace) && !done.has(e.marketplace);
      uninstallClaudePlugin(e, { removeMarketplace: drop }); // uỷ cho `claude` CLI gỡ plugin (+marketplace nếu drop)
      if (drop) done.add(e.marketplace);
      removed += (e.plugins || []).length;
    } else {
      removed += removeEntryPaths(root, e);
    }
  }
  cleanLegacyManaged(root, scope, remove);
  m.installs = keep;
  return removed;
}

/** Chuẩn hoá một trục lọc. undefined, 'all' (khi all=true) và mảng RỖNG đều là null = "không lọc
 *  theo trục này". Không quy [] về null thì mệnh đề (!sel || …some(sel.includes)) thành
 *  (false || false) → không entry nào khớp (vd args.skill mặc định []). Export để test. */
export function normFilter(v, all = false) {
  return !v || (all && v === 'all') || (Array.isArray(v) && !v.length) ? null : (Array.isArray(v) ? v : [v]);
}
/** PURE: entry có khớp bộ lọc (đã normFilter) không. Trục null = bỏ qua. plugin khớp theo khối
 *  HOẶC theo prefix của skill lẻ; skill khớp theo tập hiệu lực (gồm generated <plugin>-principles). */
export function entryMatches(e, provs, plugSel, skillSel) {
  return (!provs || provs.includes(e.provider)) &&
    (!plugSel || (e.plugins || []).some((p) => plugSel.includes(p))
      || (e.skills || []).some((s) => plugSel.includes(s.split('/')[0]))) &&
    (!skillSel || [...effectiveSkills(e)].some((s) => skillSel.includes(s)));
}

/** Gỡ cài đặt theo filter provider/plugin/skill/scope. Gỡ LẺ (plugin hoặc skill): khi entry còn
 *  phần khác, gỡ nguyên entry rồi cài lại phần GIỮ (tận dụng install cộng dồn) — vì manifest không
 *  tách file theo skill. Phần GIỮ dựng từ SELECTION NGUỒN của entry (plugins→allSkillsOf + skills lẻ),
 *  KHÔNG dùng effectiveSkills: tập hiệu lực chứa generated `<plugin>-principles` không hợp lệ với
 *  resolveSelection nên sẽ ném khi cài lại. core/principles giữ nguyên trong remaining khi core còn —
 *  resolveSelection tự quy về whole-core, install lại tự ép core/principles. */
export function uninstall({ providers, plugins, skills, scope = 'project' }) {
  const provs = normFilter(providers, true);
  const plugSel = normFilter(plugins, true);
  const skillSel = normFilter(skills);
  const root = scopeRoot(scope);
  const m = readManifest(scope);
  const matched = (e) => entryMatches(e, provs, plugSel, skillSel);

  // Gỡ LẺ (plugin/skill): tính phần GIỮ LẠI của mỗi entry khớp → cài lại sau khi gỡ nguyên entry.
  const reinstall = [];
  if (plugSel || skillSel) {
    const removeSkills = new Set(skillSel || []);
    const removePlugins = new Set(plugSel || []);
    for (const e of m.installs.filter(matched)) {
      if (e.mode === 'plugin') { // plugin-mode chỉ gỡ theo plugin (uỷ `claude` CLI); giữ ngữ nghĩa cũ
        const remaining = (e.plugins || []).filter((p) => !removePlugins.has(p));
        if (remaining.length) reinstall.push({ providers: [e.provider], plugins: remaining, scope, mode: 'plugin' });
        continue;
      }
      const srcSel = new Set(dropRetiredSkills(e.skills || []));     // selection nguồn hợp lệ của entry
      for (const p of (e.plugins || [])) for (const s of allSkillsOf(p)) srcSel.add(s);
      const remaining = [...srcSel].filter((s) =>
        !removeSkills.has(s) && !removePlugins.has(s.split('/')[0]));
      if (remaining.length) reinstall.push({ providers: [e.provider], skills: remaining, scope, mode: 'skills' });
    }
  }

  const removed = uninstallEntries(m, root, scope, matched);
  writeManifest(scope, m);
  for (const r of reinstall) install(r); // cài lại phần GIỮ (install tự ghi manifest)
  return { root, scope, removed };
}

/** Chỉ đọc. File global còn khối thì nạp trùng với AGENTS.md của project; project lệch template thì gợi ý chạy lại `aip init`. */
function baselineWarnings(scope) {
  const read = (abs) => { try { return fs.readFileSync(abs, 'utf8'); } catch { return null; } };
  const tplBlock = extractBaselineBlock(read(path.join(REPO_ROOT, 'core', 'agents', 'AGENTS.template.md')));
  const statusOf = (text) => (text == null ? 'none' : baselineStatus(text, tplBlock));
  const warnings = [];
  for (const rel of ['.claude/CLAUDE.md', '.codex/AGENTS.md']) {
    const r = statusOf(read(path.join(scopeRoot('global'), rel)));
    if (r === 'broken') warnings.push(`${rel} (global) có marker khối baseline hỏng — sửa tay.`);
    else if (r !== 'none') warnings.push(`${rel} (global) còn khối baseline, nạp vào mọi project và trùng với AGENTS.md do aip init ghi — chạy "aip update -g" để gỡ (manifest global không còn ghi file này thì xoá tay vùng giữa marker AI-ENGINEERING).`);
  }
  if (scope !== 'project') return warnings;
  const root = scopeRoot('project');
  // init bỏ qua file là symlink/junction (và bỏ qua CLAUDE.md khi AGENTS.md là link), nên check không gợi ý init cho chúng.
  const agentsLink = isLinkPath(path.join(root, 'AGENTS.md'));
  const agents = agentsLink ? null : read(path.join(root, 'AGENTS.md'));
  const ra = statusOf(agents);
  if (ra === 'broken') warnings.push('AGENTS.md có marker khối baseline hỏng — sửa tay rồi chạy "aip init".');
  else if (ra === 'stale') warnings.push('AGENTS.md có khối baseline cũ — chạy "aip init" để làm mới.');
  const claude = isLinkPath(path.join(root, 'CLAUDE.md')) ? null : read(path.join(root, 'CLAUDE.md'));
  const rc = statusOf(claude);
  // Khối còn trong CLAUDE.md luôn báo (init gỡ được khi cả hai file không là link); "thiếu import" chỉ khi AGENTS.md đã có khối hợp lệ = project đã init.
  if (rc === 'broken') warnings.push('CLAUDE.md có marker khối baseline hỏng — sửa tay rồi chạy "aip init".');
  else if (rc !== 'none' && !agentsLink) warnings.push('CLAUDE.md còn khối baseline — chạy "aip init" để gỡ.');
  else if ((ra === 'current' || ra === 'stale') && claude != null && !importsAgentsMd(claude)) warnings.push('CLAUDE.md thiếu dòng @AGENTS.md — chạy "aip init" để thêm.');
  return warnings;
}

/** Liệt kê đã cài gì ở scope (đọc manifest) + tồn tại file thực tế. */
export function check({ scope = 'project', doctor = false } = {}) {
  const root = scopeRoot(scope);
  const m = readManifest(scope);
  return {
    root,
    scope,
    manifest: manifestPath(scope),
    claude: doctor ? claudeDoctor(root) : null,
    baseline: doctor ? { warnings: baselineWarnings(scope) } : null,
    installs: m.installs.map((e) => {
      if (e.mode === 'plugin') {
        // do `claude` CLI quản lý (cache + settings.json) → không soi file ở scope root.
        const n = (e.plugins || []).length;
        return { provider: e.provider, plugins: e.plugins, mode: 'plugin',
          marketplace: e.marketplace, files: n, present: n, installedAt: e.installedAt };
      }
      const all = [...e.files, ...(e.links || [])];
      // skills = tập hiệu lực (gồm generated <plugin>-principles) — chỉ để hiển thị/preselect wizard;
      // cây wizard bỏ qua id generated không có trong catalog.
      return {
        provider: e.provider,
        plugins: e.plugins,
        skills: [...effectiveSkills(e, { withDeps: false })],
        files: all.length,
        present: all.filter((rel) => fs.existsSync(path.join(root, rel))).length,
        installedAt: e.installedAt,
      };
    }),
  };
}

// ── update: cập nhật plugin ĐÃ CÀI (pull → build → cài lại nếu là copy) ─────────
/** Chỉ git pull khi nguồn là git checkout; bản cài từ npm (node_modules hoặc không có .git) do
 *  `npm update -g` cập nhật, pull ở đó sẽ lỗi hoặc đụng nhầm repo cha. */
export function shouldGitPull(root, exists = fs.existsSync) {
  return !linkDisabledForRoot(root) && exists(path.join(root, '.git'));
}

/** git pull nguồn kit (best-effort, --ff-only). Trả {ok, out} hoặc {ok:false, reason}. */
function gitPull() {
  try {
    const out = execFileSync('git', ['pull', '--ff-only'], { cwd: REPO_ROOT, encoding: 'utf8', stdio: 'pipe' });
    return { ok: true, out: String(out || '').trim() };
  } catch (err) {
    const detail = (err.stderr || err.stdout || err.message || '').toString().trim().split('\n').filter(Boolean).slice(-1)[0];
    return { ok: false, reason: detail || 'git pull lỗi' };
  }
}

/**
 * aip update — cập nhật các plugin ĐÃ CÀI ở scope, theo trình tự:
 *   1) git pull nguồn kit (best-effort; lỗi thì cảnh báo và vẫn tiếp tục với nguồn hiện tại)
 *   2) build lại các provider (đã lọc) có entry khớp
 *   3) mỗi entry: skills-mode → CÀI LẠI (tái quét build, nhận cả skill mới); plugin → refresh qua `claude` CLI
 * Filter provider/plugin/skill (giống uninstall) chọn ĐÚNG entry cần refresh; bỏ trống = mọi entry.
 * Granularity ở mức ENTRY: một skill/plugin khớp làm tươi CẢ entry chứa nó (entry được reinstall
 * nguyên khối từ build) — trục lọc quyết định entry NÀO được đụng, không tách file trong entry.
 * @param {{scope?:'project'|'global', pull?:boolean, providers?, plugins?, skills?}} opts
 *   pull=false để bỏ qua git (dùng cho test).
 */
export function update({ scope = 'project', pull = true, providers, plugins, skills } = {}) {
  const pulled = !pull ? { ok: true, skipped: true }
    : shouldGitPull(REPO_ROOT) ? gitPull()
    : { ok: true, skipped: true, npm: true };
  const root = scopeRoot(scope);
  const m = readManifest(scope);
  if (!m.installs.length) return { scope, root, pulled, built: [], entries: [], empty: true };

  const provs = normFilter(providers, true);
  const plugSel = normFilter(plugins, true);
  const skillSel = normFilter(skills);
  const targets = m.installs.filter((e) => entryMatches(e, provs, plugSel, skillSel));
  if (!targets.length) return { scope, root, pulled, built: [], entries: [], empty: false, noMatch: true };

  // Nhánh plugin-refresh giữ nguyên entry (không qua uninstallEntries) nên dọn `managed[]` legacy ở đây;
  // ghi manifest trước vòng lặp vì nhánh reinstall bên dưới tự đọc/ghi lại manifest.
  const legacy = targets.filter((e) => e.mode === 'plugin' && 'managed' in e);
  if (legacy.length) {
    cleanLegacyManaged(root, scope, legacy);
    for (const e of legacy) delete e.managed;
    writeManifest(scope, m);
  }
  // plugin-mode dựng bản sao riêng từ master: không build build/ của repo cho nó.
  const providersToBuild = [...new Set(targets.filter((e) => e.mode !== 'plugin').map((e) => e.provider))];
  for (const p of providersToBuild) ensureBuilt(p);

  let snapshot = null;
  const entries = [];
  for (const e of targets) { // snapshot: install() bên dưới ghi lại manifest
    if (e.mode === 'plugin') {
      try {
        // KHÔNG dùng install-semantics (marketplace add + plugin install đều no-op khi đã cài cùng
        // version → cache giữ bản cũ). Phải FORCE: marketplace update + uninstall/install từng plugin.
        warnDraftSkillsDropped({ plugins: e.plugins });
        snapshot = snapshot || refreshClaudeSnapshot();
        const marketplaceName = e.marketplace || loadMarketplace().name;
        registerClaudeMarketplace(claudePluginCommands({ pluginIds: e.plugins, scope, marketplaceName, marketplaceDir: snapshot.dir }));
        const cmd = claudePluginRefreshCommands({ pluginIds: e.plugins, scope, marketplaceName });
        runClaudeCli(cmd.marketplaceUpdate, { tolerate: true });
        for (const p of cmd.pairs) {
          runClaudeCli(p.uninstall, { tolerate: true }); // chưa cài/lỗi lặt vặt → vẫn install tiếp
          runClaudeCli(p.install);                        // ném nếu install thật sự lỗi
        }
        entries.push({ provider: e.provider, plugins: e.plugins, action: 'plugin-refresh', reload: true });
      } catch (err) {
        entries.push({ provider: e.provider, plugins: e.plugins, action: 'plugin-error', reason: err.message });
      }
    } else {
      // Luôn CÀI LẠI (install tái quét thư mục build) — KHÔNG tin vào tập link/file đã ghi lúc cài.
      // Trước đây symlink-install đi nhánh "pass" (chỉ rebuild build/, link cũ tự tươi) nên BỎ SÓT
      // SKILL MỚI thêm sau lần cài đầu (vd core/git-workflow): không có link nào cho skill mới. Re-install
      // gỡ link cũ rồi re-link TOÀN BỘ theo build (idempotent) + tạo link cho skill mới; entry copy re-copy.
      // Dùng SELECTION NGUỒN (plugins khối + skills lẻ) — hợp lệ với resolveSelection. Khối `e.plugins`
      // (kể cả core) mở rộng lại theo kit HIỆN TẠI → nhận skill mới; `e.skills` lẻ giữ cố định, KHÔNG
      // kéo skill anh em.
      // install() lọc lại chính entry này qua `prev` và cảnh báo ở đó; lọc im lặng ở đây để chỉ in một lần.
      install({ providers: [e.provider], plugins: e.plugins || [], skills: dropRetiredSkills(e.skills || [], { warn: false }), scope, mode: 'skills' });
      entries.push({ provider: e.provider, plugins: e.plugins, action: 'reinstall' });
    }
  }
  return { scope, root, pulled, built: providersToBuild, snapshot, entries, empty: false };
}
