// AC2.9, AC2.5 (request 2026-12-28): check-backfill.mjs thay khối bash bước 5 của engineering-spec-backfill.
export default async function run({ ok, ctx }) {
  const { fs, path, os, execFileSync, PLUGINS_DIR, REPO_ROOT } = ctx;
  const skillDir = path.join(PLUGINS_DIR, 'engineering', 'skills', 'engineering-spec-backfill');
  const script = path.join(skillDir, 'scripts', 'check-backfill.mjs');
  const checkRequest = path.join(REPO_ROOT, 'core', 'skills', 'artifact-templates', 'scripts', 'check-request.mjs');

  const outer = fs.mkdtempSync(path.join(os.tmpdir(), 'check backfill '));
  const root = path.join(outer, 'repo');
  const tmp = path.join(outer, 'tmp');
  const write = (rel, text) => {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text);
  };
  const git = (...a) => execFileSync('git', ['-C', root, ...a], { stdio: 'pipe' });
  const spec = (reqs) => [
    '# Spec: billing', '', 'Cập nhật: 2026-01-05', '', '## Mục đích', '', 'Tính tiền.', '', '## Phạm vi', '',
    '- Gồm: hoá đơn', '- Không gồm: kho', '', '## Yêu cầu', '', ...reqs, '', '## Lịch sử', '',
    '| Ngày | Request | ID | Thêm/đổi/bỏ |', '|---|---|---|---|', '| 2026-01-05 | backfill 2026-01-05 | billing/R1 | thêm |', '',
  ].join('\n');
  const R1 = '- **billing/R1** — Hoá đơn quá hạn được đánh dấu. Nguồn: `src/a.js:3` (test "marks overdue")';
  const R2 = '- **billing/R2** — Hoàn tiền không vượt số đã thu. Nguồn: [refund](../../requests/2026-01-02-refund/design.md)';
  const design = (status) => `# Refund\n\n- Trạng thái: ${status}\n`;
  const exec = (args) => {
    try {
      return { code: 0, out: execFileSync(process.execPath, [script, ...args], { stdio: 'pipe', encoding: 'utf8' }) };
    } catch (e) {
      return { code: e.status, out: `${e.stdout}${e.stderr}` };
    }
  };
  const base = ['--root', root, '--tmp', tmp, '--check-request', checkRequest];
  const reset = () => {
    write('docs/specs/billing/spec.md', spec([R1, R2]));
    write('docs/requests/2026-01-02-refund/design.md', design('merged'));
  };

  try {
    write('src/a.js', 'l1\nl2\nl3\nl4\nl5\n');
    write('docs/requests/2026-01-02-refund/design.md', design('merged'));
    git('init', '-q');
    git('config', 'user.email', 'a@b.c');
    git('config', 'user.name', 'a');
    git('config', 'core.autocrlf', 'false');
    git('add', '-A');
    git('commit', '-q', '-m', 'init');

    const cases = [
      { name: 'spec hợp lệ', setup: () => {}, code: 0 },
      { name: 'spec CRLF hợp lệ', setup: () => write('docs/specs/billing/spec.md', spec([R1, R2]).replace(/\n/g, '\r\n')), code: 0 },
      { name: 'R thiếu Nguồn', setup: () => write('docs/specs/billing/spec.md', spec([R1, '- **billing/R2** — Không có nguồn.'])), code: 1, tag: 'c' },
      { name: 'Nguồn sai dạng', setup: () => write('docs/specs/billing/spec.md', spec([R1, '- **billing/R2** — x. Nguồn: `src/a.js:1`'])), code: 1, tag: 'c' },
      { name: 'request nguồn chưa merged', setup: () => write('docs/requests/2026-01-02-refund/design.md', design('in-progress')), code: 1, tag: 'c', alsoDirty: true },
      { name: 'trích dẫn hỏng', setup: () => write('docs/specs/billing/spec.md', spec([R1.replace('a.js:3', 'a.js:99'), R2])), code: 1, tag: 'a' },
      { name: 'trùng ID', setup: () => write('docs/specs/billing/spec.md', spec([R1, R2.replace('billing/R2', 'billing/R1')])), code: 1, tag: 'b' },
      { name: 'file đổi ngoài docs/specs', setup: () => write('src/b.js', 'x\n'), code: 1, tag: 'd', cleanup: 'src/b.js' },
    ];
    for (const c of cases) {
      reset();
      c.setup();
      const r = exec([...base, 'billing']);
      const tags = new Set([...r.out.matchAll(/^\[([a-d])\]/gm)].map((m) => m[1]));
      // Đổi design.md của request cũng là thay đổi ngoài docs/specs, nên ca đó báo thêm [d].
      const want = c.tag ? (c.alsoDirty ? [c.tag, 'd'] : [c.tag]) : [];
      ok(r.code === c.code && [...tags].sort().join() === want.sort().join(), `AC2.9: check-backfill — ${c.name} (exit ${r.code}, nhóm ${[...tags].join() || 'không'})`);
      if (c.cleanup) fs.rmSync(path.join(root, c.cleanup));
    }
    ok(!fs.existsSync(tmp) || fs.readdirSync(tmp).length === 0, 'AC2.9: thư mục tạm được dọn sau khi chạy');

    reset();
    const usage = [
      { name: 'thiếu năng lực', args: base },
      { name: 'thiếu --check-request', args: ['--root', root, '--tmp', tmp, 'billing'] },
      { name: 'còn placeholder ở --tmp', args: ['--root', root, '--tmp', '<thư mục scratchpad>', '--check-request', checkRequest, 'billing'] },
      { name: 'còn placeholder ở năng lực', args: [...base, '<năng-lực>'] },
      { name: 'check-request không tồn tại', args: ['--root', root, '--tmp', tmp, '--check-request', path.join(outer, 'khong-co.mjs'), 'billing'] },
    ];
    for (const c of usage) ok(exec(c.args).code === 2, `AC2.9: check-backfill — ${c.name} → exit 2`);

    const skill = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
    ok(skill.includes('scripts/check-backfill.mjs'), 'AC2.9: SKILL.md trỏ check-backfill.mjs');
    ok(!/grep -[a-zA-Z]*[nhE]|while IFS= read/.test(skill.split('## Quy tắc viết R')[0].split('## Quy trình — backfill')[1] || ''), 'AC2.5: bước 5 không còn khối bash tự kiểm');
  } finally {
    fs.rmSync(outer, { recursive: true, force: true });
  }
}
