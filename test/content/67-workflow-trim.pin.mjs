// Pin request 2026-12-17-workflow-trim-from-real-run: cỡ Nhỏ theo diff cho BE/FE-INT, cụm gom, task review dạng ngắn,
// nguyên tắc cỡ task ở plan-writing và ADR-0005. Chỉ pin token và câu ngắn, để sửa văn phong không làm pin đỏ.
import { spawnSync } from 'node:child_process';

import { taskLoopText } from '../task-loop-text.mjs';

export default async function run({ ok, ctx }) {
  const { fs, path, os, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8').replace(/\r\n/g, '\n');
  const sec = (text, title) => {
    const i = text.indexOf(`\n## ${title}\n`);
    if (i < 0) return '';
    const j = text.indexOf('\n## ', i + 4);
    return text.slice(i, j < 0 ? undefined : j);
  };
  const line = (text, prefix) => text.split('\n').find((l) => l.startsWith(prefix)) ?? '';
  const has = (text, tokens) => tokens.every((t) => text.includes(t));
  // Văn bản hard-wrap: gộp khoảng trắng để một lần xuống dòng giữa hai từ của token không làm pin đỏ.
  const flat = (s) => s.replace(/\s+/g, ' ');

  const loop = taskLoopText();
  const size = sec(loop, 'Cỡ task và review từng task');
  const gom = flat(sec(loop, 'Gom task nhỏ'));
  const refSize = flat(read('core', 'skills', 'plan-execution', 'references', 'task-size.md'));

  // AC1.1–AC1.2: dòng Nhỏ theo diff, dòng Nhỏ cũ giữ nguyên, dòng Lớn
  const diffLine = line(size, '- **Nhỏ theo diff**');
  ok(has(diffLine, ['`BE`', '`FE-INT`', 'TDD hiệu lực `không`', '3 file', '80 dòng']), 'AC1.1: task-loop có dòng "Nhỏ theo diff" nêu BE/FE-INT, TDD không, 3 file, 80 dòng');
  const smallLine = line(size, '- **Nhỏ**');
  ok(has(smallLine, ['`FE-UI`', '`TOOLING`', '`DOCS`', '5 file']), 'AC1.1: dòng "Nhỏ" của FE-UI/TOOLING/DOCS (5 file) giữ nguyên');
  const largeLine = line(size, '- **Lớn**');
  ok(has(largeLine, ['`BE`', '`DB`', '`CT`', '`FE-INT`', '`E2E`', 'Nhỏ theo diff', '`**TDD:** có`']) && !largeLine.includes('`DOCS`'),
    'AC1.2: dòng "Lớn" vẫn có BE, DB, CT, FE-INT, E2E, TDD có; BE/FE-INT ngoài Nhỏ theo diff; không có DOCS');
  ok(!size.includes('cả cụm tính là Lớn nếu có một task Lớn'), 'AC2.3: mục cỡ task không còn câu cụm có task Lớn thì cả cụm là Lớn');

  // AC1.3–AC1.5, AC1.8: đối chiếu sau commit
  const verifyAt = loop.indexOf('**Đối chiếu sau commit.**');
  ok(verifyAt >= 0 && loop.indexOf('## Gom task nhỏ') > verifyAt, 'AC1.3: task-loop có đoạn "**Đối chiếu sau commit.**" đứng trước mục Gom task nhỏ');
  const verify = flat(loop.slice(verifyAt, loop.indexOf('## Gom task nhỏ')));
  ok(has(verify, ['git diff --numstat', '80', 'nhị phân']), 'AC1.3: task-loop mục đối chiếu sau commit nêu git diff --numstat, ngưỡng 80, file nhị phân');
  ok(has(refSize, ['git diff --numstat <BASE>..HEAD', 'file production', 'Task <n>: start', 'nhị phân', '`-`', '3 file']), 'AC1.8: task-size nêu git diff --numstat <BASE>..HEAD, file production, BASE từ Task <n>: start, nhị phân');
  ok(/^\| [^\n|]*`BE`[^\n|]*`FE-INT`[^\n|]*\|[^\n]*3 file/m.test(read('core', 'skills', 'plan-execution', 'references', 'task-size.md')), 'AC1.8: bảng điều kiện của task-size có hàng nhóm BE/FE-INT (3 file production)');
  ok(refSize.includes('45 + 35 = 80') && refSize.includes('giữ cỡ Nhỏ'), 'AC1.3: task-size có ví dụ 45 + 35 = 80 (không vượt ngưỡng, giữ cỡ Nhỏ, ghi review cuối — cỡ nhỏ)');
  ok(has(refSize, ['46 + 35 = 81', 'nâng lên Lớn', 'review thường ngay']), 'AC1.4: task-size có ví dụ 46 + 35 = 81 (vượt 80, nâng lên Lớn, giao review thường ngay)');
  ok(has(refSize, ['ngoài `**Files:**`', 'đường dẫn nhạy cảm', 'nhị phân', 'nâng lên Lớn']), 'AC1.5: task-size nêu file ngoài **Files:**, đường dẫn nhạy cảm hoặc file nhị phân thì nâng lên Lớn');

  // AC1.6: khoá Review từng task
  const everyLine = line(size, '- **`mọi task`**');
  ok(has(everyLine, ['không có cỡ Nhỏ', 'Nhỏ theo diff', 'không gom']), 'AC1.6: khoá "mọi task" không có cỡ Nhỏ (kể cả Nhỏ theo diff) và không gom cụm');
  const lastLine = line(size, '- **`chỉ cuối`**');
  ok(has(lastLine, ['ngưỡng 80', '`**Files:**`']), 'AC1.6: khoá "chỉ cuối" giữ nghĩa cũ, không áp ngưỡng 80 dòng, đối chiếu chỉ kiểm Files và đường dẫn nhạy cảm');

  // AC1.7: SKILL.md và workflow feature
  const skillRow = line(read('core', 'skills', 'plan-execution', 'SKILL.md'), '| "Task nhỏ, bỏ review cho nhanh"');
  ok(has(skillRow, ['"Cỡ task và review từng task"', '`BE`', '`FE-INT`', '3 file', '80 dòng']) && !skillRow.includes('`DOCS`') && !skillRow.includes('`BE`, `DB`, `CT`, `FE-INT`, `E2E`'),
    'AC1.7: hàng "Task nhỏ, bỏ review cho nhanh" của SKILL.md nêu nhóm BE/FE-INT theo diff (3 file, 80 dòng), không DOCS, không còn câu BE/FE-INT luôn review');
  const featureLoop = read('workflows', 'feature', 'references', 'task-loop.md');
  const featureSmall = featureLoop.split('\n').find((l) => l.includes('Task cỡ Nhỏ (mục "Cỡ task và review từng task"')) ?? '';
  ok(has(featureSmall, ['`BE`/`FE-INT`', '3 file', '80 dòng']), 'AC1.7: workflows/feature/references/task-loop.md nêu nhóm BE/FE-INT theo diff (3 file, 80 dòng)');

  // AC2.1–AC2.5: cụm gom
  ok(has(gom, ['cùng part', 'cùng `Kind`', 'cùng tầng', 'TDD hiệu lực `không`', '150 dòng', 'không thuộc sàn']), 'AC2.1: "Gom task nhỏ" nêu điều kiện cụm (cùng part, Kind, tầng, TDD không, không thuộc sàn, ≤ 150 dòng)');
  ok(gom.includes('một dòng `Task <n>: complete`'), 'AC2.1: cụm vẫn ghi một dòng Task <n>: complete cho từng task');
  ok(has(gom, ['đóng cụm', 'vượt 150', 'review ngay']), 'AC2.2: cụm đóng khi tổng đo sau commit vượt 150 và review ngay đơn vị đã có');
  ok(has(gom, ['TDD hiệu lực `có`', 'đường dẫn nhạy cảm', 'không vào cụm']) && !gom.includes('cụm có một task Lớn'), 'AC2.3: task TDD có hoặc nhạy cảm không vào cụm; không còn câu cụm có task Lớn review như đơn vị');
  ok(has(gom, ['khác part', 'lớp kiến trúc']), 'AC2.4: task khác part, Kind hoặc tầng bắt đầu cụm mới; tầng là lớp kiến trúc');
  ok(has(gom.toLowerCase(), ['toàn task nhỏ', 'bỏ review cụm', 'review cuối — cỡ nhỏ']), 'AC2.5: cụm toàn task Nhỏ bỏ review cụm, mỗi task ghi review cuối — cỡ nhỏ');

  // AC3.1–AC3.4: task review dạng ngắn
  const tr = flat(read('core', 'skills', 'plan-execution', 'references', 'prompts', 'task-review.md'));
  ok(has(tr, ['dạng ngắn', '4.000', '`ac_walkthrough`', '`commands_run`', 'trong phạm vi', '"Nhận review"']), 'AC3.1: task-review nêu dạng ngắn (trần 4.000 ký tự, không ac_walkthrough/commands_run) khi không finding trong phạm vi');
  ok(has(tr, ['dạng đầy đủ', 'không áp trần', '`location`', '`evidence`']), 'AC3.2: có finding trong phạm vi hoặc spec_verdict khác compliant thì dạng đầy đủ, không áp trần 4.000');
  ok(has(tr, ['`git diff`', '`git show`', 'không chạy lại']), 'AC3.3: task-review cấm chạy lại git diff và git show khi package đã có diff');
  const sample = tr.match(/`(agent_result: \{[^`\n]*\})`/)?.[1] ?? '';
  ok(sample.includes('spec_verdict: compliant') && sample.includes('findings: []'), 'AC3.4: task-review có khối mẫu dạng ngắn trên một dòng (agent_result: { … })');
  if (sample) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'workflow-trim-'));
    try {
      const w = (name, body) => { const f = path.join(dir, name); fs.writeFileSync(f, body); return f; };
      const rc = path.join(REPO_ROOT, 'core', 'skills', 'plan-execution', 'scripts', 'result-check.mjs');
      const check = (file, impl) => {
        const r = spawnSync(process.execPath, [rc, file, '--role', 'task-review', '--implementer-report', impl], { encoding: 'utf8' });
        let json = null;
        try { json = JSON.parse(r.stdout); } catch { /* exit 2 không in JSON */ }
        return { code: r.status, violations: json?.violations ?? null };
      };
      const none = w('impl0.md', ['agent_result:', '  status: completed', '  summary: "x"', '  assumptions: []', ''].join('\n'));
      const two = w('impl2.md', ['agent_result:', '  status: completed', '  summary: "x"', '  assumptions:',
        '    - { assumption: a, basis: b, if_wrong: c }', '    - { assumption: d, basis: e, if_wrong: f }', ''].join('\n'));
      const review = (n) => sample.replace(/\s*\}$/, `, assumption_review: [${Array.from({ length: n }, (_, i) => `{ assumption: a${i}, verdict: holds, evidence: e }`).join(', ')}] }`);
      const a = check(w('s0.md', sample), none);
      ok(a.code === 0 && a.violations?.length === 0, 'AC3.4: mẫu ngắn không assumption_review đạt result-check khi implementer có assumptions: []');
      const b = check(w('s2.md', review(2)), two);
      ok(b.code === 0 && b.violations?.length === 0, 'AC3.4: mẫu ngắn có 2 mục assumption_review đạt khi implementer có 2 giả định');
      const c = check(w('s1.md', sample), two);
      ok(c.code === 1 && c.violations?.some((v) => v.rule === 'assumption-review-count'), 'AC3.4: số mục assumption_review lệch số giả định vẫn bị assumption-review-count');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }

  // AC4.1: nguyên tắc cỡ task tối thiểu ở plan-writing
  const planStructure = read('plugins', 'engineering', 'skills', 'engineering-plan-writing', 'references', 'plan-structure.md');
  const mịn = flat(sec(planStructure, 'Độ mịn task'));
  ok(has(mịn, ['`BE`/`FE-INT`', 'cùng tầng', '70 dòng', '30 phút', '5 file']), 'AC4.1: plan-structure mục "Độ mịn task" nêu gộp BE/FE-INT liền kề cùng tầng dưới ~70 dòng, trần 30 phút và 5 file');
  ok(read('plugins', 'engineering', 'skills', 'engineering-plan-writing', 'SKILL.md').includes('"Độ mịn task"'), 'AC4.1: SKILL.md của engineering-plan-writing trỏ mục "Độ mịn task"');

  // AC5.1–AC5.2: ADR-0005
  const adr = read('docs', 'decisions', '0005-small-task-skips-per-task-review.md');
  const i15 = adr.indexOf('## Cập nhật 2026-12-15');
  const i17 = adr.indexOf('## Cập nhật 2026-12-17');
  ok(i15 >= 0 && i17 > i15, 'AC5.1: ADR-0005 có mục Cập nhật 2026-12-17 sau mục Cập nhật 2026-12-15');
  ok(/^- Trạng thái: Accepted/m.test(adr), 'AC5.1: ADR-0005 vẫn Accepted');
  const upd = i17 >= 0 ? flat(adr.slice(i17)) : '';
  ok(has(upd, ['`BE`', '`FE-INT`', '3 file', '80', '`DB`', '`CT`', '`E2E`']), 'AC5.1: mục mới nêu nới Nhỏ theo diff cho BE/FE-INT (3 file, 80 dòng), DB/CT/E2E vẫn Lớn');
  ok(has(upd, ['80', '150', '[Unverified]', 'review cuối', 'đối chiếu sau commit']), 'AC5.2: mục mới gắn [Unverified] cho ngưỡng 80 và 150 và nêu hệ quả lỗi chỉ bị bắt ở review cuối cùng cách giảm');

  // AC3.5, AC7.1: các file request này không đổi vẫn còn nguyên tên cốt lõi mà dạng ngắn và bố cục sau token-diet dựa vào
  const exists = (...p) => fs.existsSync(path.join(REPO_ROOT, ...p));
  ok(exists('core', 'skills', 'plan-execution', 'scripts', 'result-check.mjs') && exists('core', 'principles', 'workflow-output-contract.md')
    && exists('plugins', 'backend', 'agents', 'backend-reviewer.md') && exists('plugins', 'frontend', 'agents', 'frontend-reviewer.md')
    && read('core', 'skills', 'plan-execution', 'scripts', 'result-check.mjs').includes('assumption-review-count')
    && read('core', 'principles', 'workflow-output-contract.md').includes('Khoá bỏ được'),
  'AC3.5: bốn file result-check.mjs, workflow-output-contract.md, backend-reviewer.md, frontend-reviewer.md còn đó và giữ assumption-review-count, "Khoá bỏ được"');
  ok(['task-loop.md', 'task-loop-review.md', 'task-loop-parts.md', 'task-loop-ledger.md'].every((f) => exists('core', 'skills', 'plan-execution', 'references', f)),
    'AC7.1: bố cục sau token-diet còn nguyên: task-loop.md, task-loop-review.md, task-loop-parts.md, task-loop-ledger.md cùng có');

  // AC6.1: mỗi AC trong phạm vi pin có ca đặt tên bằng ID; AC1.6 có hai ca
  const src = fs.readFileSync(path.join(REPO_ROOT, 'test', 'content', '67-workflow-trim.pin.mjs'), 'utf8');
  const named = [...src.matchAll(/'(AC\d+\.\d+): /g)].map((m) => m[1]);
  const wanted = [...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `AC1.${n}`), ...[1, 2, 3, 4, 5].map((n) => `AC2.${n}`),
    ...[1, 2, 3, 4].map((n) => `AC3.${n}`), 'AC4.1', 'AC5.1', 'AC5.2'];
  const missing = wanted.filter((id) => !named.includes(id));
  ok(missing.length === 0 && named.filter((id) => id === 'AC1.6').length >= 2, `AC6.1: pin có ca đặt tên theo từng AC1.1–AC5.2 (AC1.6 hai ca)${missing.length ? `; thiếu ${missing.join(', ')}` : ''}`);

  // AC6.3: version trong lock khớp manifest của ba nơi đổi nội dung
  const lock = JSON.parse(read('plugins', '_versions.lock.json'));
  const manifests = { core: ['core', '.manifest.json'], engineering: ['plugins', 'engineering', '.manifest.json'], workflows: ['workflows', '.manifest.json'] };
  const drift = Object.entries(manifests).filter(([id, p]) => lock[id]?.version !== JSON.parse(read(...p)).version).map(([id]) => id);
  ok(drift.length === 0, `AC6.3: version trong plugins/_versions.lock.json khớp manifest của core, engineering, workflows${drift.length ? `; lệch ${drift.join(', ')}` : ''}`);

  // AC6.5: file của request và file nội dung đổi không chứa đường dẫn ổ đĩa (regex dựng từ hai mảnh để dòng của pin không tự khớp)
  const reqDir = ['docs', 'requests', '2026-12-17-workflow-trim-from-real-run'];
  const touched = [
    ...fs.readdirSync(path.join(REPO_ROOT, ...reqDir)).filter((f) => f.endsWith('.md')).map((f) => [...reqDir, f]),
    ['core', 'skills', 'plan-execution', 'references', 'task-loop.md'], ['core', 'skills', 'plan-execution', 'references', 'task-size.md'],
    ['core', 'skills', 'plan-execution', 'references', 'prompts', 'task-review.md'], ['core', 'skills', 'plan-execution', 'SKILL.md'],
    ['plugins', 'engineering', 'skills', 'engineering-plan-writing', 'references', 'plan-structure.md'],
    ['plugins', 'engineering', 'skills', 'engineering-plan-writing', 'SKILL.md'],
    ['workflows', 'feature', 'references', 'task-loop.md'], ['docs', 'decisions', '0005-small-task-skips-per-task-review.md'],
  ];
  const drive = new RegExp('[A-Za-z]:' + '[\\\\/]');
  const leaks = touched.filter((p) => read(...p).split('\n').some((l) => drive.test(l))).map((p) => p.join('/'));
  ok(leaks.length === 0, `AC6.5: file của request và file nội dung đổi không có đường dẫn tuyệt đối ổ đĩa${leaks.length ? `; thấy ở ${leaks.join(', ')}` : ''}`);

  // AC6.4: check-request không in cảnh báo cho request này (W7 tắt khi pin nhắc đủ ID, nên đặt sau các ca trên)
  const cr = spawnSync(process.execPath, [path.join(REPO_ROOT, 'core', 'skills', 'artifact-templates', 'scripts', 'check-request.mjs'), path.join(REPO_ROOT, ...reqDir)], { encoding: 'utf8' });
  ok(cr.status === 0 && !/^WARN/m.test(cr.stdout), `AC6.4: check-request.mjs chạy trên thư mục request exit 0 và không in cảnh báo${/^WARN/m.test(cr.stdout) ? `; ${cr.stdout.trim()}` : ''}`);
}
