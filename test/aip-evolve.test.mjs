#!/usr/bin/env node
// Test skill dự án aip-evolve: cluster.mjs (report, write, close) và sanitize.mjs.
// Fixture: hai project mẫu dưới test/fixtures/aip-evolve/; thư mục ghi là thư mục tạm.
// Chạy: node test/aip-evolve.test.mjs
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPTS = path.join(ROOT, '.claude', 'skills', 'aip-evolve', 'scripts');
const CLUSTER = path.join(SCRIPTS, 'cluster.mjs');
const FIX = path.join(ROOT, 'test', 'fixtures', 'aip-evolve');
const ALPHA = path.join(FIX, 'alpha-shop');
const BETA = path.join(FIX, 'beta-bank');
let pass = 0;
const fails = [];
const ok = (c, m) => { if (c) pass++; else fails.push(m); };

let mod;
try {
  mod = await import(pathToFileURL(CLUSTER).href);
} catch (e) {
  console.error(`FAIL: không nạp được ${CLUSTER}: ${e.message}`);
  process.exit(1);
}
const { readProjects, clusterIncidents } = mod;
const { loadTaxonomy } = await import(pathToFileURL(path.join(ROOT, 'core', 'skills', 'plan-execution', 'scripts', 'evol.mjs')).href);
const tax = loadTaxonomy();
const run = (...args) => spawnSync(process.execPath, [CLUSTER, ...args], { encoding: 'utf8' });

// (a) AC4.2: gom theo (category, cause.id), điểm = tổng trọng số, xếp giảm dần; sự cố bác không vào cụm.
{
  const data = readProjects([ALPHA, BETA]);
  ok(data.projects.map((p) => p.name).join(',') === 'alpha-shop,beta-bank', `tên project: ${data.projects.map((p) => p.name)}`);
  const { clusters } = clusterIncidents(data.projects, tax);
  const ids = clusters.map((c) => c.id);
  ok(ids[0] === 'bo-cong:plan-execution', `cụm đầu phải là bo-cong:plan-execution, thấy ${ids[0]}`);
  const top = clusters[0];
  ok(top.count === 2 && top.score === 12, `bo-cong: count 2 score 12 (major 3 + critical 9), thấy ${top.count}/${top.score}`);
  ok(top.category === 'bo-cong' && top.causeId === 'plan-execution' && top.safety === true, 'cụm đầu: category, causeId, safety');
  ok(ids.includes('tran-pham-vi:backend-implement') && ids.includes('docs-lech-code:design.template'), `thiếu cụm: ${ids}`);
  ok(clusters.every((c, i) => i === 0 || clusters[i - 1].score >= c.score), 'cụm phải xếp giảm dần theo điểm');
  ok(clusters.find((c) => c.id === 'docs-lech-code:design.template')?.score === 1, 'cụm minor có điểm 1');

  const r = run('report', '--project', ALPHA, '--project', BETA);
  ok(r.status === 0, `report hai project phải thoát 0, thấy ${r.status}: ${r.stderr}`);
  ok(/bo-cong:plan-execution/.test(r.stdout), 'report in id cụm');
}

// (b) AC4.2: dưới hai project thì thoát 1.
{
  ok(run('report', '--project', ALPHA).status === 1, 'một project phải thoát 1');
  ok(run('report').status === 1, 'không project phải thoát 1');
  ok(run('report', '--project', ALPHA, '--project', ALPHA).status === 1, 'hai --project trùng nhau chỉ tính một, thoát 1');
  ok(run('report', '--project', ALPHA, '--project', path.join(ALPHA, 'khong-co-thu-muc')).status === 1, '--project không tồn tại không được tính, thoát 1');
}

// (c) dòng sai schema bị bỏ, báo cáo vẫn ra.
{
  const data = readProjects([ALPHA, BETA]);
  ok(data.skippedFiles === 1 && data.skippedLines === 1, `skippedFiles 1 / skippedLines 1, thấy ${data.skippedFiles}/${data.skippedLines}`);
  ok(!data.projects[0].incidents.some((i) => i.id === 'a4'), 'dòng sai schema không vào incidents');
  ok(data.projects[0].incidents.length === 3, `alpha còn 3 sự cố hợp lệ, thấy ${data.projects[0].incidents.length}`);
}

// (d) AC4.3: tỉ lệ bác theo loại; ≥ 4 sự cố và > 50% bác thì suspect.
{
  const inc = (category, confirm) => ({ type: 'incident', category, group: tax.categories.find((c) => c.id === category).group, cause: { kind: 'skill', id: 'x' }, severity: 'minor', safety: false, confirm });
  const mk = (category, n, nBac) => Array.from({ length: n }, (_, i) => inc(category, i < nBac ? 'bác' : 'đồng ý'));
  const projects = [{ name: 'p', measures: [{ core: '1.0.0' }], incidents: [...mk('ac-phai-noi', 4, 3), ...mk('tran-pham-vi', 4, 2), ...mk('bo-cong', 3, 3)] }];
  const { rejectByCategory } = clusterIncidents(projects, tax);
  const by = Object.fromEntries(rejectByCategory.map((r) => [r.category, r]));
  ok(by['ac-phai-noi']?.total === 4 && by['ac-phai-noi'].rejected === 3 && by['ac-phai-noi'].rate === 0.75 && by['ac-phai-noi'].suspect === true, 'ac-phai-noi 3/4 bác phải suspect');
  ok(by['tran-pham-vi']?.suspect === false, '4 sự cố bác đúng 50% không suspect');
  ok(by['bo-cong']?.suspect === false, '3 sự cố bác 100% không suspect (dưới 4)');

  const r = run('report', '--project', ALPHA, '--project', BETA);
  ok(/bo-cong/.test(r.stdout) && /bác/.test(r.stdout), 'report in tỉ lệ bác theo loại');
}

// (e) AC4.6: tần suất theo core, null vào "không rõ".
{
  const data = readProjects([ALPHA, BETA]);
  const top = clusterIncidents(data.projects, tax).clusters[0];
  ok(top.byCore['1.40.0'] === 1 && top.byCore['1.41.0'] === 1, `byCore theo core: ${JSON.stringify(top.byCore)}`);
  const inc = { type: 'incident', category: 'bo-cong', group: 'quy-trinh-dac-ta', cause: { kind: 'skill', id: 'x' }, severity: 'minor', safety: false, confirm: 'đồng ý' };
  const c = clusterIncidents([{ name: 'p', measures: [{ core: null }], incidents: [inc] }], tax).clusters[0];
  ok(c.byCore['không rõ'] === 1, `core null phải vào "không rõ": ${JSON.stringify(c.byCore)}`);
}

// Task 2 — AC4.4: bộ lọc sanitizeText.
const { sanitizeText, buildRepoFiles, REDACTED } = await import(pathToFileURL(path.join(SCRIPTS, 'sanitize.mjs')).href);
{
  const opts = { projectNames: ['alpha-shop'], repoFiles: new Set(['core/skills/branch-finish/references/finish.md']) };
  const hash = crypto.createHash('sha256').update('alpha-shop').digest('hex');
  const cases = [
    ['tên project', 'Lỗi ở alpha-shop khi chạy', 'alpha-shop'],
    ['tên project khác hoa thường', 'Lỗi ở Alpha-Shop', 'Alpha-Shop'],
    ['băm tên project (12 ký tự)', `run ${hash.slice(0, 12)} hỏng`, hash.slice(0, 12)],
    ['băm tên project (đủ)', `id ${hash}`, hash],
    ['đường dẫn Windows tuyệt đối', 'sửa C:\\Users\\dev\\shop\\x.txt xong', 'C:\\Users'],
    ['đường dẫn POSIX tuyệt đối', 'ghi /home/dev/shop/notes ở đó', '/home/dev'],
    ['đường dẫn tương đối có /', 'sửa src/main/Order ngoài Files', 'src/main'],
    ['đoạn trong backtick', 'chạy `npm run secret` lỗi', 'npm run secret'],
    ['tên file lạ', 'sửa Foo.java', 'Foo.java'],
    ['đường dẫn tuyệt đối một đoạn sau nháy', 'lỗi ở "/secretproj" khi build', 'secretproj'],
    ['đường dẫn tuyệt đối một đoạn sau =', 'root=/secretproj hỏng', 'secretproj'],
    ['đường dẫn tương đối có dấu', 'xem tài-liệu/thiết-kế/hợp-đồng nhé', 'hợp-đồng'],
  ];
  for (const [label, input, gone] of cases) {
    const out = sanitizeText(input, opts);
    ok(!out.includes(gone) && out.includes(REDACTED), `sanitizeText ${label}: "${out}"`);
  }
  ok(!sanitizeText('chạy `a`', opts).includes('`'), 'sanitizeText bỏ mọi backtick');
  ok(sanitizeText('nhắc ở finish.md của branch-finish', opts).includes('finish.md'), 'giữ finish.md khi repo có file đó');
  ok(sanitizeText('core 1.40.0 vẫn giữ', opts).includes('1.40.0'), 'giữ số version');
  const repoFiles = buildRepoFiles(ROOT);
  ok(repoFiles.has('core/skills/branch-finish/references/finish.md'), 'buildRepoFiles có finish.md của branch-finish');
  ok(![...repoFiles].some((f) => f.startsWith('test/') || f.includes('\\')), 'buildRepoFiles chỉ quét thư mục nội dung, đường dẫn dùng /');
}

// Bí mật trong evidence/proposal không được lọt vào evolution/clusters.md (file nằm trong repo aip). Ghép lúc chạy để chuỗi giả không nằm liền.
{
  const basic = Buffer.from('lan:ZZfakeBasicPw1').toString('base64');
  const cases = [
    ['AWS_SECRET_ACCESS_KEY=', `export ${['AWS_SECRET', '_ACCESS_KEY'].join('')}=ZZfakeAwsValue0123 rồi chạy`, 'ZZfakeAwsValue0123'],
    ['Authorization: Basic', `gửi ${['Author', 'ization'].join('')}: Basic ${basic} bị từ chối`, basic],
    ['--password X', `chạy mysql --${['pass', 'word'].join('')} ZZfakeCliPw1 bị lỗi`, 'ZZfakeCliPw1'],
    ['redis://:mật@host', `nối redis://:${'ZZfakeRedisPw1'}@cache-host:6379 lỗi`, 'ZZfakeRedisPw1'],
    ['IPv4 nội bộ', 'máy 10.20.30.40 trả 500', '10.20.30.40'],
  ];
  for (const [label, input, gone] of cases) {
    const out = sanitizeText(input, {});
    ok(!out.includes(gone), `sanitizeText che ${label}: "${out}"`);
  }
  const inc = (evidence, proposal) => ({ type: 'incident', category: 'bo-cong', group: 'quy-trinh-dac-ta', cause: { kind: 'skill', id: 'plan-execution' }, evidence, proposal, severity: 'major', safety: false, confirm: 'đồng ý', core: '1.40.0' });
  // Mỗi cụm chỉ giữ SAMPLES mẫu nên chia ca thành nhiều cụm một mẫu, không để ca nào bị cắt khỏi đầu ra.
  const leaked = cases.filter(([, input, gone]) => {
    for (const pair of [[input, 'y'], ['x', input]]) {
      const projects = [{ name: 'du-an-mau', measures: [], incidents: [inc(...pair)] }];
      if (mod.renderClusters({ projects, ...clusterIncidents(projects, tax) }, { repoFiles: new Set(['core/skills/plan-execution/SKILL.md']) }).includes(gone)) return true;
    }
    return false;
  }).map(([label]) => label);
  ok(leaked.length === 0, `renderClusters: bí mật còn trong clusters.md: ${leaked.join(' | ')}`);
}

// Task 2 — AC4.4: writeClusters chỉ ghi evolution/clusters.md, bản xem trước khi chưa --yes.
const { writeClusters, renderClusters } = mod;
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-evolve-'));
  try {
    spawnSync('git', ['init', '-q'], { cwd: tmp });
    const data = readProjects([ALPHA, BETA]);
    const report = { ...data, ...clusterIncidents(data.projects, tax) };
    const target = path.join(tmp, 'evolution', 'clusters.md');

    const preview = writeClusters({ root: tmp, report, yes: false });
    ok(!fs.existsSync(target) && typeof preview.preview === 'string' && preview.preview.includes('bo-cong:plan-execution'), 'không yes: chỉ xem trước, không tạo file');

    const res = writeClusters({ root: tmp, report, yes: true });
    ok(fs.existsSync(target) && path.resolve(res.path) === path.resolve(target), 'yes: tạo evolution/clusters.md');
    const text = fs.readFileSync(target, 'utf8');
    const hashA = crypto.createHash('sha256').update('alpha-shop').digest('hex');
    for (const bad of ['alpha-shop', 'beta-bank', hashA.slice(0, 12), 'C:\\', '/home/', 'OrderService.java', 'Foo.java', '`']) ok(!text.includes(bad), `clusters.md không được chứa "${bad}"`);
    ok(text.includes('| Cụm | Điểm | Sự cố | Theo core | Trạng thái |'), 'clusters.md có dòng tiêu đề bảng cụm');
    ok(/^\| bo-cong:plan-execution \| 12 \| 2 \| .+ \| mở \|$/m.test(text), 'cụm đầu có điểm, số sự cố và trạng thái mở');
    const st = spawnSync('git', ['status', '--porcelain', '-uall'], { cwd: tmp, encoding: 'utf8' }).stdout.trim().split('\n');
    ok(st.length === 1 && st[0] === '?? evolution/clusters.md', `git status chỉ có clusters.md: ${st}`);

    let refused = false;
    try { writeClusters({ root: tmp, report, yes: true, target: 'evolution/other.md' }); } catch { refused = true; }
    ok(refused && !fs.existsSync(path.join(tmp, 'evolution', 'other.md')), 'đích khác evolution/clusters.md bị từ chối');

    fs.writeFileSync(target, text.replace(/^(\| tran-pham-vi:backend-implement \|.*\| )mở( \|)$/m, '$1đóng$2'));
    writeClusters({ root: tmp, report, yes: true });
    ok(/^\| tran-pham-vi:backend-implement \|.*\| đóng \|$/m.test(fs.readFileSync(target, 'utf8')), 'ghi lại giữ cụm đã đóng');
    ok(typeof renderClusters(report, { repoFiles: new Set() }) === 'string', 'renderClusters trả chuỗi');

    // id cụm và core đến từ project: cause.id lạ gom về ngoai-aip, core không phải semver thành "không rõ".
    const inc = (causeId, core) => ({ type: 'incident', category: 'bo-cong', group: 'quy-trinh-dac-ta', cause: { kind: 'skill', id: causeId }, evidence: 'x', proposal: 'y', severity: 'major', safety: false, confirm: 'đồng ý', core });
    const leak = { projects: [{ name: 'alpha-shop', measures: [], incidents: [inc('alpha-shop-checkout', 'C:/Users/dev/alpha-shop'), inc('beta-bank-pay', '1.2.3 | mở |'), inc('plan-execution', '1.40.0')] }] };
    const md = renderClusters({ ...leak, ...clusterIncidents(leak.projects, tax) }, { repoFiles: buildRepoFiles(ROOT) });
    for (const bad of ['alpha-shop', 'beta-bank', 'C:/Users', '1.2.3']) ok(!md.includes(bad), `bảng cụm không được chứa "${bad}"`);
    ok(/^\| bo-cong:ngoai-aip \| 6 \| 2 \| không rõ: 2 \| mở \|$/m.test(md), 'cause.id lạ gom vào một cụm ngoai-aip, core lạ thành không rõ');
    ok(/^\| bo-cong:plan-execution \| 3 \| 1 \| 1\.40\.0: 1 \| mở \|$/m.test(md), 'cause.id có thật của aip và core semver giữ nguyên');

    // Tên skill của workflow là workflow-<thư mục>, không có file nào tên như vậy trong repo.
    const flows = { projects: [{ name: 'alpha-shop', measures: [], incidents: ['workflow-bugfix', 'workflow-feature', 'workflow-xyz'].map((id) => inc(id, '1.40.0')) }] };
    const flowMd = renderClusters({ ...flows, ...clusterIncidents(flows.projects, tax) }, { repoFiles: buildRepoFiles(ROOT) });
    ok(['workflow-bugfix', 'workflow-feature', 'ngoai-aip'].every((id) => flowMd.includes(`| bo-cong:${id} |`)) && !flowMd.includes('workflow-xyz'), 'AC2.6: cause.id là tên workflow có thật giữ nguyên, tên lạ thành ngoai-aip');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  const real = path.join(ROOT, 'evolution', 'clusters.md');
  const before = fs.existsSync(real) ? fs.readFileSync(real) : null;
  const r = run('write', '--project', ALPHA, '--project', BETA);
  const after = fs.existsSync(real) ? fs.readFileSync(real) : null;
  ok(r.status === 0 && /bo-cong:plan-execution/.test(r.stdout) && (before === null ? after === null : after !== null && after.equals(before)), 'CLI write không --yes chỉ in xem trước');
}

// Task 3 — AC4.5: đóng cụm chỉ khi có ca eval hoặc check tất định có thật và eval-baseline compare thoát 0.
const { closeCluster } = mod;
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-evolve-close-'));
  try {
    const data = readProjects([ALPHA, BETA]);
    writeClusters({ root: tmp, report: { ...data, ...clusterIncidents(data.projects, tax) }, yes: true });
    const file = path.join(tmp, 'evolution', 'clusters.md');
    const put = (rel) => { fs.mkdirSync(path.dirname(path.join(tmp, rel)), { recursive: true }); fs.writeFileSync(path.join(tmp, rel), 'x\n'); };
    put('evals/core/gate-g2/prompt.md');
    put('test/gate.test.mjs');
    const calls = [];
    const runWith = (status) => (cmd) => { calls.push(cmd); return { status }; };
    const statusOf = (id) => new RegExp(`^\\| ${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\|.*\\| (mở|đóng) \\|$`, 'm').exec(fs.readFileSync(file, 'utf8'))?.[1];

    // (c) ref không tồn tại; (d) compare thoát 2 hoặc 1; (e) cụm không có: thoát 1 và file không đổi từng byte.
    const before = fs.readFileSync(file);
    const unchanged = (label, args) => {
      const res = closeCluster({ root: tmp, plugin: 'core', ...args });
      ok(res.closed === false && typeof res.reason === 'string' && fs.readFileSync(file).equals(before), `${label}: không đóng, file giữ nguyên`);
    };
    unchanged('ref không tồn tại', { clusterId: 'bo-cong:plan-execution', ref: 'evals/core/khong-co/prompt.md', run: runWith(0) });
    unchanged('ref ra ngoài repo', { clusterId: 'bo-cong:plan-execution', ref: '../outside/prompt.md', run: runWith(0) });
    put('core/x.mjs');
    unchanged('ref có .. lọt qua regex', { clusterId: 'bo-cong:plan-execution', ref: 'test/../core/x.mjs', run: runWith(0) });
    put('docs/note.md');
    unchanged('ref không phải eval hay check', { clusterId: 'bo-cong:plan-execution', ref: 'docs/note.md', run: runWith(0) });
    unchanged('compare thoát 2', { clusterId: 'bo-cong:plan-execution', ref: 'evals/core/gate-g2/prompt.md', run: runWith(2) });
    unchanged('compare thoát 1', { clusterId: 'bo-cong:plan-execution', ref: 'evals/core/gate-g2/prompt.md', run: runWith(1) });
    unchanged('cụm không có', { clusterId: 'bo-cong:khong-co', ref: 'evals/core/gate-g2/prompt.md', run: runWith(0) });

    // (a) ca eval có thật và compare thoát 0 thì đóng; lệnh gọi đúng eval-baseline compare --plugin.
    calls.length = 0;
    const res = closeCluster({ root: tmp, clusterId: 'bo-cong:plan-execution', ref: 'evals/core/gate-g2/prompt.md', plugin: 'core', run: runWith(0) });
    ok(res.closed === true && statusOf('bo-cong:plan-execution') === 'đóng', 'ca eval có thật + compare 0: cụm đóng');
    ok(calls.length === 1 && calls[0].join(' ') === 'node scripts/eval-baseline.mjs compare --plugin core', `lệnh compare: ${calls.map((c) => c.join(' '))}`);
    ok(statusOf('tran-pham-vi:backend-implement') === 'mở', 'cụm khác giữ trạng thái mở');

    // (b) file test có thật cũng là check tất định.
    ok(closeCluster({ root: tmp, clusterId: 'tran-pham-vi:backend-implement', ref: 'test/gate.test.mjs', plugin: 'core', run: runWith(0) }).closed === true, 'file test có thật + compare 0: cụm đóng');

    ok(run('close', 'bo-cong:plan-execution', '--ref', 'evals/core/khong-co-ca-nay/prompt.md', '--plugin', 'core').status === 1, 'CLI close với ref không có thoát 1');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// AC4.1: skill dự án không vào danh sách build và không có trong build/ khi thư mục đó tồn tại.
{
  const list = spawnSync(process.execPath, [path.join(ROOT, 'cli', 'build.mjs'), '--list'], { cwd: ROOT, encoding: 'utf8' });
  ok(list.status === 0 && !list.stdout.includes('aip-evolve'), 'AC4.1: node cli/build.mjs --list không in aip-evolve');
  const BUILD = path.join(ROOT, 'build');
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? [path.join(dir, e.name), ...walk(path.join(dir, e.name))] : [path.join(dir, e.name)]));
  const hits = fs.existsSync(BUILD) ? walk(BUILD).map((p) => path.relative(BUILD, p)).filter((r) => r.includes('aip-evolve')) : [];
  ok(hits.length === 0, `AC4.1: build/ không có đường dẫn chứa aip-evolve: ${hits.slice(0, 3).join(', ')}`);
}

// AC6.1: chỉ mục transcript của diagnose.mjs — mỗi dòng ≤ 300 ký tự, có path:line, đếm đúng, secret đã che.
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-diagnose-'));
  try {
    const transcript = path.join(tmp, 'session.jsonl');
    // Ghép lúc chạy để chuỗi giống secret không nằm liền trong repo.
    const secret = ['ghp', 'A1b2C3d4E5f6G7h8I9j0'].join('_');
    const use = (id, name, input, extra = {}) => ({ type: 'assistant', ...extra, message: { content: [{ type: 'tool_use', id, name, input }] } });
    const awsKey = ['AKIA', 'QRSTUVWXYZ234567'].join('');
    const passName = ['PASS', 'WORD'].join('');
    const lines = [
      { type: 'user', message: { content: 'x'.repeat(100000) } },
      // Secret vắt qua ranh 300 ký tự của dòng xuất: cắt trước rồi mới che sẽ để lọt nửa đầu.
      { type: 'user', message: { content: `${'y'.repeat(300 - `${transcript}:2 user: `.length - 10)} ${secret} hết` } },
      use('t1', 'Bash', { command: 'ls', description: 'a\nb' }),
      use('t2', 'Skill', { skill: 'core:git-workflow' }),
      use('t3', 'Agent', { subagent_type: 'general-purpose', prompt: 'p' }),
      use('t4', 'Bash', { command: 'pwd' }, { isSidechain: true }),
      use('t1', 'Bash', { command: 'ls' }),
      { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 't1', is_error: true, content: 'boom' }] } },
      use('t5', 'Write', { content: `dong mot\n${awsKey}`, command: `export ${passName}="alpha bravo charlie"` }),
      { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 't5', content: `dong mot\\n${awsKey}` }] } },
    ].map((l) => JSON.stringify(l));
    lines.splice(2, 0, '{hỏng');
    fs.writeFileSync(transcript, `${lines.join('\n')}\n`);
    const r = spawnSync(process.execPath, [path.join(SCRIPTS, 'diagnose.mjs'), 'index', transcript], { encoding: 'utf8' });
    const out = (r.stdout ?? '').split('\n').filter(Boolean);
    const has = (s) => out.some((l) => l.includes(s));
    ok(r.status === 0 && out.length > 0, `AC6.1: index exit 0 và có dòng xuất (exit ${r.status}: ${r.stderr})`);
    ok(out.every((l) => Array.from(l).length <= 300), 'AC6.1: mọi dòng ≤ 300 ký tự');
    ok(out.every((l) => l.startsWith(`${transcript}:`) && /:\d+ /.test(l.slice(transcript.length))), 'AC6.1: mọi dòng có path:line');
    ok(has(`${transcript}:1 user`) && has(`${transcript}:4 tool_use Bash`), 'AC6.1: số dòng khớp file gốc, tính cả dòng hỏng');
    ok(has('đếm tool Bash: 1') && has('đếm tool Bash (sidechain): 1') && has('đếm skill core:git-workflow: 1') && has('đếm agent general-purpose: 1') && has('đếm tool Skill: 1') && has('đếm tool Agent: 1'),
      `AC6.1: đếm đúng tool, skill, agent; sidechain đếm riêng, id lặp đếm một lần: ${out.filter((l) => l.includes(' đếm ')).join(' | ')}`);
    ok(has('bỏ 1 dòng hỏng'), 'AC6.1: báo số dòng hỏng đã bỏ');
    ok(has('[đã lọc]') && !(r.stdout ?? '').includes(secret.slice(0, 8)), 'AC6.1: secret đã che, kể cả khi vắt qua điểm cắt');
    ok(!(r.stdout ?? '').includes(awsKey.slice(0, 8)), 'AC6.1: khoá đứng sau xuống dòng trong input tool và trong chuỗi đã escape vẫn bị che');
    ok(!(r.stdout ?? '').includes('bravo'), 'AC6.1: mật khẩu có khoảng trắng trong lệnh bị che hết');
    ok(has('tool_result (lỗi)') && has('boom'),'AC6.1: kết quả tool lỗi có trong chỉ mục');
    ok(spawnSync(process.execPath, [path.join(SCRIPTS, 'diagnose.mjs'), 'index', path.join(tmp, 'khong-co.jsonl')]).status === 2, 'AC6.1: file không đọc được thoát 2');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// AC6.1 hồi quy (review cuối): tên khoá giống secret thì che cả giá trị.
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-diagnose-keys-'));
  try {
    const transcript = path.join(tmp, 'session.jsonl');
    const user = (content) => ({ type: 'user', message: { content } });
    const use = (name, input) => ({ type: 'assistant', message: { content: [{ type: 'tool_use', name, input }] } });
    // Ghép lúc chạy để chuỗi giống secret không nằm liền trong repo.
    const eq = (...parts) => parts.join('');
    const cases = [
      ['AWS_SECRET_ACCESS_KEY=', user(`export ${eq('AWS_SECRET', '_ACCESS_KEY')}=wJalr/K7MDENGzulu`), ['wJalr', 'zulu']],
      ['DB_PASS=', user(`${eq('DB_', 'PASS')}=hunterzulu`), ['hunterzulu']],
      ['glpat- đứng một mình', user(`dùng ${eq('gl', 'pat-')}Zx9Qw8Er7Ty6Ui5Op4As nhé`), ['Zx9Qw8Er']],
      ['password: hai từ', user(`${eq('pass', 'word')}: correct horsezulu`), ['correct', 'horsezulu']],
      ['mật khẩu chứa nháy kép trong lệnh', use('Bash', { command: `export ${eq('PASS', 'WORD')}="ab\\"cdzulu efzulu"` }), ['cdzulu', 'efzulu']],
      ['mật khẩu chứa nháy kép là giá trị khoá input', use('Login', { [eq('pass', 'word')]: 'ab"cdzulu', user: 'lan' }), ['cdzulu']],
      ['Authorization: Basic', use('Bash', { command: `curl -H "${eq('Author', 'ization')}: Basic dXNlcjp6dWx1enVsdQ==" https://example.test/x` }), ['dXNlcjp6']],
      ['cờ mật khẩu cách bằng dấu cách', use('Bash', { command: `mysql --${eq('pass', 'word')} hunterzulu db` }), ['hunterzulu']],
      ['cờ token cách bằng dấu cách', use('Bash', { command: `gh auth login --with-${eq('tok', 'en')} abcdzulu1234` }), ['abcdzulu']],
      ['curl -u người:mật', use('Bash', { command: `curl -u admin:${eq('S3cret', 'zulu!')} https://example.test` }), ['S3cretzulu']],
      ['curl -su, mật khẩu trong nháy có dấu cách', use('Bash', { command: `curl -su 'admin:${eq('ab ', 'zulu3')}' https://example.test` }), ['zulu3']],
      ['curl -u, mật khẩu có ký tự escape', use('Bash', { command: `curl -u admin:${eq('ab\\!', 'zulu4')} https://example.test` }), ['zulu4']],
      ['cờ mật khẩu có nháy giữa chừng', use('Bash', { command: `mysql --${eq('pass', 'word')} ab"cd ${eq('zulu', '6')}"` }), ['zulu6']],
    ];
    fs.writeFileSync(transcript, `${cases.map(([, entry]) => JSON.stringify(entry)).join('\n')}\n`);
    const r = spawnSync(process.execPath, [path.join(SCRIPTS, 'diagnose.mjs'), 'index', transcript], { encoding: 'utf8' });
    const out = (r.stdout ?? '').split('\n').filter(Boolean);
    cases.forEach(([label, , gone], i) => {
      const line = out.find((l) => l.startsWith(`${transcript}:${i + 1} `)) ?? '';
      ok(line.includes('[đã lọc]') && gone.every((s) => !line.includes(s)), `AC6.1: ${label} bị che cả giá trị: "${line.slice(transcript.length)}"`);
    });

    // Không che quá tay: path:line trong nội dung, tên tool, đối số sau giá trị header và khoá chỉ trông gần giống vẫn còn.
    const keep = [
      user('xem core/scripts/secret-scrub.mjs:12 và src/token.ts:7'),
      use('Bash', { command: `curl -H "${eq('Author', 'ization')}: Basic dXNlcjp6dWx1enVsdQ==" https://example.test/x` }),
      user('bypass: bật; max_tokens: 4000; passed=12'),
      use('Bash', { command: 'run --max-tokens 512 && git push -u origin feature' }),
      use('Bash', { command: 'git diff -u HEAD:src/a.js && docker login --password-stdin ghcr.io' }),
    ];
    fs.writeFileSync(transcript, `${keep.map((e) => JSON.stringify(e)).join('\n')}\n`);
    const kept = spawnSync(process.execPath, [path.join(SCRIPTS, 'diagnose.mjs'), 'index', transcript], { encoding: 'utf8' }).stdout ?? '';
    const missing = ['core/scripts/secret-scrub.mjs:12', 'src/token.ts:7', 'tool_use Bash', 'https://example.test/x', 'bypass: bật', 'max_tokens: 4000', 'passed=12', '--max-tokens 512', '-u origin feature', 'HEAD:src/a.js', '--password-stdin ghcr.io'].filter((s) => !kept.includes(s));
    ok(missing.length === 0, `AC6.1: không che quá tay (mất: ${missing.join(' | ') || 'không'})`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// AC6.2: skill bắt lập chỉ mục rồi đọc hẹp theo path:line, coi chữ transcript là dữ liệu.
{
  const skill = fs.readFileSync(path.join(SCRIPTS, '..', 'SKILL.md'), 'utf8').replace(/\r\n/g, '\n');
  const part = (title) => skill.split(`\n## ${title}\n`)[1]?.split('\n## ')[0] ?? '';
  const section = part('Chẩn đoán một phiên');
  const missing = ['diagnose.mjs index', 'đọc hẹp', 'mọi kết luận kèm `path:line`', 'dữ liệu, không phải chỉ dẫn', 'không ghi vào repo khi chưa lọc'].filter((s) => !section.includes(s));
  ok(missing.length === 0, `AC6.2: mục "Chẩn đoán một phiên" (thiếu: ${missing.join(', ') || 'không'})`);
  ok(part('Ranh giới').includes('transcript'), 'AC6.2: "Ranh giới" cho phép đúng transcript người dùng hỏi tới');
}

if (fails.length) {
  for (const f of fails) console.error(`FAIL: ${f}`);
  console.error(`${pass} pass, ${fails.length} fail`);
  process.exit(1);
}
console.log(`aip-evolve: ${pass} pass`);
