// Pin: docs/requests/2026-12-07-request-closure-hygiene, part 01 — W25–W27 trong finish/docs-conventions, --minors, tách test container ở backend-testing.
// AC kiểm ở nơi khác: AC1.1–AC1.6 (35-artifact-templates.contract, status.test), AC2.1 (98-ledger-rulings.contract), AC6.4 (git diff, chạy một lần),
// AC7.x (60-versions.contract, npm test).

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8');
  const has = (t, ...needles) => needles.every((n) => t.includes(n));
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

  const peDir = ['core', 'skills', 'plan-execution'];
  const finish = read(...peDir, 'references', 'finish.md');
  const finalReview = read(...peDir, 'references', 'prompts', 'final-review.md');
  const atDir = ['core', 'skills', 'artifact-templates', 'references'];
  const template = read(...atDir, 'design.template.md');
  const conventions = read(...atDir, 'docs-conventions.md');

  const status = read('cli', 'lib', 'status.mjs');
  ok(!status.includes('HEAD:') && status.includes('inProgressMergedInto'), 'AC1.7: status.mjs dùng inProgressMergedInto, không tự nhúng HEAD:');

  ok(has(finish, 'Proposed', 'W25', 'W26'), 'AC1.8: finish.md nêu Proposed, W25, W26');
  ok(has(finish, 'Minor còn mở', '--minors'), 'AC2.2: finish.md nêu Minor còn mở và --minors');
  ok(template.includes('## Minor còn mở'), 'AC2.3: design.template.md có ## Minor còn mở');
  ok(has(finish, 'CLAUDE.md', 'project-knowledge'), 'AC3.1: finish.md nêu CLAUDE.md và project-knowledge');
  ok(has(finalReview, 'README', 'CLAUDE.md'), 'AC3.2: final-review.md nêu README và CLAUDE.md');

  const bt = read('plugins', 'backend', 'skills', 'backend-testing', 'SKILL.md');
  ok(bt.includes('không cần Docker')
    && bt.split('\n').filter((l) => /failsafe|integrationTest|pytest\.mark\.integration/.test(l)).length >= 3, 'AC4.1: backend-testing có "không cần Docker" và ≥ 3 dòng failsafe/integrationTest/marker');
  ok(bt.split('\n').filter((l) => l.startsWith('| T6 |')).length === 1, 'AC4.2: bảng gate backend-testing có đúng một hàng T6');
  const dims = read('plugins', 'backend', 'skills', 'backend-code-review', 'references', 'review-dimensions.md');
  ok(has(dims, 'Testcontainers', 'ngoài diff'), 'AC4.3: review-dimensions.md nêu Testcontainers và ngoài diff');

  ok(has(finish, '.aip/runs/<request>/') && has(conventions, '.aip/runs/<request>/'), 'AC6.3: finish.md và docs-conventions.md nêu .aip/runs/<request>/');
  const stray = walk(path.join(REPO_ROOT, ...peDir))
    .filter((f) => /docs\/requests\/<[^>]*>\/(trial|turn|task-)/.test(fs.readFileSync(f, 'utf8')));
  ok(stray.length === 0, `AC6.3: core/skills/plan-execution không dẫn file làm việc trong docs/requests (${stray.map((f) => path.relative(REPO_ROOT, f)).join(', ')})`);

  // Part 02: aip status --review.
  const skill = read('core', 'skills', 'aip-status', 'SKILL.md');
  const descLine = skill.split(/\r?\n/).find((l) => l.startsWith('description:')) || 'description: ""';
  const desc = JSON.parse(descLine.slice('description:'.length).trim());
  const triggers = ['AI đã làm gì', 'tổng quan request', 'review việc đã xong', 'cần tôi xử lý gì'];
  ok(desc.length <= 450 && triggers.every((t) => desc.includes(t)) && desc.includes('Không dùng khi cần làm tiếp plan → plan-execution') && skill.includes('status --review'),
    'AC5.9: description aip-status ≤ 450 ký tự, đủ bốn trigger, dẫn plan-execution; thân nêu status --review');

  const routing = JSON.parse(read('test', 'routing', 'aip-status.json'));
  ok(routing.positive.length >= 4 + 2 && routing.negative.length >= 3, 'AC5.10: routing aip-status có ≥ 2 prompt positive thêm, negative không giảm');

  const help = (await import('node:child_process')).spawnSync(process.execPath, [path.join(REPO_ROOT, 'cli', 'index.mjs'), '--help'], { encoding: 'utf8' });
  ok(help.status === 0 && help.stdout.includes('--review') && read('README.md').includes('--review') && read('README_VI.md').includes('--review'), 'AC5.11: aip --help và hai README nêu --review');
}
