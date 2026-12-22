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
  if (row) {
    const other = repoRoots(git, reqDir, row.repo);
    // Đứng sẵn trong repo của part (kể cả worktree) thì giữ top hiện tại.
    if (key(other.main) !== key(main)) ({ main, top } = other);
  }
  return { main, top, request, part, plan: abs };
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
  if (parts.length) {
    // design.md ngoài repo git: ledger root nằm ở thư mục chứa docs/, không phải thư mục request.
    let home;
    try { home = rootsAt(git, reqDir).main; } catch { home = path.resolve(reqDir, '../../..'); }
    roots.push(home, ...parts.flatMap(rootOf));
  }
  return [...new Map(roots.map((r) => [key(path.resolve(r)), path.resolve(r)])).values()];
}

export function resolveWorkspace(planArg, deps = {}) {
  const fs = { ...nodeFs, ...deps.fs };
  const stderr = deps.stderr ?? ((s) => process.stderr.write(s));
  const { main, top, request, part, plan: abs } = workspaceDirs(planArg, deps);

  const create = (root) => {
    // Symlink/junction ở bất kỳ cấp nào thì ledger, brief bị ghi ra chỗ nó trỏ tới, ngoài repo: từ chối thay vì đi theo.
    // Lỗi cố ý không mang .code để không bị coi là lỗi quyền và lui về gốc worktree.
    const segs = ['.aip', 'runs', request, part];
    const dir = path.join(root, ...segs);
    for (let i = 1; i <= segs.length; i++) {
      const p = path.join(root, ...segs.slice(0, i));
      let link = false;
      try { link = fs.lstatSync(p).isSymbolicLink(); } catch (e) { if (e?.code !== 'ENOENT') throw e; }
      if (link) throw new Error(`${p} là symlink, từ chối ghi workspace qua symlink`);
    }
    fs.mkdirSync(dir, { recursive: true });
    const ignore = path.join(root, '.aip', '.gitignore');
    if (!fs.existsSync(ignore)) fs.writeFileSync(ignore, '*\n');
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
