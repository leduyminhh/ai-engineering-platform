// Contract dòng nhắc Sonnet ở SessionStart khi phiên mở bằng Opus (request 2026-12-17-token-diet, part 05, AC7.3).
// Payload SessionStart có trường `model` hay không là [Unverified]: chưa quan sát payload thật nên test chỉ khoá hành vi khi trường có mặt.
export default async function run({ ok, ctx }) {
  const { path, pathToFileURL, execFileSync, fs, os, CORE_DIR } = ctx;
  const script = path.join(CORE_DIR, 'hooks', 'scripts', 'session-start.mjs');
  const ss = await import(pathToFileURL(script).href);

  const HOUR = 3600000;
  const T0 = Date.UTC(2026, 0, 10);
  const abs = (p) => path.resolve('/repo', p);
  const fake = (files, cfg, extra = {}) => {
    const m = new Map(Object.entries(files).map(([k, v]) => [abs(k), v]));
    return {
      readFile: (p) => { const f = m.get(p); if (!f) throw new Error('ENOENT'); return f.text; },
      existsSync: (p) => m.has(p) || [...m.keys()].some((k) => k.startsWith(p + path.sep)),
      statSync: (p) => ({ mtimeMs: m.get(p).mtime }),
      readdirSync: (p) => [...new Set([...m.keys()].filter((k) => k.startsWith(p + path.sep)).map((k) => k.slice(p.length + 1).split(path.sep)[0]))],
      now: () => T0 + HOUR,
      loadConfig: () => ({ ...cfg }), loadGate: () => null, gitRoots: () => null,
      ...extra,
    };
  };
  const start = (input, { files = {}, cfg = {}, deps = {} } = {}) =>
    ss.decide({ hook_event_name: 'SessionStart', source: 'startup', cwd: '/repo', ...input }, fake(files, cfg, deps))?.additionalContext ?? '';
  const hintLines = (text) => text.split('\n').filter((l) => /Sonnet/.test(l) && /\bOpus\b/.test(l));

  // AC7.3: startup + model chứa opus → đúng một dòng, ≤ 220 ký tự, nêu sonnet và đổi model chỉ ở phiên mới
  {
    const out = start({ model: 'claude-opus-5-5' }, { cfg: { bootstrapInject: true } });
    const lines = hintLines(out);
    ok(lines.length === 1, `AC7.3: startup + opus → đúng một dòng nhắc (được ${lines.length})`);
    const line = lines[0] ?? '';
    ok(line.length > 0 && line.length <= 220, `AC7.3: dòng nhắc ≤ 220 ký tự (được ${line.length})`);
    ok(/sonnet/i.test(line) && /phiên mới/.test(line) && /cache/.test(line), 'AC7.3: dòng nhắc nêu Sonnet, đổi model ở phiên mới, mất cache');
    ok(out.indexOf(line) < out.indexOf(ss.BOOTSTRAP) && out.indexOf(line) >= 0, 'AC7.3: dòng nhắc đứng trước BOOTSTRAP');
    ok(hintLines(start({ model: 'Claude-OPUS-5-5' }, { cfg: { bootstrapInject: true } })).length === 1, 'AC7.3: so khớp opus không phân biệt hoa thường');
  }

  // AC7.3: thứ tự mode → baseline → model hint → bootstrap
  {
    const out = start({ model: 'claude-opus-5-5' }, {
      cfg: { bootstrapInject: true, mode: 'full' },
      deps: { loadGate: () => ({ config: { mode: 'full' }, file: null }) },
    });
    const iMode = out.indexOf('aip: mode hiệu lực');
    const iHint = out.indexOf(hintLines(out)[0] ?? '\u0000');
    const iBoot = out.indexOf(ss.BOOTSTRAP);
    ok(iMode === 0 && iMode < iHint && iHint < iBoot, `AC7.3: thứ tự mode (${iMode}) < dòng nhắc (${iHint}) < BOOTSTRAP (${iBoot})`);
  }

  // AC7.3: các trường hợp im lặng
  {
    const quiet = (name, input, cfg = { bootstrapInject: true }) =>
      ok(hintLines(start(input, { cfg })).length === 0, `AC7.3: ${name} → không có dòng nhắc`);
    quiet('model vắng', {});
    quiet('model là sonnet', { model: 'claude-sonnet-5-5' });
    quiet('model là haiku', { model: 'claude-haiku-5-5' });
    quiet('model không phải chuỗi', { model: { id: 'opus' } });
    for (const source of ['resume', 'fork', 'compact', 'clear']) quiet(`source ${source}`, { source, model: 'claude-opus-5-5', prompt_cache_likely_expired: true });
    quiet('modelHint false', { model: 'claude-opus-5-5' }, { bootstrapInject: true, modelHint: false });
    quiet('bootstrapInject false', { model: 'claude-opus-5-5' }, { bootstrapInject: false });
  }

  // AC7.3: ngân sách 9.000 chung với handoff dài + ledger dài, ledger còn nguyên
  {
    const files = {
      'docs/requests/2026-01-01-a/handoff.md': { text: '# Bàn giao\n' + 'x'.repeat(20000), mtime: T0 },
      'docs/requests/2026-01-01-a/.sdd/progress.md': { text: 'a'.repeat(5000) + 'CUOI', mtime: T0 },
    };
    const out = start({ model: 'claude-opus-5-5' }, { files, cfg: { bootstrapInject: true } });
    ok(hintLines(out).length === 1 && out.length <= 9000 && out.includes('Ledger (') && out.endsWith('CUOI'), `AC7.3: handoff + ledger dài vẫn ≤ 9000 và còn dòng nhắc (được ${out.length})`);
    const noHandoff = start({ model: 'claude-opus-5-5' }, { files: { 'docs/requests/2026-01-01-a/handoff.md': files['docs/requests/2026-01-01-a/handoff.md'] }, cfg: { bootstrapInject: true } });
    ok(noHandoff.length === 9000, `AC7.3: chỉ có handoff dài → tổng đúng 9000 (được ${noHandoff.length})`);
  }

  // AC7.3: tiến trình thật không bao giờ in decision (không chặn)
  {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-modelhint-'));
    try {
      const stdout = execFileSync(process.execPath, [script], { input: JSON.stringify({ hook_event_name: 'SessionStart', source: 'startup', cwd: tmp, model: 'claude-opus-5-5' }), encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] });
      const parsed = JSON.parse(stdout);
      ok(parsed.decision === undefined && parsed.hookSpecificOutput?.hookEventName === 'SessionStart' && hintLines(parsed.hookSpecificOutput.additionalContext).length === 1,
        'AC7.3: tiến trình thật in additionalContext có dòng nhắc, không có decision');
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
}
