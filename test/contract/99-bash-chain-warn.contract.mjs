// Contract guard-bash: cảnh báo (không chặn) `&&` ở mức cao nhất của lệnh Bash, khoá bashChainWarn (docs/requests/2026-12-08-bash-chain-guard).
import { spawnSync } from 'node:child_process';

export default async function run({ ok, ctx }) {
  const { fs, path, os, CORE_DIR, pathToFileURL } = ctx;
  const script = path.join(CORE_DIR, 'hooks', 'scripts', 'guard-bash.mjs');
  const mod = await import(pathToFileURL(script).href);

  // cwd nằm ngoài git để hook không đọc cấu hình nào: mặc định bật cảnh báo.
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-chain-'));
  try {
    const hook = (command, extra = {}, stdin) => {
      const input = stdin ?? JSON.stringify({ tool_name: 'Bash', cwd, tool_input: { command }, ...extra });
      const r = spawnSync(process.execPath, [script], { input, encoding: 'utf8' });
      return { code: r.status, out: r.stdout };
    };
    const warned = (command, extra) => {
      const { code, out } = hook(command, extra);
      let j;
      try { j = JSON.parse(out); } catch { return false; }
      const h = j.hookSpecificOutput;
      return code === 0 && h?.hookEventName === 'PreToolUse' && typeof h.additionalContext === 'string' && h.additionalContext.length > 0 && !('permissionDecision' in h);
    };
    const silent = (command, extra, stdin) => { const { code, out } = hook(command, extra, stdin); return code === 0 && out === ''; };

    // AC1.1: có && ở mức cao nhất → cảnh báo qua additionalContext, không kèm permissionDecision
    const WARN = [
      'cd x && ls',
      'a && b && c',
      'cd x && for f in a; do echo $f; done',
      'if true; then a; fi && c',
      'a && (b && c)',
      "cd x && git commit -F - <<'EOF'\nfeat: x\n\nbody\nEOF",
    ];
    for (const c of WARN) ok(warned(c), `AC1.1: cảnh báo \`&&\` cho ${JSON.stringify(c)}`);

    // AC1.2: không có && ở mức cao nhất → im lặng
    const QUIET = [
      'echo "a && b"',
      "echo 'a && b'",
      "cat <<'EOF'\na && b\nEOF",
      'echo $(a && b)',
      'for f in a b; do\n  x && y\ndone',
      'while true; do\n  x && y\n  break\ndone',
      'if a; then\n  x && y\nfi',
      'case $x in\n  a) x && y ;;\nesac',
      '[[ -f a && -f b ]]',
      '! [[ -f a && -f b ]]',
      'time [[ -f a && -f b ]]',
      `cd x && ls${' '.repeat(20000)}`,
      'a || b',
      'a; b',
      'ls',
    ];
    for (const c of QUIET) ok(silent(c), `AC1.2: không cảnh báo cho ${JSON.stringify(c)}`);

    // AC1.5: thông điệp ngắn, nêu cách thay
    const msg = JSON.parse(hook('cd x && ls').out || '{}').hookSpecificOutput?.additionalContext ?? '';
    ok(msg.length > 0 && msg.length <= 300 && msg.includes('git -C') && msg.includes('đường dẫn tuyệt đối'), `AC1.5: thông điệp ≤ 300 ký tự, có "git -C" và "đường dẫn tuyệt đối" (${msg.length} ký tự)`);

    // AC1.4: không đổi quyết định cũ; PowerShell và đầu vào hỏng không cảnh báo
    {
      const { out } = hook('git push origin main && ls');
      const h = JSON.parse(out || '{}').hookSpecificOutput;
      ok(h?.permissionDecision === 'ask' && !('additionalContext' in h), 'AC1.4: decide đã trả ask thì không kèm additionalContext');
    }
    ok(silent('cd x && ls', { tool_name: 'PowerShell' }), 'AC1.4: tool PowerShell không cảnh báo');
    ok(silent('', {}, 'không phải json'), 'AC1.4: stdin hỏng → im lặng, exit 0');
  } finally { fs.rmSync(cwd, { recursive: true, force: true }); }

  // AC1.3: khoá bashChainWarn qua seam config; chỉ `false` thật mới tắt
  const bash = (command) => ({ tool_name: 'Bash', cwd: '.', tool_input: { command } });
  const w = (config) => mod.chainWarning?.(bash('cd x && ls'), { config, reader: () => null });
  ok(typeof mod.chainWarning === 'function', 'AC1.3: guard-bash xuất chainWarning');
  ok(w({ bashChainWarn: false }) === null, 'AC1.3: bashChainWarn false → tắt');
  ok(typeof w({ bashChainWarn: true }) === 'string' && typeof w({}) === 'string' && typeof w({ bashChainWarn: 'false' }) === 'string',
    'AC1.3: true, thiếu khoá hoặc sai kiểu ("false") → vẫn cảnh báo');
  // Khoá hình dạng giá trị trả của readGate: nếu đổi, cảnh báo sẽ không tắt được mà không ai hay.
  ok(mod.chainWarning?.(bash('cd x && ls'), { reader: () => ({ config: { bashChainWarn: false } }) }) === null
    && typeof mod.chainWarning?.(bash('cd x && ls'), { reader: () => ({ config: {} }) }) === 'string',
  'AC1.3: cấu hình đọc qua reader: false → tắt, {} → cảnh báo');
  ok(mod.chainWarning?.({ tool_name: 'Bash', cwd: '.', tool_input: { command: 'cd x && ls' } }, { reader: () => { throw new Error('boom'); } }) === null,
    'AC1.4: lỗi đọc cấu hình → fail-open (null), không ném');
}
