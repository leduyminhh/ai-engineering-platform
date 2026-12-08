import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { analyzeSession, aggregate, countChain, discoverProjects, trailerCounts, baselineOf, repoPaths, run } from '../scripts/rules-audit.mjs';
import { BEGIN, END, extractBaselineBlock } from '../cli/lib/managed-block.mjs';

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'rules-audit-test-'));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));
let seq = 0;
const mk = (...parts) => { const p = path.join(TMP, ...parts); fs.mkdirSync(p, { recursive: true }); return p; };
const put = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); return file; };

const instr = (content) => JSON.stringify({ type: 'attachment', attachment: { type: 'instructions', files: [{ path: 'AGENTS.md', content }] } });
const tool = (id, name, input) => JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name, input }] } });
const bash = (id, command) => tool(id, 'Bash', { command });
const RULE = '8. **One Bash command per call.** No `&&` chains';

test('rules-audit AC2.1: bốn ô && theo nạp rule × phiên chính/subagent, bỏ && trong chuỗi nháy và heredoc', () => {
  const heredoc = "cat <<'EOF' > f.txt\nfoo && bar\nEOF";
  const loadedMain = analyzeSession([instr(RULE), bash('1', 'a && b'), bash('2', 'echo "x && y"'), bash('3', heredoc)], { sidechain: false });
  const notMain = analyzeSession([bash('1', 'a && b')], { sidechain: false });
  const loadedSub = analyzeSession([instr(RULE), bash('1', 'a && b')], { sidechain: true });

  assert.equal(loadedMain.rule8Loaded, true);
  assert.equal(notMain.rule8Loaded, false);
  assert.deepEqual(aggregate([loadedMain, notMain, loadedSub]).chain, {
    mainLoaded: { total: 3, chain: 1 },
    mainNot: { total: 1, chain: 1 },
    subLoaded: { total: 1, chain: 1 },
    subNot: { total: 0, chain: 0 },
  });
});

test('rules-audit AC2.1: countChain bỏ qua && trong nháy và heredoc, giữ phần còn lại của dòng mở heredoc', () => {
  assert.equal(countChain('a && b'), true);
  assert.equal(countChain("echo 'a && b'"), false);
  assert.equal(countChain('echo "a && b"'), false);
  assert.equal(countChain("cat <<'EOF'\na && b\nEOF"), false);
  assert.equal(countChain("cat <<EOF && ls\nbody\nEOF"), true);
  assert.equal(countChain('a || b; c'), false);
});

test('rules-audit AC2.1: tool_use trùng id chỉ đếm một lần', () => {
  const s = analyzeSession([bash('1', 'a && b'), bash('1', 'a && b')], { sidechain: false });
  assert.deepEqual(s.bash, { total: 1, chain: 1 });
});

test('rules-audit AC2.2: skill-first đạt khi Skill đứng trước hành động đầu, phiên chỉ đọc không tính', () => {
  const passed = analyzeSession([tool('1', 'Skill', { skill: 'x' }), tool('2', 'Edit', {})], { sidechain: false });
  const failed = analyzeSession([tool('1', 'Edit', {}), tool('2', 'Skill', { skill: 'x' })], { sidechain: false });
  const commit = analyzeSession([bash('1', 'git commit -m x')], { sidechain: false });
  const readOnly = analyzeSession([tool('1', 'Read', {}), bash('2', 'ls')], { sidechain: false });
  const sub = analyzeSession([tool('1', 'Edit', {})], { sidechain: true });

  assert.equal(passed.skillFirst, 'applicable-passed');
  assert.equal(failed.skillFirst, 'applicable-failed');
  assert.equal(commit.skillFirst, 'applicable-failed');
  assert.equal(readOnly.skillFirst, 'na');
  assert.equal(sub.skillFirst, 'na');
  assert.deepEqual(aggregate([passed, failed, readOnly, sub]).skillFirst, { applicable: 2, passed: 1 });
});

test('rules-audit: dòng JSON hỏng bị bỏ qua, không ném lỗi', () => {
  const s = analyzeSession(['{không phải json', '', bash('1', 'a')], { sidechain: false });
  assert.deepEqual(s.bash, { total: 1, chain: 0 });
});

const AIP_LINE = JSON.stringify({ type: 'attachment', attachment: { type: 'hook_success', stdout: 'AIP — quy tắc nền của phiên này' } });
const session = (claudeDir, slug, name, cwd, { aip = false, mtime } = {}) => {
  const file = put(path.join(claudeDir, 'projects', slug, name), `${JSON.stringify({ type: 'user', cwd, message: { content: 'hi' } })}\n${aip ? `${AIP_LINE}\n` : ''}`);
  if (mtime) fs.utimesSync(file, mtime / 1000, mtime / 1000);
  return file;
};

test('rules-audit AC2.5: worktree gom về project gốc, subagent tách cờ, project không dấu aip hoặc đã mất bị bỏ', () => {
  const root = mk(`d${++seq}`);
  const claudeDir = mk(`d${seq}c`);
  const A = mk(`d${seq}`, 'projA');
  const B = mk(`d${seq}`, 'projB');
  session(claudeDir, 'a', 's1.jsonl', A, { aip: true });
  session(claudeDir, 'a-wt', 's2.jsonl', path.join(A, '.claude', 'worktrees', 'x'));
  session(claudeDir, 'a', path.join('s1', 'subagents', 'g1.jsonl'), A);
  session(claudeDir, 'b', 's3.jsonl', B);
  session(claudeDir, 'gone', 's4.jsonl', path.join(root, 'khong-con'), { aip: true });
  // Danh sách skill của plugin cài toàn cục nhắc using-aip ở mọi project, không phải dấu project dùng aip.
  const C = mk(`d${seq}`, 'projC');
  put(path.join(claudeDir, 'projects', 'c', 's5.jsonl'), `${JSON.stringify({ type: 'user', cwd: C, message: { content: 'hi' } })}\n${JSON.stringify({ type: 'attachment', attachment: { type: 'skill_listing', content: '- core:using-aip, core:git-workflow' } })}\n`);

  const found = discoverProjects({ claudeDir, skipTemp: false });
  assert.deepEqual(found.map((p) => p.path), [A]);
  assert.deepEqual(found[0].sessionFiles.map((f) => [path.basename(f.file), f.sidechain]).sort(), [['g1.jsonl', true], ['s1.jsonl', false], ['s2.jsonl', false]]);
});

test('rules-audit AC2.5: only bỏ bước dò dấu aip, sinceMs bỏ transcript cũ, mặc định bỏ project nằm trong thư mục tạm', () => {
  const claudeDir = mk(`d${++seq}c`);
  const A = mk(`d${seq}`, 'projA');
  const B = mk(`d${seq}`, 'projB');
  const DAY = 86400000;
  session(claudeDir, 'a', 'new.jsonl', A, { aip: true });
  session(claudeDir, 'a', 'old.jsonl', A, { aip: true, mtime: Date.now() - 40 * DAY });
  session(claudeDir, 'b', 'b.jsonl', B);

  const since = discoverProjects({ claudeDir, skipTemp: false, sinceMs: Date.now() - 10 * DAY });
  assert.deepEqual(since[0].sessionFiles.map((f) => path.basename(f.file)), ['new.jsonl']);
  assert.deepEqual(discoverProjects({ claudeDir, skipTemp: false, only: B }).map((p) => p.path), [B]);
  assert.deepEqual(discoverProjects({ claudeDir }), []);
});

test('rules-audit AC2.5: so đường dẫn không phân biệt hoa thường trên win32', { skip: process.platform !== 'win32' }, () => {
  const claudeDir = mk(`d${++seq}c`);
  const A = mk(`d${seq}`, 'projA');
  session(claudeDir, 'a', 's1.jsonl', A, { aip: true });
  session(claudeDir, 'a2', 's2.jsonl', A.toUpperCase());
  const found = discoverProjects({ claudeDir, skipTemp: false });
  assert.equal(found.length, 1);
  assert.equal(found[0].sessionFiles.length, 2);
});

test('rules-audit AC2.4: baselineOf trả nhãn và cờ import', () => {
  const tpl = `${BEGIN}\nrule\n${END}`;
  const proj = (agents, claude) => {
    const d = mk(`d${++seq}`);
    if (agents !== null) put(path.join(d, 'AGENTS.md'), agents);
    if (claude !== null) put(path.join(d, 'CLAUDE.md'), claude);
    return d;
  };
  assert.deepEqual(baselineOf(proj(`# x\n${tpl}\n`, '@AGENTS.md\n'), tpl), { status: 'current', importsAgents: true });
  assert.deepEqual(baselineOf(proj(`${BEGIN}\ncũ\n${END}`, '# không import\n'), tpl), { status: 'stale', importsAgents: false });
  assert.deepEqual(baselineOf(proj('# không khối\n', null), tpl), { status: 'no-block', importsAgents: false });
  assert.deepEqual(baselineOf(proj(`${BEGIN}\nthiếu END\n`, null), tpl), { status: 'broken', importsAgents: false });
  assert.deepEqual(baselineOf(proj(null, '@AGENTS.md'), tpl), { status: 'no-agents', importsAgents: true });
});

const git = (cwd, args, input, date) => execFileSync('git', ['-c', 'commit.gpgsign=false', ...args], {
  cwd, input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'],
  env: { ...process.env, GIT_AUTHOR_NAME: 'Tester', GIT_AUTHOR_EMAIL: 't@x.y', GIT_COMMITTER_NAME: 'Tester', GIT_COMMITTER_EMAIL: 't@x.y', ...(date ? { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } : {}) },
});

test('rules-audit AC2.3: chỉ trailer Co-Authored-By thật của đúng tác giả được đếm, chia trước/sau 2026-11-24', () => {
  const repo = mk(`d${++seq}`, 'repo');
  git(repo, ['init', '-q']);
  const commit = (msg, date, author) => git(repo, ['commit', '-q', '--allow-empty', '-F', '-', ...(author ? [`--author=${author} <o@x.y>`] : [])], msg, date);
  // Commit cũ nhất phải đứng đầu lịch sử: git log --since dừng duyệt khi gặp commit cũ hơn mốc.
  commit('feat: cũ\n\nCo-Authored-By: W <w@y.z>', '2026-10-01T10:00:00+00:00');
  commit('feat: a\n\nthân\n\nCo-Authored-By: X <x@y.z>', '2026-11-10T10:00:00+00:00');
  commit('feat: b\n\nthân\n\nco-authored-by: Y <y@y.z>', '2026-12-01T10:00:00+00:00');
  commit('docs: c\n\nKhông thêm dòng Co-Authored-By vào commit.', '2026-12-02T10:00:00+00:00');
  commit('fix: d', '2026-12-03T10:00:00+00:00');
  commit('docs: f\n\n  Co-Authored-By: dòng thụt lề không phải trailer', '2026-12-03T11:00:00+00:00');
  commit('feat: e\n\nCo-Authored-By: Z <z@y.z>', '2026-12-04T10:00:00+00:00', 'Other');

  assert.deepEqual(trailerCounts([repo, path.join(TMP, 'khong-phai-repo')], { sinceDate: new Date('2026-11-04'), author: 'Tester' }), { before: 1, after: 1, commits: 5 });
});

test('rules-audit AC2.3: repoPaths lấy project có .git, ngược lại thư mục con cấp 1-2, bỏ node_modules và thư mục ẩn', () => {
  const direct = mk(`d${++seq}`, 'p1');
  mk(`d${seq}`, 'p1', '.git');
  const multi = mk(`d${++seq}`, 'p2');
  const l1 = mk(`d${seq}`, 'p2', 'be');
  mk(`d${seq}`, 'p2', 'be', '.git');
  const l2 = mk(`d${seq}`, 'p2', 'grp', 'fe');
  mk(`d${seq}`, 'p2', 'grp', 'fe', '.git');
  mk(`d${seq}`, 'p2', 'node_modules', 'x', '.git');
  mk(`d${seq}`, 'p2', '.cache', 'x', '.git');

  assert.deepEqual(repoPaths(direct), [direct]);
  assert.deepEqual(repoPaths(multi).sort(), [l1, l2].sort());
});

// AC2.8: kiểm tay trên dữ liệu thật, kết quả ở docs/requests/2026-12-08-rules-audit-tool/design.md (mục Kết quả kiểm tay AC2.8)
const SCRIPT = fileURLToPath(new URL('../scripts/rules-audit.mjs', import.meta.url));
const TEMPLATE_BLOCK = extractBaselineBlock(fs.readFileSync(new URL('../core/agents/AGENTS.template.md', import.meta.url), 'utf8'));
const OPTS = { skipTemp: false };

function cliFixture() {
  const claudeDir = mk(`d${++seq}c`);
  const alpha = mk(`d${seq}`, 'alphaproj');
  const beta = mk(`d${seq}`, 'betaproj');
  put(path.join(alpha, 'AGENTS.md'), `${BEGIN}\ncũ\n${END}\n`);
  put(path.join(alpha, 'CLAUDE.md'), '@AGENTS.md\n');
  put(path.join(beta, 'AGENTS.md'), `${TEMPLATE_BLOCK}\n`);
  const tr = (slug, name, cwd, lines) => put(path.join(claudeDir, 'projects', slug, name), `${[JSON.stringify({ type: 'user', cwd, message: { content: 'hi' } }), ...lines].join('\n')}\n`);
  tr('alpha', 's1.jsonl', alpha, [instr(RULE), bash('1', 'a && b'), tool('2', 'Skill', { skill: 'x' }), tool('3', 'Edit', {})]);
  tr('alpha-wt', 's2.jsonl', path.join(alpha, '.claude', 'worktrees', 'w1'), [bash('1', 'x')]);
  tr('alpha', path.join('s1', 'subagents', 'g1.jsonl'), alpha, [bash('1', 'y && z')]);
  tr('beta', 's3.jsonl', beta, [instr(RULE)]);
  return { claudeDir, alpha, beta };
}

const cli = (args, opts = OPTS) => run(args, opts);

test('rules-audit AC2.5: CLI gom worktree về project, --project và --since lọc, báo đủ chỉ số', () => {
  const { claudeDir, alpha } = cliFixture();
  const r = cli(['--claude-dir', claudeDir, '--author', 'Tester']);
  assert.equal(r.code, 0);
  const report = JSON.parse(r.stdout);
  assert.deepEqual(report.projects.map((p) => p.name), ['alphaproj', 'betaproj']);
  assert.deepEqual(report.projects[0].sessions, { main: 2, sub: 1 });
  assert.deepEqual(report.totals.chain, {
    mainLoaded: { total: 1, chain: 1 }, mainNot: { total: 1, chain: 0 }, subLoaded: { total: 0, chain: 0 }, subNot: { total: 1, chain: 1 },
  });
  assert.deepEqual(report.totals.rule8Main, { loaded: 2, total: 3 });
  assert.deepEqual(report.totals.skillFirst, { applicable: 1, passed: 1 });
  assert.deepEqual(report.totals.trailers, { before: 0, after: 0, commits: 0 });
  assert.deepEqual(report.projects.map((p) => p.baseline), [{ status: 'stale', importsAgents: true }, { status: 'current', importsAgents: false }]);
  assert.equal(report.totals.baseline.stale, 1);
  assert.equal(report.totals.baseline.current, 1);

  assert.deepEqual(JSON.parse(cli(['--claude-dir', claudeDir, '--project', alpha]).stdout).projects.map((p) => p.name), ['alphaproj']);
  assert.deepEqual(JSON.parse(cli(['--claude-dir', claudeDir, '--project', path.join(alpha, '.claude', 'worktrees', 'w1')]).stdout).projects.map((p) => p.name), ['alphaproj']);
  const none = cli(['--claude-dir', claudeDir, '--since', '2099-01-01']);
  assert.equal(none.code, 1);
  assert.notEqual(none.stderr, '');
});

test('rules-audit AC2.5: --anon không để lọt tên hay đường dẫn project ở JSON lẫn --md', () => {
  const { claudeDir } = cliFixture();
  for (const extra of [[], ['--md']]) {
    const r = cli(['--claude-dir', claudeDir, '--anon', ...extra]);
    assert.equal(r.code, 0);
    for (const leak of ['alphaproj', 'betaproj', TMP, 'rules-audit-test-']) assert.equal(r.stdout.includes(leak), false, leak);
    assert.match(r.stdout, /p1/);
    assert.match(r.stdout, /p2/);
  }
  assert.deepEqual(JSON.parse(cli(['--claude-dir', claudeDir, '--anon']).stdout).projects.map((p) => p.name), ['p1', 'p2']);
});

const hashTree = (dir) => {
  const h = createHash('sha256');
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { h.update(`D:${path.relative(dir, p)}\n`); walk(p); } else h.update(`F:${path.relative(dir, p)}\n${fs.readFileSync(p)}\n`);
    }
  };
  walk(dir);
  return h.digest('hex');
};

test('rules-audit AC2.6: mọi chế độ không ghi gì vào cây fixture, không mạng, git chỉ log/rev-parse/config, thiếu projects thì exit 1', () => {
  const { claudeDir, alpha } = cliFixture();
  const before = hashTree(TMP);
  for (const args of [[], ['--md'], ['--anon'], ['--anon', '--md'], ['--project', alpha], ['--help']]) cli(['--claude-dir', claudeDir, '--author', 'Tester', ...args]);
  assert.equal(hashTree(TMP), before);

  const src = fs.readFileSync(SCRIPT, 'utf8');
  assert.doesNotMatch(src, /node:(http|https|net|dns)/);
  const verbs = [...src.matchAll(/(?:execFileSync\('git', |const args = )\['([\w-]+)'/g)].map((m) => m[1]);
  assert.ok(verbs.length >= 2);
  for (const v of verbs) assert.ok(['log', 'rev-parse', 'config'].includes(v), v);

  const spawned = spawnSync(process.execPath, [SCRIPT, '--claude-dir', path.join(TMP, 'khong-co')], { encoding: 'utf8' });
  assert.equal(spawned.status, 1);
  assert.notEqual(spawned.stderr, '');
  assert.equal(spawned.stdout, '');
});

test('rules-audit AC2.7: --help nêu cờ, heuristic và hạn chế; --md có bảng tiếng Việt đủ bốn chỉ số', () => {
  const help = spawnSync(process.execPath, [SCRIPT, '--help'], { encoding: 'utf8' });
  assert.equal(help.status, 0);
  for (const k of ['--since', '--project', '--anon', '--md', '--author', '--claude-dir', 'Heuristic', 'Hạn chế', 'không parse shell', 'skill-first', 'bootstrap', 'tác giả git', 'One Bash command per call', 'worktree', 'tương quan', 'R2', 'rm -rf']) assert.ok(help.stdout.includes(k), k);

  const { claudeDir } = cliFixture();
  const md = cli(['--claude-dir', claudeDir, '--author', 'Tester', '--md']).stdout;
  for (const k of ['`&&`', 'Skill-first', 'Trailer', 'Baseline']) assert.ok(md.includes(k), k);
  assert.match(md, /^\|.*\|$/m);
});

test('rules-audit AC2.6: package.json chạy test này trong npm test', () => {
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.ok(pkg.scripts.test.includes('node test/rules-audit.test.mjs'));
});

test('rules-audit AC2.5: subagent về project của phiên cha, repo lồng nhau chỉ đếm trailer một lần', () => {
  const claudeDir = mk(`d${++seq}c`);
  const P = mk(`d${seq}`, 'parentproj');
  const C = mk(`d${seq}`, 'parentproj', 'childrepo');
  mk(`d${seq}`, 'parentproj', 'pkg');
  git(C, ['init', '-q']);
  git(C, ['commit', '-q', '--allow-empty', '-F', '-'], 'feat: a\n\nCo-Authored-By: X <x@y.z>', '2026-11-10T10:00:00+00:00');
  const tr = (slug, name, cwd, lines = []) => put(path.join(claudeDir, 'projects', slug, name), `${[JSON.stringify({ type: 'user', cwd, message: { content: 'hi' } }), ...lines].join('\n')}\n`);
  tr('p', 's1.jsonl', P, [AIP_LINE]);
  tr('p', path.join('s1', 'subagents', 'g1.jsonl'), path.join(P, 'pkg'));
  tr('c', 's2.jsonl', C, [AIP_LINE]);

  const report = JSON.parse(cli(['--claude-dir', claudeDir, '--author', 'Tester', '--since', '2026-11-04']).stdout);
  assert.deepEqual(report.projects.map((p) => [p.name, p.sessions.main, p.sessions.sub]), [['parentproj', 1, 1], ['childrepo', 1, 0]]);
  assert.deepEqual(report.projects.map((p) => p.trailers.before), [0, 1]);
  assert.deepEqual(report.totals.trailers, { before: 1, after: 0, commits: 1 });
});

test('rules-audit AC2.3: repo lồng nhau không đếm đôi khi cwd của project con khác hoa/thường', { skip: process.platform !== 'win32' }, () => {
  const claudeDir = mk(`d${++seq}c`);
  const P = mk(`d${seq}`, 'parentproj');
  const C = mk(`d${seq}`, 'parentproj', 'childrepo');
  git(C, ['init', '-q']);
  git(C, ['commit', '-q', '--allow-empty', '-F', '-'], 'feat: a\n\nCo-Authored-By: X <x@y.z>', '2026-11-10T10:00:00+00:00');
  const tr = (slug, name, cwd) => put(path.join(claudeDir, 'projects', slug, name), `${[JSON.stringify({ type: 'user', cwd, message: { content: 'hi' } }), AIP_LINE].join('\n')}\n`);
  tr('p', 's1.jsonl', P);
  tr('c', 's2.jsonl', C.toUpperCase());

  const report = JSON.parse(cli(['--claude-dir', claudeDir, '--author', 'Tester', '--since', '2026-11-04']).stdout);
  assert.deepEqual(report.totals.trailers, { before: 1, after: 0, commits: 1 });
});
