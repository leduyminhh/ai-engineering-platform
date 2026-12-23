// Quét chỉ đọc: worktree và nhánh nào dọn được, nơi nào đang giữ nhánh gốc.
// Cách dùng: node scan.mjs --base <nhánh gốc> [--repo <dir>] → JSON; exit 2 khi sai tham số hoặc không có nhánh gốc.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const PROTECTED = new Set(['main', 'master', 'dev', 'develop']);
// Nhánh sống lâu hoặc nhánh phát hành của gitflow: đã merge vẫn không phải rác.
const LONG_LIVED = /^(?:staging|development|production|(?:release|hotfix)\/.+)$/;
const reservedKind = (name) => (PROTECTED.has(name) ? 'nhánh protected' : LONG_LIVED.test(name ?? '') ? 'nhánh dài hạn' : null);
const REGENERABLE = new Set(['node_modules', 'build', 'dist', 'target', '__pycache__', '.aip']);
// Cấu hình cục bộ git-ignored: chỉ không chặn dọn khi còn bản giống hệt ở checkout chính.
const LOCAL_CONFIGS = new Set(['.claude/aip-gate.json', '.claude/settings.local.json']);
const USAGE = 'cách dùng: node scan.mjs --base <nhánh gốc> [--repo <dir>]';

// Repo bare nhúng chạy được lệnh qua core.fsmonitor khi git tự nhận ra nó; bản chép của hardenGit ở check-request.mjs vì skill không import nhau.
function hardenedEnv(env = process.env) {
  const n = Number(env.GIT_CONFIG_COUNT) || 0;
  return { ...env, [`GIT_CONFIG_KEY_${n}`]: 'safe.bareRepository', [`GIT_CONFIG_VALUE_${n}`]: 'explicit', GIT_CONFIG_COUNT: String(n + 1) };
}

function git(dir, args) {
  const r = spawnSync('git', ['--no-optional-locks', '-C', dir, ...args], { encoding: 'utf8', env: hardenedEnv(), maxBuffer: 64 * 1024 * 1024 });
  return { ok: r.status === 0, out: r.stdout ?? '' };
}

function must(dir, args) {
  const r = git(dir, args);
  if (!r.ok) throw new Error(`git ${args.join(' ')} lỗi ở ${dir}`);
  return r.out;
}

function listWorktrees(repo) {
  return must(repo, ['worktree', 'list', '--porcelain']).split(/\r?\n\r?\n/).filter((block) => block.trim()).map((block) => {
    const fields = new Map(block.split(/\r?\n/).filter(Boolean).map((line) => {
      const at = line.indexOf(' ');
      return at < 0 ? [line, ''] : [line.slice(0, at), line.slice(at + 1)];
    }));
    return {
      path: fields.get('worktree'),
      head: fields.get('HEAD') ?? null,
      branch: fields.get('branch')?.replace(/^refs\/heads\//, '') ?? null,
      locked: fields.has('locked'),
      prunable: fields.has('prunable'),
    };
  });
}

const norm = (p) => {
  let real = p;
  try { real = fs.realpathSync.native(p); } catch { /* thư mục đã mất: so bằng đường dẫn git ghi */ }
  const fwd = path.resolve(real).replace(/\\/g, '/');
  return process.platform === 'win32' ? fwd.toLowerCase() : fwd;
};

// Trả lý do giữ cho một mục ignored, null khi mọi thứ trong đó tái tạo được.
function ignoredReason(wt, main, rel) {
  const isDir = rel.endsWith('/');
  const parts = rel.replace(/\/$/, '').split('/');
  if (parts.some((part, i) => REGENERABLE.has(part) && (isDir || i < parts.length - 1))) return null;
  const clean = parts.join('/');
  const abs = path.join(wt, ...parts);
  if (fs.lstatSync(abs).isDirectory()) {
    for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
      const reason = ignoredReason(wt, main, `${clean}/${entry.name}${entry.isDirectory() ? '/' : ''}`);
      if (reason) return reason;
    }
    return null;
  }
  if (!LOCAL_CONFIGS.has(clean)) return `còn mục ignored không tái tạo được: ${clean}`;
  const twin = path.join(main, ...parts);
  if (!fs.existsSync(twin)) return `${clean} không có ở checkout chính`;
  return fs.readFileSync(abs).equals(fs.readFileSync(twin)) ? null : `${clean} khác bản ở checkout chính`;
}

// git worktree remove đi xuyên junction và xoá nội dung ở đích, kể cả junction nằm sâu trong node_modules/.
function outsideLink(root, dir = root) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = outsideLink(root, abs);
      if (found) return found;
    } else if (entry.isSymbolicLink()) {
      let target;
      try { target = fs.realpathSync.native(abs); } catch (e) { if (e.code === 'ENOENT') continue; return abs; }
      if (!`${norm(target)}/`.startsWith(`${norm(root)}/`)) return abs;
    }
  }
  return null;
}

const PENDING = ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply', 'BISECT_LOG'];

// Những thứ git status không cho thấy mà gỡ worktree sẽ làm mất.
function hiddenReason(wt) {
  const gitDir = git(wt, ['rev-parse', '--absolute-git-dir']);
  const index = git(wt, ['ls-files', '-v', '-z']);
  if (!gitDir.ok || !index.ok) return 'không đọc được trạng thái cây làm việc';
  const pending = PENDING.find((name) => fs.existsSync(path.join(gitDir.out.trim(), name)));
  if (pending) return `còn thao tác git dở (${pending})`;
  // Cờ chữ thường là assume-unchanged, `S` là skip-worktree.
  if (index.out.split('\0').some((e) => /^[a-zS] /.test(e) && fs.existsSync(path.join(wt, e.slice(2))))) {
    return 'có file skip-worktree hoặc assume-unchanged, không kiểm được thay đổi';
  }
  const link = outsideLink(wt);
  return link ? `có link trỏ ra ngoài worktree: ${path.relative(wt, link).replace(/\\/g, '/')}` : null;
}

function dirtyReason(wt, main) {
  const status = git(wt, ['status', '--porcelain', '-z', '--untracked-files=normal', '--ignored', '--ignore-submodules=none']);
  if (!status.ok) return 'không đọc được trạng thái cây làm việc';
  const entries = status.out.split('\0').filter(Boolean);
  const changed = entries.find((e) => !e.startsWith('!! '));
  if (changed) return changed.startsWith('?? ') ? 'có file chưa theo dõi' : 'còn thay đổi chưa commit';
  for (const entry of entries) {
    const reason = ignoredReason(wt, main, entry.slice(3));
    if (reason) return reason;
  }
  return null;
}

export function scan({ repo, base }) {
  const worktrees = listWorktrees(repo);
  const baseTip = must(repo, ['rev-parse', '--verify', '--quiet', `refs/heads/${base}^{commit}`]).trim();
  const main = worktrees[0].path;
  const managed = `${norm(main)}/.claude/worktrees/`;

  const mergeReason = (tip) => {
    if (tip === baseTip) return 'tip trùng nhánh gốc';
    return git(repo, ['merge-base', '--is-ancestor', tip, baseTip]).ok ? null : 'chưa merge vào nhánh gốc';
  };

  const keepWorktree = (wt, index) => {
    if (index === 0) return 'worktree chính';
    if (!norm(wt.path).startsWith(managed)) return 'ngoài .claude/worktrees/';
    if (wt.locked) return 'đang khoá';
    if (wt.prunable) return 'thư mục không còn, cần git worktree prune';
    if (wt.branch === base) return 'đang giữ nhánh gốc';
    const reserved = reservedKind(wt.branch);
    if (reserved) return `đang checkout ${reserved}`;
    try {
      return mergeReason(wt.head) ?? dirtyReason(wt.path, main) ?? hiddenReason(wt.path);
    } catch {
      return 'không đọc được trạng thái cây làm việc';
    }
  };

  const items = worktrees.map((wt, index) => {
    const reason = keepWorktree(wt, index);
    return { kind: 'worktree', name: path.basename(wt.path), path: wt.path, action: reason ? 'keep' : 'remove', reason: reason ?? 'đã merge, cây sạch' };
  });

  const heads = must(repo, ['for-each-ref', '--format=%(refname) %(objectname)', 'refs/heads']).split('\n').filter(Boolean);
  for (const line of heads) {
    const [ref, tip] = line.trim().split(' ');
    const name = ref.slice('refs/heads/'.length);
    const held = worktrees.findIndex((wt) => wt.branch === name);
    let reason = null;
    if (name === base) reason = 'nhánh gốc';
    else if (reservedKind(name)) reason = reservedKind(name);
    else reason = mergeReason(tip) ?? (worktrees.some((wt, i) => wt.branch === name && items[i].action === 'keep') ? 'đang checkout ở worktree được giữ' : null);
    items.push({ kind: 'branch', name, path: held >= 0 ? worktrees[held].path : null, action: reason ? 'keep' : 'remove', reason: reason ?? 'đã merge vào nhánh gốc' });
  }

  const holder = worktrees.find((wt) => wt.branch === base);
  let baseHolder = null;
  if (holder) {
    const status = git(holder.path, ['status', '--porcelain', '--untracked-files=no']);
    // Không đọc được thì coi là bẩn: người gọi phải dừng, không merge vào cây không kiểm được.
    baseHolder = { path: holder.path, dirty: !status.ok || status.out.trim() !== '', merging: git(holder.path, ['rev-parse', '-q', '--verify', 'MERGE_HEAD']).ok };
  }

  return { base, baseHolder, items };
}

function main(argv) {
  const opts = { repo: process.cwd(), base: null };
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i] === '--base' ? 'base' : argv[i] === '--repo' ? 'repo' : null;
    if (!key || !argv[i + 1] || argv[i + 1].startsWith('-')) { console.error(USAGE); return 2; }
    opts[key] = argv[i + 1];
  }
  if (!opts.base) { console.error(USAGE); return 2; }
  if (!git(opts.repo, ['rev-parse', '--verify', '--quiet', `refs/heads/${opts.base}^{commit}`]).ok) {
    console.error(`không có nhánh gốc ${opts.base} ở ${opts.repo}`);
    return 2;
  }
  console.log(JSON.stringify(scan(opts), null, 2));
  return 0;
}

// realpath vì trên Windows skill có thể được cài qua junction.
const invoked = (() => {
  try { return !!process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href; } catch { return false; }
})();
if (invoked) process.exitCode = main(process.argv.slice(2));
