// Pin: docs/requests/2026-12-22-branch-finish-superpowers-followups part 03 — giảm thao tác của plan-execution.
import os from 'node:os';
import { execFileSync } from 'node:child_process';

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (rel) => fs.readFileSync(path.join(REPO_ROOT, ...rel.split('/')), 'utf8').replace(/\r\n/g, '\n');

  // AC3.1: step của task đòi full suite hoặc đúng lệnh toàn project thì W32.
  {
    const script = path.join(REPO_ROOT, 'core', 'skills', 'artifact-templates', 'scripts', 'check-request.mjs');
    const { checkRequest } = await import(new URL('../../core/skills/artifact-templates/scripts/check-request.mjs', import.meta.url).href);
    const plan = (step) => `## Global Constraints\n- full suite chạy một lần ở cuối.\n\n### Task 1: x\nMô tả nhắc full suite.\n**Kind:** BE\n\n- [ ] **Step 1:** ${step}\n`;
    const w32 = (step, suiteCommands = ['npm test']) => checkRequest({ 'plan.md': plan(step) }, { suiteCommands }).filter((w) => w.code === 'W32');
    const hits = ['Chạy full suite → xanh.', 'Chạy `npm test` → xanh.', 'Chạy lại\n  Full suite.'];
    const missed = hits.filter((s) => w32(s).length !== 1);
    ok(missed.length === 0 && w32(hits[0])[0]?.line === 8, `AC3.1: full suite hay lệnh toàn project trong step → W32 nêu dòng step (sót: ${missed.join(' | ') || 'không'})`);
    const quiet = ['Chạy `npm test -- foo`.', 'Chạy `npm test:unit`.', 'Không chạy full suite, chỉ `node x`.', 'Không chạy lại `npm test`.'];
    const noisy = quiet.filter((s) => w32(s).length !== 0);
    ok(noisy.length === 0, `AC3.1: lệnh hẹp và câu phủ định không bị W32; chữ full suite ngoài step cũng không (lệch: ${noisy.join(' | ') || 'không'})`);
    ok(w32('Chạy `npm test`.', []).length === 0 && w32('Chạy full suite.', []).length === 1, 'AC3.1: thiếu quality-bar thì chỉ xét cụm "full suite"');

    // W32 chỉ tính lệnh test: lệnh toàn project không chạy test thì không cảnh báo.
    const flagged = (cmd) => w32(`Chạy \`${cmd}\`.`, [cmd]).length;
    const notTests = ['npm run build', 'npm run lint', 'npm run typecheck', 'npm run lint -- test/', 'eslint src test', 'tsc -p tsconfig.test.json', 'mvn compile', 'mvn package -DskipTests', 'gradle build -x test'].filter((c) => flagged(c) !== 0);
    ok(notTests.length === 0, `AC3.1: lệnh không chạy test không bị W32 (lệch: ${notTests.join(' | ') || 'không'})`);
    const tests = ['npm test', 'npm run test:unit', 'pytest', 'python -m pytest -q', 'mvn test', './mvnw -q verify', 'gradle test', './gradlew build', 'npx jest', 'vitest run', 'go test ./...', 'node test/validate.mjs', 'npm run build && npm test'].filter((c) => flagged(c) !== 1);
    ok(tests.length === 0, `AC3.1: lệnh test toàn project vẫn bị W32 (sót: ${tests.join(' | ') || 'không'})`);
    ok(w32('Chạy `npm run build` rồi `npm test`.', ['npm run build', 'npm test']).length === 1, 'AC3.1: lệnh test đứng cùng dòng với build vẫn bị W32');

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-w32-'));
    try {
      const req = path.join(tmp, 'docs', 'requests', '2026-12-23-x');
      for (const d of [path.join(tmp, '.git'), path.join(tmp, 'project-knowledge'), req]) fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(tmp, 'project-knowledge', 'quality-bar.md'),
        '## Lệnh kiểm\n\n| Lệnh | Ngưỡng | Owner | Phạm vi |\n|---|---|---|---|\n| `make test` | exit 0 | a |  |\n| `make test-be` | exit 0 | a | be |\n');
      fs.writeFileSync(path.join(req, 'plan.md'), '### Task 1: x\n**Kind:** BE\n\n- [ ] **Step 1:** `make test`\n- [ ] **Step 2:** `make test-be`\n');
      const out = execFileSync(process.execPath, [script, req], { encoding: 'utf8' });
      ok(/plan\.md:4 \[W32\]/.test(out) && !/plan\.md:5 \[W32\]/.test(out), 'AC3.1: check-request đọc lệnh toàn project từ quality-bar.md, bỏ dòng phạm vi hẹp');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    ok(/[Ss]tep của task chỉ chạy test hẹp/.test(read('plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md')),
      'AC3.1: plan-structure.md ghi step của task chỉ chạy test hẹp');
  }

  // AC3.2: request nhiều repo không gọi lại reviewer cho repo đã soát đủ; auditor và package không nhân đôi.
  {
    const multi = read('core/skills/plan-execution/references/prompts/final-review.md').split('\n').find((l) => l.startsWith('Request nhiều repo')) ?? '';
    ok(/chỉ có 1 task[^.]*task review[^.]*sạch[^.]*không có commit[^.]*không gọi lại reviewer/.test(multi), 'AC3.2: repo 1 task đã qua task review sạch, không commit sau đó thì không gọi lại reviewer');
    ok(/Auditor[^.]*đúng một lần cho cả request/.test(multi), 'AC3.2: auditor gọi đúng một lần cho cả request');
    const base = read('core/skills/plan-execution/references/self-review.md').split('\n').find((l) => l.startsWith('Mốc so sánh')) ?? '';
    ok(/lượt quét đọc[^.]*package của review cuối/.test(base), 'AC3.2: lượt quét đọc cùng file package của review cuối');
  }

  // AC3.3: tự soát plan bắt thiếu môi trường test trước khi chạy; Ruling người dùng đã chốt không bị hỏi lại.
  {
    const dir = 'plugins/engineering/skills/engineering-plan-writing';
    const item = read(`${dir}/references/self-review.md`).split('\n7. ')[1]?.split('\nSau 7 mục')[0] ?? '';
    ok(['`- Test:`', 'môi trường', 'thư viện test'].every((s) => item.includes(s)), 'AC3.3: tự soát plan có mục kiểm môi trường và thư viện test cho task có - Test:');
    ok([`${dir}/SKILL.md`, 'workflows/feature/references/plan-step.md'].every((f) => !read(f).includes('6 mục') && read(f).includes('7 mục')), 'AC3.3: nơi gọi tự soát ghi đúng 7 mục');
    const step2 = (read('core/skills/plan-execution/references/prompts/final-review.md').split('\n2. Xét từng Ruling')[1]?.split('\n3. ')[0] ?? '').replace(/\s+/g, ' ');
    ok(/người dùng chốt[^.]*đã quyết[^.]*không gắn lại nhãn cần người dùng quyết/.test(step2), 'AC3.3: Ruling "người dùng chốt" được coi là đã quyết');
  }
}
