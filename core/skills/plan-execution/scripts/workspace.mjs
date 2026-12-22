// Thư mục chạy của một plan: <gốc repo chính>/.aip/runs/<request>/<part>/ (ledger, brief, review package); không phải CLI, chỉ được import.
// Cách dùng: resolveWorkspace(<thư mục request | đường dẫn plan.md>, deps?) → { dir, root, request, part, plan, fallback }; tạo dir và <root>/.aip/.gitignore.
// Part có cột Repo khác `.` trong Bảng part thì gốc là repo của part, không phải repo đang đứng.
// Chỉ dùng built-in của Node để chạy được ở project đích mà không cài thêm gì.
import nodeFs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parsePartTable, partRepoDir, hardenGit } from '../../artifact-templates/scripts/check-request.mjs';

// Các script chạy trên workspace lấy hardenGit từ đây.
export { hardenGit };

// Nằm ở .aip/runs/<request>/ của repo chỉ chứa part, ghi gốc repo chứa design: aip status và hook evol-remind (bản chép tên ở đó) đọc.
export const DESIGN_POINTER = 'design-repo';
const PLAN_RE = /(?:^|\/)docs\/requests\/([^/]+)\/(?:plan\.md|parts\/(\d{2}-[a-z0-9][a-z0-9-]*)\/plan\.md)$/;
// Chỉ lỗi quyền/FS chỉ-đọc mới đáng lui về gốc worktree; ENOSPC, EIO... là lỗi môi trường thật nên phải lộ ra.
const FALLBACK_CODES = new Set(['EACCES', 'EPERM', 'EROFS']);

const defaultGit = (args, cwd) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', timeout: 3000, stdio: ['ignore', 'pipe', 'ignore'] }).trim();

// Git trên Windows có thể trả `E:\repo\.git`; chỉ đổi `\` khi là đường dẫn ổ đĩa để không phá tên thư mục POSIX chứa `\`.
const fwd = (p) => (/^[A-Za-z]:[\\/]/.test(p) ? p.replace(/\\/g, '/') : p);
// Ổ đĩa Windows không phân biệt hoa thường (`e:/repo` = `E:\repo`); đường dẫn POSIX thì có.
const key = (p) => { const n = fwd(p).replace(/\/+$/, ''); return /^[A-Za-z]:/.test(n) ? n.toLowerCase() : n; };

// Gốc repo chính (không phải gốc worktree): worktree con bị xoá cùng .aip/ của nó, còn trạng thái chạy phải sống qua việc dọn worktree.
function rootsAt(git, dir) {
  const common = fwd(git(['rev-parse', '--path-format=absolute', '--git-common-dir'], dir));
  const top = fwd(git(['rev-parse', '--show-toplevel'], dir));
  // Submodule: common-dir là <cha>/.git/modules/<tên>, dirname của nó nằm trong .git của repo cha; dùng gốc của chính submodule (cùng guard với route.mjs).
  return { main: path.basename(common) === '.git' ? path.dirname(common) : top, top };
}

// Không phải repo hoặc không có git: dùng cwd.
const hereRoots = (git, cwd) => { try { return rootsAt(git, cwd); } catch { return { main: cwd, top: cwd }; } };
// Gốc chứa ledger root của request; design.md ngoài repo git thì là thư mục chứa docs/, không phải thư mục request.
const designHome = (git, reqDir) => { try { return rootsAt(git, reqDir).main; } catch { return path.resolve(reqDir, '../../..'); } };

function locate(planArg, cwd, fs) {
  let abs = path.resolve(cwd, planArg);
  let isDir = false;
  try { isDir = fs.statSync(abs).isDirectory(); } catch { /* chưa tồn tại: coi là đường dẫn file plan */ }
  if (isDir) abs = path.join(abs, 'plan.md');
  const m = PLAN_RE.exec(abs.replace(/\\/g, '/'));
  const part = m?.[2] ?? 'root';
  return {
    abs,
    part,
    request: m ? m[1] : path.basename(path.dirname(abs)),
    reqDir: part === 'root' ? path.dirname(abs) : path.resolve(abs, '../../..'),
  };
}

// Part ở repo khác; không có design.md, không có cột Repo hay mọi part là `.` thì rỗng.
function foreignParts(reqDir, fs) {
  let design;
  try { design = fs.readFileSync(path.join(reqDir, 'design.md'), 'utf8'); } catch (e) { if (e?.code === 'ENOENT') return []; throw e; }
  return (parsePartTable(design)?.rows ?? []).filter((r) => r.repo && r.repo !== '.');
}

// Không lui về repo hiện tại khi repo của part không dùng được, vì ledger sẽ nằm sai chỗ.
function repoRoots(git, reqDir, repo) {
  const dir = partRepoDir(reqDir, repo, { git });
  try { return rootsAt(git, dir); } catch { throw new Error(`repo ${repo} (${dir}) không phải repo git`); }
}

// Phần tính đường dẫn, không ghi gì: lệnh chỉ đọc (ledger.mjs --rulings) dùng được mà không tạo .aip.
export function workspaceDirs(planArg, deps = {}) {
  const cwd = deps.cwd ?? process.cwd();
  const git = deps.git ?? defaultGit;
  const fs = { ...nodeFs, ...deps.fs };
  const { abs, part, request, reqDir } = locate(planArg, cwd, fs);
  let { main, top } = hereRoots(git, cwd);
  const row = part === 'root' ? null : foreignParts(reqDir, fs).find((r) => r.part === part);
  let designRoot = null;
  if (row) {
    const other = repoRoots(git, reqDir, row.repo);
    // Đứng sẵn trong repo của part (kể cả worktree) thì giữ top hiện tại.
    if (key(other.main) !== key(main)) ({ main, top } = other);
    const design = designHome(git, reqDir);
    if (key(other.main) !== key(design)) designRoot = design;
  }
  return { main, top, request, part, plan: abs, designRoot };
}

// Đường UNC trong file của project có thể kéo theo đăng nhập SMB khi một lệnh tự đụng tới nó.
export const isUnc = (p) => /^[\\/]{2}/.test(p);

// Gốc repo chứa design và repo của từng part; không có part ở repo khác thì rỗng. Repo đã dời hoặc xoá bị bỏ qua: lệnh chỉ đọc không được chết vì nó.
// joinedOnly: chỉ repo có con trỏ design-repo trỏ về đây. design.md là file không tin cậy, không được tự nó mở quyền đọc dữ liệu của repo khác.
export function partRepoRoots(planArg, deps = {}) {
  const cwd = deps.cwd ?? process.cwd();
  const git = deps.git ?? defaultGit;
  const fs = { ...nodeFs, ...deps.fs };
  const { reqDir, request } = locate(planArg, cwd, fs);
  const parts = foreignParts(reqDir, fs);
  if (!parts.length) return [];
  const design = designHome(git, reqDir);
  const joined = (root) => {
    try { return key(fs.readFileSync(path.join(root, '.aip', 'runs', request, DESIGN_POINTER), 'utf8').trim()) === key(design); } catch { return false; }
  };
  const roots = [design];
  for (const r of parts) {
    try {
      const { main, top } = repoRoots(git, reqDir, r.repo);
      // top khác main khi cột Repo trỏ vào một worktree: phiên mở ở đó có thư mục transcript riêng.
      if (!deps.joinedOnly || joined(main)) roots.push(main, top);
    } catch { /* bỏ qua repo thiếu */ }
  }
  return [...new Set(roots.map((r) => path.resolve(r)))];
}

// Mọi gốc có thể chứa .aip/runs/<request>: repo đang đứng, worktree, và khi request có part ở repo khác thì repo chứa design cùng repo từng part.
export function requestRoots(planArg, deps = {}) {
  const cwd = deps.cwd ?? process.cwd();
  const git = deps.git ?? defaultGit;
  const fs = { ...nodeFs, ...deps.fs };
  const { reqDir } = locate(planArg, cwd, fs);
  const here = hereRoots(git, cwd);
  const roots = [here.main, here.top];
  const parts = foreignParts(reqDir, fs);
  // Part bỏ mà repo không còn thì không có ledger để đọc; repo còn thì vẫn đọc để không mất Ruling đã ghi.
  const rootOf = (r) => {
    try { return [repoRoots(git, reqDir, r.repo).main]; } catch (e) { if (r.status === 'bỏ') return []; throw e; }
  };
  if (parts.length) roots.push(designHome(git, reqDir), ...parts.flatMap(rootOf));
  return [...new Map(roots.map((r) => [key(path.resolve(r)), path.resolve(r)])).values()];
}

export function resolveWorkspace(planArg, deps = {}) {
  const fs = { ...nodeFs, ...deps.fs };
  const stderr = deps.stderr ?? ((s) => process.stderr.write(s));
  const { main, top, request, part, plan: abs, designRoot } = workspaceDirs(planArg, deps);

  const create = (root) => {
    // Symlink/junction ở bất kỳ cấp nào thì ledger, brief bị ghi ra chỗ nó trỏ tới, ngoài repo: từ chối thay vì đi theo.
    // Lỗi cố ý không mang .code để không bị coi là lỗi quyền và lui về gốc worktree.
    const segs = ['.aip', 'runs', request, part];
    const dir = path.join(root, ...segs);
    const refuseLink = (p) => {
      let link = false;
      try { link = fs.lstatSync(p).isSymbolicLink(); } catch (e) { if (e?.code !== 'ENOENT') throw e; }
      if (link) throw new Error(`${p} là symlink, từ chối ghi workspace qua symlink`);
    };
    for (let i = 1; i <= segs.length; i++) refuseLink(path.join(root, ...segs.slice(0, i)));
    fs.mkdirSync(dir, { recursive: true });
    const ignore = path.join(root, '.aip', '.gitignore');
    if (!fs.existsSync(ignore)) fs.writeFileSync(ignore, '*\n');
    if (designRoot) {
      const pointer = path.join(path.dirname(dir), DESIGN_POINTER);
      refuseLink(pointer);
      fs.writeFileSync(pointer, `${designRoot}\n`);
    }
    return { dir, root: path.normalize(root), request, part, plan: abs, fallback: false };
  };

  try {
    return create(main);
  } catch (e) {
    // Ở chính gốc repo chính thì không còn chỗ lui: thử lại cùng thư mục chỉ lặp lỗi.
    if (!FALLBACK_CODES.has(e?.code) || key(main) === key(top)) throw e;
  }
  const res = { ...create(top), fallback: true };
  stderr(`aip: không ghi được ${path.join(main, '.aip')}, dùng ${res.dir}\n`);
  return res;
}
