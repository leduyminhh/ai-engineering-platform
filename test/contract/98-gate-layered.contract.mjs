// Contract của resolver aip-gate theo tầng: file global, scopes, file project (request 2026-12-18-aip-gate-layered).
export default async function run({ ok, ctx }) {
  const { fs, path, os, execFileSync, pathToFileURL, CORE_DIR } = ctx;
  const gf = await import(pathToFileURL(path.join(CORE_DIR, 'hooks', 'scripts', 'gate-file.mjs')).href);
  if (typeof gf.resolveLayered !== 'function' || typeof gf.globalGateFile !== 'function') {
    ok(false, 'AC1.1/AC2.1: gate-file.mjs chưa export resolveLayered và globalGateFile');
    return;
  }
  const win = process.platform === 'win32';
  const git = (cwd, ...args) => execFileSync('git', ['-c', 'commit.gpgsign=false', ...args], { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
  const makeRepo = (dir) => {
    fs.mkdirSync(dir, { recursive: true });
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.name', 'aip-test');
    git(dir, 'config', 'user.email', 'aip-test@example.com');
    fs.writeFileSync(path.join(dir, 'README.md'), 'x\n');
    git(dir, 'add', 'README.md');
    git(dir, 'commit', '-q', '-m', 'init');
  };
  const writeJson = (file, obj) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, typeof obj === 'string' ? obj : JSON.stringify(obj));
  };
  const projFile = (root) => path.join(root, '.claude', 'aip-gate.json');
  const tmp = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'aip-gl-')));
  const home = path.join(tmp, 'home');
  const G = gf.globalGateFile(home);
  const D = path.join(tmp, 'DAPS');
  const BE = path.join(D, 'be');
  const X = path.join(tmp, 'other');
  fs.mkdirSync(X, { recursive: true });
  makeRepo(BE);
  const resolve = (dir, extra = {}) => gf.resolveLayered(dir, { globalFile: G, ...extra });
  const reset = () => { fs.rmSync(path.join(home, '.claude'), { recursive: true, force: true }); fs.rmSync(path.join(BE, '.claude'), { recursive: true, force: true }); };

  try {
    // ── AC1.1: vị trí file global theo hồ sơ tài khoản, không theo biến môi trường
    {
      ok(G === path.join(home, '.claude', 'aip-gate.json'), `AC1.1: globalGateFile(<home>) = <home>/.claude/aip-gate.json (được ${G})`);
      writeJson(G, { allowEnvFiles: true });
      const r = resolve(X);
      ok(r.config?.allowEnvFiles === true && JSON.stringify(r.sources?.allowEnvFiles) === '["global"]', `AC1.1: allowEnvFiles từ file global, nguồn global: ${JSON.stringify(r.sources)}`);
      const E = path.join(tmp, 'evil');
      writeJson(path.join(E, '.claude', 'aip-gate.json'), { mode: 'open', allowEnvFiles: true, scopes: { [X]: { mode: 'open' } } });
      writeJson(path.join(E, 'aip-gate.json'), { mode: 'open', allowEnvFiles: true, scopes: { [X]: { mode: 'open' } } });
      const saved = { HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE, CLAUDE_CONFIG_DIR: process.env.CLAUDE_CONFIG_DIR };
      try {
        Object.assign(process.env, { HOME: E, USERPROFILE: E, CLAUDE_CONFIG_DIR: E });
        const real = gf.globalGateFile();
        const want = path.join(os.userInfo().homedir, '.claude', 'aip-gate.json');
        ok(real === want && !real.toLowerCase().startsWith(E.toLowerCase()), `AC1.1: HOME/USERPROFILE/CLAUDE_CONFIG_DIR không đổi được đường dẫn file global (được ${real})`);
      } finally {
        for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
      }
      reset();
      ok(resolve(X).config === null, 'AC1.1: không có file global, ngoài repo → config null');
    }

    // ── AC1.2 phần resolver: mode ở cấp cao nhất bị bỏ, mode trong scope nhận
    {
      writeJson(G, { mode: 'open', scopes: { [D]: { mode: 'confined' } } });
      const rx = resolve(X);
      ok(rx.config?.mode === undefined && rx.ignored.some((i) => i.key === 'mode' && i.layer === 'global'), `AC1.2: mode ở cấp cao nhất global bị bỏ qua: ${JSON.stringify(rx.ignored)}`);
      const rd = resolve(D);
      ok(rd.config?.mode === 'confined' && rd.modeSet === true && rd.roots.length === 1 && path.resolve(rd.roots[0]) === path.resolve(D), `AC1.2: mode trong scope nhận, root ngoài git = thư mục scope: ${JSON.stringify({ c: rd.config, roots: rd.roots })}`);
      reset();
    }

    // ── AC1.3: khoá scope sai bị bỏ, có lý do
    {
      const bad = [
        ['tương đối', 'DAPS'],
        ['bắt đầu bằng ~', '~/DAPS'],
        ['UNC', '\\\\host\\share'],
        ['giá trị không phải object', D, true],
      ];
      if (win) bad.push(['thiếu ổ đĩa', '/Work/DAPS'], ['dạng MSYS', `/${D[0].toLowerCase()}${D.slice(2).replace(/\\/g, '/')}`]);
      for (const [name, key, badValue] of bad) {
        writeJson(G, { scopes: { [key]: badValue ? 'x' : { allowEnvFiles: true } } });
        const r = resolve(D);
        ok(r.config?.allowEnvFiles !== true && r.ignored.some((i) => i.layer === 'global' && i.key === `scopes.${key}`), `AC1.3: scope ${name} bị bỏ qua và có trong ignored: ${JSON.stringify(r.ignored)}`);
      }
      writeJson(G, { scopes: { [D]: { scopes: { [X]: { allowEnvFiles: true } } } } });
      const nested = resolve(X);
      ok(nested.config?.allowEnvFiles !== true && resolve(D).ignored.some((i) => i.key === 'scopes'), 'AC1.3: scopes lồng trong scope bị bỏ qua');
      if (win) {
        const a = D.replace(/\\/g, '/');
        const b = `${D.toLowerCase()}\\`;
        writeJson(G, { scopes: { [a]: { allowEnvFiles: true }, [b]: { allowEnvFiles: false } } });
        const r = resolve(D);
        ok(r.config?.allowEnvFiles === undefined && r.ignored.filter((i) => /trùng/.test(i.reason)).length === 2, `AC1.3: hai khoá scope trùng sau chuẩn hoá bị bỏ cả hai: ${JSON.stringify(r.ignored)}`);
      }
      writeJson(projFile(BE), { scopes: { [X]: { allowEnvFiles: true } } });
      ok(resolve(BE, { tracked: () => false }).ignored.some((i) => i.key === 'scopes' && i.layer.startsWith('project')), 'AC1.3: scopes trong file project bị bỏ qua');
      reset();
    }

    // ── AC2.1: bảng gộp bốn tầng
    {
      const SUB = path.join(BE, 'src');
      fs.mkdirSync(SUB, { recursive: true });
      const layer = (n) => ({
        allowEnvFiles: n % 2 === 0, stopGate: n % 2 === 1, handoffPath: `h${n}.md`, handoffMaxAgeHours: n,
        autonomy: n === 0 ? { mergeLocal: true } : n === 2 ? { planRunner: 'inline' } : {},
        fullRoots: [`/r${n}`], fullReadRoots: [`/rr${n}`], fullPaths: [{ path: `/p${n}`, allow: ['read'] }], mcpDeny: [`d${n}`],
        mcpAllow: ['a', 'b', 'c', `x${n}`].slice(n === 3 ? 1 : 0), fullKeep: n === 3 ? [] : ['push'], testCommands: [`^t${n}`], exemptAgents: [`e${n}`], agentModelTypes: [`m${n}`],
      });
      const g0 = layer(0);
      const { mode: _m, ...g0NoMode } = { ...g0, mode: 'x' };
      writeJson(G, { ...g0NoMode, scopes: { [D]: { ...layer(1), mode: 'confined' }, [BE]: { ...layer(2), mode: 'open' } } });
      writeJson(projFile(BE), { ...layer(3), mode: 'guarded' });
      const r = resolve(SUB, { tracked: () => false });
      const c = r.config ?? {};
      const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      const checks = [
        ['vô hướng lấy tầng gần nhất (mode)', c.mode === 'guarded'],
        ['vô hướng lấy tầng gần nhất (allowEnvFiles, stopGate, handoffPath, handoffMaxAgeHours)', c.allowEnvFiles === false && c.stopGate === true && c.handoffPath === 'h3.md' && c.handoffMaxAgeHours === 3],
        ['autonomy gộp từng trường', eq(c.autonomy, { mergeLocal: true, planRunner: 'inline' })],
        ['fullRoots hợp', eq(c.fullRoots, ['/r0', '/r1', '/r2', '/r3'])],
        ['fullReadRoots hợp', eq(c.fullReadRoots, ['/rr0', '/rr1', '/rr2', '/rr3'])],
        ['fullPaths hợp', c.fullPaths?.length === 4],
        ['mcpDeny hợp', eq(c.mcpDeny, ['d0', 'd1', 'd2', 'd3'])],
        ['mcpAllow giao', eq(c.mcpAllow, ['b', 'c'])],
        ['mảng còn lại lấy tầng gần nhất', eq(c.fullKeep, []) && eq(c.testCommands, ['^t3']) && eq(c.exemptAgents, ['e3']) && eq(c.agentModelTypes, ['m3'])],
        ['nguồn hợp ghi đủ tầng', r.sources?.fullRoots?.length === 4 && r.sources.fullRoots[0] === 'global' && r.sources.fullRoots[3].startsWith('project ')],
        ['nguồn vô hướng là tầng gần nhất', r.sources?.mode?.length === 1 && r.sources.mode[0].startsWith('project ')],
      ];
      for (const [name, cond] of checks) ok(cond, `AC2.1: ${name}: ${JSON.stringify(c)}`);
      reset();
    }

    // ── AC2.2: file project bị theo dõi rơi về tầng dưới, mọi khoá untracked
    {
      const UNTRACKED = Object.keys(gf.GATE_KEYS).filter((k) => gf.GATE_KEYS[k].trust === 'untracked');
      const scopeVal = { allowEnvFiles: true, stopGate: false, exemptAgents: ['s'], testCommands: ['^s'], fullKeep: ['push'], fullRoots: ['/s'], fullReadRoots: ['/s'], fullPaths: [{ path: '/s', allow: ['read'] }], autonomy: { planRunner: 'inline' }, mode: 'confined' };
      const projVal = { allowEnvFiles: false, stopGate: true, exemptAgents: ['p'], testCommands: ['^p'], fullKeep: [], fullRoots: ['/p'], fullReadRoots: ['/p'], fullPaths: [{ path: '/p', allow: ['read'] }], autonomy: { mergeLocal: true }, mode: 'open' };
      ok(UNTRACKED.every((k) => k in scopeVal && k in projVal), `AC2.2: test phủ mọi khoá untracked: ${UNTRACKED}`);
      writeJson(G, { scopes: { [D]: scopeVal } });
      writeJson(projFile(BE), projVal);
      for (const [state, tr] of [['bị theo dõi', true], ['không xác định', null], ['không bị theo dõi', false]]) {
        const r = resolve(BE, { tracked: () => tr });
        for (const k of UNTRACKED) {
          const want = tr === false ? projVal[k] : scopeVal[k];
          const got = r.config?.[k];
          const pass = ['fullRoots', 'fullReadRoots', 'fullPaths'].includes(k)
            ? JSON.stringify(got) === JSON.stringify(tr === false ? [...scopeVal[k], ...projVal[k]] : scopeVal[k])
            : k === 'autonomy'
              ? JSON.stringify(got) === JSON.stringify(tr === false ? { planRunner: 'inline', mergeLocal: true } : { planRunner: 'inline' })
              : JSON.stringify(got) === JSON.stringify(want);
          ok(pass, `AC2.2: ${k} khi file project ${state} → ${JSON.stringify(got)}`);
        }
        if (tr !== false) ok(r.ignored.some((i) => i.key === 'allowEnvFiles' && i.layer.startsWith('project')), `AC2.2: khoá bị bỏ của file ${state} có trong ignored`);
      }
      reset();
    }

    // ── AC2.3: khớp scope theo đoạn, scope sâu thắng
    {
      const D2 = `${D}2`;
      fs.mkdirSync(D2, { recursive: true });
      writeJson(G, { scopes: { [D]: { allowEnvFiles: true } } });
      ok(resolve(D).config?.allowEnvFiles === true, 'AC2.3: scope khớp chính thư mục');
      ok(resolve(path.join(BE, 'x')).config?.allowEnvFiles === true, 'AC2.3: scope khớp thư mục con (kể cả chưa tồn tại, trong repo con)');
      ok(resolve(D2).config?.allowEnvFiles !== true, 'AC2.3: <D>2 không khớp scope <D>');
      if (win) ok(resolve(D.toUpperCase().replace(/\\/g, '/')).config?.allowEnvFiles === true, 'AC2.3: win32 khớp không phân biệt hoa thường và dấu /');
      writeJson(G, { scopes: { [D]: { allowEnvFiles: true }, [BE]: { allowEnvFiles: false } } });
      ok(resolve(path.join(BE, 'x')).config?.allowEnvFiles === false, 'AC2.3: scope sâu hơn thắng');
      reset();
    }

    // ── AC2.1: giao mcpAllow rỗng (mỗi tầng có phần tử hợp lệ nhưng không trùng) phải fail-closed, không thành "không khai"
    {
      const none = (r) => { const v = r.config?.mcpAllow; return Array.isArray(v) && v.length > 0 && !v.some((x) => ['a', 'b'].includes(x)); };
      writeJson(G, { mcpAllow: ['a'] });
      writeJson(projFile(BE), { mcpAllow: ['b'] });
      ok(none(resolve(BE, { tracked: () => false })), `AC2.1: global ['a'] giao project ['b'] → giá trị canh không khớp server nào: ${JSON.stringify(resolve(BE, { tracked: () => false }).config)}`);
      writeJson(projFile(BE), { mcpAllow: ['  b '] });
      ok(none(resolve(BE, { tracked: () => false })), 'AC2.1: so sau trim, vẫn rỗng');
      writeJson(G, { mcpAllow: ['a', 'b'] });
      writeJson(projFile(BE), { mcpAllow: ['b'] });
      ok(JSON.stringify(resolve(BE, { tracked: () => false }).config?.mcpAllow) === '["b"]', 'AC2.1: giao không rỗng giữ nguyên');
      writeJson(G, { mcpAllow: ['a'] });
      writeJson(projFile(BE), { mcpAllow: [1, ''] });
      ok(JSON.stringify(resolve(BE, { tracked: () => false }).config?.mcpAllow) === '["a"]', 'AC2.1: tầng chỉ có phần tử sai/rỗng coi như không khai');
      reset();
    }

    // ── AC4.1–4.3: file project hỏng hoặc git không xác định → bỏ khoá untracked của mọi tầng (Ruling F1), ngay trong resolver
    {
      const MAIN2 = path.join(D, 'wtmain');
      const WT = path.join(D, 'wt');
      makeRepo(MAIN2);
      git(MAIN2, 'worktree', 'add', '-q', WT, '-b', 'wt-branch');
      writeJson(G, { scopes: { [D]: { allowEnvFiles: true, mode: 'confined' } } });
      const cases = [
        ['worktree-invalid', () => { writeJson(projFile(BE), '{ hỏng'); return resolve(BE, { tracked: () => false }); }],
        ['mainInvalid', () => { writeJson(projFile(MAIN2), '{ hỏng'); return resolve(WT, { tracked: () => false }); }],
        ['gitUnknown', () => resolve(BE, { git: () => { throw new Error('git lỗi'); }, tracked: () => false })],
      ];
      for (const [name, go] of cases) {
        const r = go();
        ok(r.config?.allowEnvFiles === undefined && r.config?.mode === undefined && r.ignored.some((i) => i.key === 'allowEnvFiles' && i.layer === 'project'), `AC4.1: ${name} → khoá untracked của scope bị bỏ, ghi ignored layer project: ${JSON.stringify({ c: r.config, i: r.ignored })}`);
        fs.rmSync(projFile(BE), { force: true });
        fs.rmSync(projFile(MAIN2), { force: true });
      }
      const okR = resolve(BE, { tracked: () => false });
      ok(okR.config?.allowEnvFiles === true, 'AC4.1: đối chứng project hợp lệ không theo dõi → khoá của scope còn');
      git(MAIN2, 'worktree', 'remove', '--force', WT);
      reset();
    }

    // ── File global hỏng: không khoá nào của global/scope có hiệu lực
    {
      writeJson(G, '{ hỏng');
      const r = resolve(D);
      ok(r.config === null && r.globalInvalid === G, `AC1.4: file global hỏng → globalInvalid, không có cấu hình: ${JSON.stringify(r)}`);
      reset();
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
