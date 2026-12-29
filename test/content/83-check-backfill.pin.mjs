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
      return { code: 0, out: execFileSync(process.execPath, [script, ...args], { stdio: 'pipe', encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }) };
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

    // Tên có dấu bị git quote thành \ooo, nên 1200 file đã cho đầu ra git status vượt 1 MB.
    reset();
    git('config', 'core.quotePath', 'true');
    const many = path.join(root, 'many');
    for (let i = 0; i < 1200; i++) write(`many/${'ề'.repeat(80)}${i}`, '');
    const big = exec([...base, 'billing']);
    ok(big.code === 1 && /^1200 phát hiện$/m.test(big.out), `AC2.9: check-backfill — git status lớn hơn 1 MB vẫn báo đủ [d] (exit ${big.code})`);
    fs.rmSync(many, { recursive: true, force: true });

    reset();
    const ghost = exec([...base, 'billing', 'ghost']);
    ok(ghost.code === 1 && /^\[b\] .*ghost/m.test(ghost.out), 'AC2.9: check-backfill — năng lực không có spec.md → [b]');

    write('docs/specs/billing/spec.md', spec([
      R1, R2,
      '- **billing/R3** — x. Nguồn: `src/a.js:1` [Unverified]',
      '- **billing/R4** — x. Nguồn: [Unverified] lịch chạy trong cấu hình deploy',
      '- **billing/R5** — x. Nguồn: `src/a.js:2` lệch: [refund](../../requests/2026-01-02-refund/design.md)',
    ]));
    ok(exec([...base, 'billing']).code === 0, 'AC2.9: check-backfill — cả năm dạng Nguồn hợp lệ → exit 0');

    reset();
    write('docs/requests/2026-01-02-refund/design.md', '# Refund\n\n- Trạng thái:\nmerged khi xong\n');
    ok(/^\[c\] .*chưa merged/m.test(exec([...base, 'billing']).out), 'AC2.9: check-backfill — trạng thái để trống, chữ merged ở dòng sau → [c]');

    reset();
    const silent = path.join(outer, 'silent.mjs');
    fs.writeFileSync(silent, '');
    const notDir = path.join(outer, 'not-a-dir');
    fs.writeFileSync(notDir, '');
    const usage = [
      { name: 'thiếu năng lực', args: base },
      { name: 'thiếu --check-request', args: ['--root', root, '--tmp', tmp, 'billing'] },
      { name: 'còn placeholder ở --tmp', args: ['--root', root, '--tmp', '<thư mục scratchpad>', '--check-request', checkRequest, 'billing'] },
      { name: 'check-request không tồn tại', args: ['--root', root, '--tmp', tmp, '--check-request', path.join(outer, 'khong-co.mjs'), 'billing'] },
      { name: 'check-request không in kết quả', args: ['--root', root, '--tmp', tmp, '--check-request', silent, 'billing'] },
      { name: '--tmp là file', args: ['--root', root, '--tmp', notDir, '--check-request', checkRequest, 'billing'] },
    ];
    for (const c of usage) ok(exec(c.args).code === 2, `AC2.9: check-backfill — ${c.name} → exit 2`);

    // docs/ là link: request giả không được ghi xuyên link vào repo.
    const realDocs = path.join(outer, 'docs-real');
    fs.renameSync(path.join(root, 'docs'), realDocs);
    fs.symlinkSync(realDocs, path.join(root, 'docs'), 'junction');
    const linked = exec([...base, 'billing']);
    ok(/^\d+ phát hiện$/m.test(linked.out) && !linked.out.includes('[b]') && fs.readdirSync(path.join(realDocs, 'requests')).join() === '2026-01-02-refund',
      `AC2.9: check-backfill — docs/ là link: chạy hết, không ghi vào đích của link (exit ${linked.code})`);
    fs.unlinkSync(path.join(root, 'docs'));

    // docs/ chưa track: git gộp thành "?? docs/" nếu không liệt kê từng file.
    const fresh = path.join(outer, 'fresh');
    fs.mkdirSync(path.join(fresh, 'src'), { recursive: true });
    fs.writeFileSync(path.join(fresh, 'src', 'a.js'), 'l1\nl2\nl3\n');
    const gitFresh = (...a) => execFileSync('git', ['-C', fresh, ...a], { stdio: 'pipe' });
    gitFresh('init', '-q');
    gitFresh('add', '-A');
    gitFresh('-c', 'user.email=a@b.c', '-c', 'user.name=a', 'commit', '-q', '-m', 'init');
    fs.mkdirSync(path.join(fresh, 'docs', 'specs', 'billing'), { recursive: true });
    fs.writeFileSync(path.join(fresh, 'docs', 'specs', 'billing', 'spec.md'), spec([R1]));
    const r = exec(['--root', fresh, '--tmp', tmp, '--check-request', checkRequest, 'billing']);
    ok(r.code === 0, `AC2.9: check-backfill — docs/ chưa track, chỉ viết spec → exit 0 (exit ${r.code}: ${r.out.trim()})`);

    const skill = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
    ok(skill.includes('scripts/check-backfill.mjs'), 'AC2.9: SKILL.md trỏ check-backfill.mjs');
    const steps = skill.split('## Quy tắc viết R')[0].split('## Quy trình — backfill')[1] || '';
    ok(steps !== '' && !/grep -[a-zA-Z]*[nhE]|while IFS= read/.test(steps), 'AC2.5: bước 5 không còn khối bash tự kiểm');
  } finally {
    fs.rmSync(outer, { recursive: true, force: true });
  }
}
