// Hook đọc aip-gate theo tầng: file global, scopes, file project (request 2026-12-18-aip-gate-layered).
// Mọi ca truyền seam globalFile tới thư mục tạm, không đọc home thật.
export default async function run({ ok, ctx }) {
  const { fs, path, os, execFileSync, pathToFileURL, CORE_DIR } = ctx;
  const hook = (name) => import(pathToFileURL(path.join(CORE_DIR, 'hooks', 'scripts', name)).href);
  const files = await hook('guard-files.mjs');
  const bash = await hook('guard-bash.mjs');
  const { showArg } = await hook('gate-config.mjs');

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

  const tmp = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'aip-')));
  const G = path.join(tmp, 'home', '.claude', 'aip-gate.json');
  const D = path.join(tmp, 'DAPS');
  const BE = path.join(D, 'be');
  const X = path.join(tmp, 'other');
  const P = path.join(tmp, 'proj');
  fs.mkdirSync(X, { recursive: true });
  makeRepo(BE);
  makeRepo(P);
  const setG = (obj) => (obj === null ? fs.rmSync(G, { force: true }) : writeJson(G, obj));
  const BYPASS = 'bypassPermissions';
  const fileCall = (tool, ti, cwd, mode, globalFile = G) => {
    try { return files.decide({ tool_name: tool, tool_input: ti, cwd, permission_mode: mode ?? 'default' }, { globalFile }); } catch (e) { return { decision: 'throw', reason: e.message }; }
  };
  const dec = (r) => r?.decision ?? null;
  const fwd = (p) => p.replace(/\\/g, '/');
  const bashCall = (command, cwd, mode, globalFile = G, tool = 'Bash', extra = {}) => {
    try { return bash.decide({ tool_name: tool, tool_input: { command }, cwd, permission_mode: mode ?? 'default', session_id: 'sid-gl' }, { globalFile, currentBranch: () => 'feature/x', hasMark: () => true, ...extra }); } catch (e) { return { decision: 'throw', reason: e.message }; }
  };
  const ENV_D = { scopes: { [D]: { allowEnvFiles: true } } };
  const CONF_D = { scopes: { [D]: { mode: 'confined' } } };

  try {
    // ── AC1.2: mode ở cấp cao nhất global bị bỏ; mode trong scope nhận (phiên bypass)
    setG({ mode: 'open' });
    ok(dec(fileCall('Read', { file_path: path.join(X, '.env') }, X, BYPASS)) === 'deny', 'AC1.2: global mode open bị bỏ → guarded, Read <X>/.env deny');
    setG(CONF_D);
    ok(dec(fileCall('Write', { file_path: path.join(X, 'y') }, D, BYPASS)) === 'deny', 'AC1.2: scope <D> mode confined → confined ở <D> (Write <X>/y deny)');

    // ── AC1.4: global hỏng → không scope nào có hiệu lực
    setG('{ hỏng');
    ok(dec(fileCall('Read', { file_path: path.join(BE, '.env') }, D)) === 'deny', 'AC1.4: global hỏng → Read <D>/be/.env deny');

    // ── AC3.1, AC3.11 (Grep): scope <D> bật allowEnvFiles, phiên thường
    setG(ENV_D);
    ok(dec(fileCall('Read', { file_path: path.join(BE, '.env') }, D)) === null, 'AC3.1: Read <D>/be/.env → null');
    ok(dec(fileCall('Grep', { pattern: 'KEY', glob: '.env*', path: D }, D)) === null, 'AC3.1/AC3.11: Grep glob .env* path <D> → null');

    // ── AC3.2: thư mục không khai vẫn chặn; khai thêm scope thì mở
    ok(dec(fileCall('Read', { file_path: path.join(X, '.env') }, X)) === 'deny', 'AC3.2: Read <X>/.env → deny');
    setG({ scopes: { [D]: { allowEnvFiles: true }, [X]: { allowEnvFiles: true } } });
    ok(dec(fileCall('Read', { file_path: path.join(X, '.env') }, X)) === null, 'AC3.2: thêm scope <X> → Read <X>/.env null');

    // ── AC3.4: allowEnvFiles chỉ miễn file env
    setG(ENV_D);
    ok(dec(fileCall('Read', { file_path: path.join(BE, 'id_rsa') }, D)) === 'deny', 'AC3.4: Read <D>/be/id_rsa → deny');

    // ── AC3.5: rào confined theo scope ngoài git (file tools)
    setG(CONF_D);
    ok(dec(fileCall('Write', { file_path: path.join(D, 'y') }, D, BYPASS)) === null, 'AC3.5: Write <D>/y, cwd <D>, bypass → null');
    ok(dec(fileCall('Write', { file_path: path.join(X, 'y') }, D, BYPASS)) === 'deny', 'AC3.5: Write <X>/y, cwd <D>, bypass → deny');
    ok(dec(fileCall('Write', { file_path: path.join(X, 'y') }, D)) !== 'deny', 'AC3.5: phiên thường không bị rào confined');

    // ── AC3.6: global không có mode không làm thư mục khác thành "có cấu hình mode" (K14)
    {
      writeJson(path.join(P, '.claude', 'aip-gate.json'), { mode: 'confined' });
      const plugin = path.join(os.homedir(), '.claude', 'plugins', 'aip-x', 'SKILL.md');
      const pair = (g) => [
        dec(fileCall('Read', { file_path: plugin }, P, BYPASS, g)),
        dec(fileCall('Write', { file_path: path.join(X, 'y') }, P, BYPASS, g)),
      ];
      setG({ allowEnvFiles: true });
      const withG = pair(G);
      const without = pair(path.join(tmp, 'khong-co.json'));
      ok(JSON.stringify(withG) === JSON.stringify(without) && withG[1] === 'deny', `AC3.6: có/không global cho cùng kết quả (${withG} / ${without})`);
      fs.rmSync(path.join(P, '.claude'), { recursive: true, force: true });
    }

    // ── AC3.7: Write/Edit vào file global, ba mode; reason nêu đường dẫn và "file global"
    {
      const shown = showArg(G.replace(/\\/g, '/'));
      const modes = [
        ['guarded', { [D]: {} }, D, 'default', 'ask'],
        ['confined', { [D]: { mode: 'confined' } }, D, BYPASS, 'deny'],
        ['open', { [D]: { mode: 'open' } }, D, BYPASS, 'deny'],
      ];
      for (const [name, scopes, cwd, perm, want] of modes) {
        for (const tool of ['Write', 'Edit']) {
          setG({ scopes });
          const r = fileCall(tool, tool === 'Write' ? { file_path: G, content: '{}' } : { file_path: G, old_string: '{', new_string: '{' }, cwd, perm);
          const reason = String(r?.reason ?? '').replace(/\\/g, '/');
          ok(dec(r) === want && reason.includes(shown) && reason.includes('file global'), `AC3.7: ${tool} file global ở ${name} → ${want}, reason nêu đường dẫn + "file global": ${JSON.stringify(r)}`);
        }
      }
    }

    // ── AC3.8: khoá từ global/scope tới gate-stop, guard-mcp, guard-agent (một test tham số; mỗi ca có đối chứng không có global)
    {
      const stop = await hook('gate-stop.mjs');
      const mcp = await hook('guard-mcp.mjs');
      const agent = await hook('guard-agent.mjs');
      const transcript = JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Edit', input: { file_path: path.join(BE, 'src', 'a.js') } }] } });
      const agentDeps = (g) => ({ globalFile: g, tmpdir: () => tmp, marker: { has: () => false, set: () => {} } });
      const cases = [
        ['gate-stop, scope stopGate false ở <D>/be', { scopes: { [D]: { stopGate: false } } }, null, 'block',
          (g) => stop.decide({ hook_event_name: 'Stop', stop_hook_active: false, cwd: BE, transcript_path: 'tr.jsonl' }, { globalFile: g, readFile: () => transcript, env: {} })],
        ['guard-mcp, global mcpDeny srv ở <X>', { mcpDeny: ['srv'] }, 'deny', null,
          (g) => mcp.decide({ tool_name: 'mcp__srv__x', tool_input: {}, cwd: X, permission_mode: 'default' }, { globalFile: g })],
        ['guard-agent, global agentModelGuard off ở <X>', { agentModelGuard: 'off' }, null, 'deny',
          (g) => agent.decide({ tool_name: 'Agent', tool_input: { subagent_type: 'general-purpose', prompt: 'x' }, cwd: X, session_id: 'sid-gl' }, agentDeps(g))],
      ];
      for (const [name, gcfg, want, control, run] of cases) {
        setG(gcfg);
        const got = dec(run(G));
        const base = dec(run(path.join(tmp, 'khong-co.json')));
        ok(got === want && base === control, `AC3.8: ${name} → ${want} (đối chứng không global: ${control}); được ${got} / ${base}`);
      }
      // ── AC1.4 phần MCP: global hỏng → hỏi như khi file project hỏng
      setG('{ hỏng');
      const r = mcp.decide({ tool_name: 'mcp__srv__x', tool_input: {}, cwd: X, permission_mode: 'default' }, { globalFile: G });
      ok(dec(r) === 'ask' && String(r.reason).includes(showArg(G)), `AC1.4: global hỏng → guard-mcp ask nêu file global: ${JSON.stringify(r)}`);
    }

    // ── AC3.9: session-start nêu nguồn của mode
    {
      const ss = await hook('session-start.mjs');
      const line = (cwd, g = G) => String(ss.decide({ source: 'startup', cwd, session_id: 'sid-ss' }, { globalFile: g })?.additionalContext ?? '').split('\n')[0];
      setG(CONF_D);
      const a = line(D);
      ok(a.startsWith(`aip: mode hiệu lực = confined (nguồn scope ${showArg(D)})`), `AC3.9: mode từ scope <D> → nguồn scope <D>: ${a.slice(0, 160)}`);
      setG({ scopes: { [D]: { mode: 'confined' }, [BE]: { mode: 'open' } } });
      const b = line(BE);
      ok(b.startsWith(`aip: mode hiệu lực = open (nguồn scope ${showArg(BE)})`), `AC3.9: hai scope khai mode → nguồn tầng gần nhất <D>/be: ${b.slice(0, 160)}`);
      setG(null);
      writeJson(path.join(P, '.claude', 'aip-gate.json'), { mode: 'confined' });
      const c = line(P);
      ok(c.startsWith('aip: mode hiệu lực = confined (nguồn ') && c.includes('aip-gate.json') && !c.includes('nguồn scope'), `AC3.9: mode từ file project → nguồn là đường dẫn file: ${c.slice(0, 160)}`);
      fs.rmSync(path.join(P, '.claude'), { recursive: true, force: true });
    }

    // ── Điểm vào thật truyền globalGateFile(): thư viện không tự đọc file global (Global Constraints)
    for (const f of ['guard-bash.mjs', 'guard-files.mjs', 'guard-mcp.mjs', 'guard-agent.mjs', 'gate-stop.mjs', 'session-start.mjs', 'handoff-auto.mjs']) {
      const src = fs.readFileSync(path.join(CORE_DIR, 'hooks', 'scripts', f), 'utf8');
      ok(src.includes('globalGateFile('), `AC1.1: ${f} gọi globalGateFile() ở điểm vào`);
    }
    // ── AC3.5 Bash: rào confined theo scope ngoài git; trong repo con root là gốc git
    setG(CONF_D);
    {
      const rows = [
        ['touch <D>/x, cwd <D>', `touch "${fwd(path.join(D, 'x'))}"`, D, BYPASS, (d) => d === null],
        ['touch <X>/x, cwd <D>', `touch "${fwd(path.join(X, 'x'))}"`, D, BYPASS, (d) => d === 'deny'],
        ['touch <D>/other/x, cwd <D>/be', `touch "${fwd(path.join(D, 'other', 'x'))}"`, BE, BYPASS, (d) => d === 'deny'],
        ['phiên thường, touch <X>/x', `touch "${fwd(path.join(X, 'x'))}"`, D, 'default', (d) => d !== 'deny'],
      ];
      for (const [name, command, cwd, perm, want] of rows) {
        const r = bashCall(command, cwd, perm);
        ok(want(dec(r)), `AC3.5: Bash ${name} → ${JSON.stringify(r)}`);
      }
    }

    // ── AC3.7 Bash: ghi file global ở ba mode
    {
      const shown = showArg(fwd(G));
      for (const [name, scopes, perm, want] of [['guarded', { [D]: {} }, 'default', 'ask'], ['confined', { [D]: { mode: 'confined' } }, BYPASS, 'deny'], ['open', { [D]: { mode: 'open' } }, BYPASS, 'deny']]) {
        setG({ scopes });
        const r = bashCall(`echo {} > "${fwd(G)}"`, D, perm);
        const reason = fwd(String(r?.reason ?? ''));
        ok(dec(r) === want && reason.includes(shown) && reason.includes('file global'), `AC3.7: Bash echo > file global ở ${name} → ${want}, reason nêu đường dẫn + "file global": ${JSON.stringify(r)}`);
      }
    }

    // ── AC1.4 Bash: global hỏng → cat be/.env cwd <D> hỏi
    setG('{ hỏng');
    ok(dec(bashCall('cat be/.env', D)) === 'ask', 'AC1.4: global hỏng → Bash cat be/.env cwd <D> ask');

    // ── R35: guard-bash tra allowEnvFiles theo thư mục của từng file .env trong lệnh (phiên thường)
    {
      const OTHER = path.join(D, 'other');
      makeRepo(OTHER);
      const SUBS = ['s1', 's2', 's3', 's4', 's5'].map((n) => path.join(D, n));
      for (const d of SUBS) makeRepo(d);
      const projBE = path.join(BE, '.claude', 'aip-gate.json');
      const rows = [
        ['AC3.1', ENV_D, null, 'cat be/.env', D, 'Bash', null],
        ['AC3.1', ENV_D, null, 'Get-Content be\\.env', D, 'PowerShell', null],
        ['AC3.2', ENV_D, null, 'cat .env', X, 'Bash', 'ask'],
        ['AC3.2', { scopes: { [D]: { allowEnvFiles: true }, [X]: { allowEnvFiles: true } } }, null, 'cat .env', X, 'Bash', null],
        ['AC3.3', null, { allowEnvFiles: true }, 'cat be/.env', D, 'Bash', null],
        ['AC3.3', null, { allowEnvFiles: true }, 'cat other/.env', D, 'Bash', 'ask'],
        ['AC3.3', null, { allowEnvFiles: true }, 'cat be/.env other/.env', D, 'Bash', 'ask'],
        ['AC3.3', ENV_D, { allowEnvFiles: false }, 'cat be/.env', D, 'Bash', 'ask'],
        ['AC3.4', ENV_D, null, 'cat be/id_rsa', D, 'Bash', 'ask'],
        ['AC3.4', ENV_D, null, 'cat be/credentials.json', D, 'Bash', 'ask'],
        ['AC3.10', ENV_D, null, 'cat be/.env $X/.env', D, 'Bash', 'ask'],
        ['AC3.10', ENV_D, null, `cat ${['s1', 's2', 's3', 's4', 's5'].map((n) => `${n}/.env`).join(' ')}`, D, 'Bash', 'ask'],
        ['AC3.10', ENV_D, null, 'cat be/.env', D, 'Bash', null],
        ['AC3.11', ENV_D, null, 'cat */.env', D, 'Bash', null],
        ['AC3.11', ENV_D, null, 'grep -r KEY --include=*.env .', D, 'Bash', null],
      ];
      for (const [ac, gcfg, proj, command, cwd, tool, want] of rows) {
        setG(gcfg);
        if (proj) writeJson(projBE, proj); else fs.rmSync(path.join(BE, '.claude'), { recursive: true, force: true });
        const r = bashCall(command, cwd, 'default', G, tool);
        ok(dec(r) === want, `${ac}: ${tool} \`${command}\` cwd ${path.basename(cwd)} → ${want} (được ${JSON.stringify(r)?.slice(0, 200)})`);
      }
      fs.rmSync(path.join(BE, '.claude'), { recursive: true, force: true });
      // UNC: hỏi bằng so chuỗi, không chạm hệ thống file hay git (đếm lời gọi qua seam allowEnv và reader)
      setG(ENV_D);
      for (const [command, tool] of [['cat //host/share/.env', 'Bash'], ['Get-Content \\\\host\\share\\.env', 'PowerShell'], ['Get-Content FileSystem::\\\\host\\share\\.env', 'PowerShell']]) {
        let calls = 0;
        const count = (fn) => (...a) => { calls++; return fn(...a); };
        const r = bashCall(command, D, 'default', G, tool, { allowEnv: count(() => true), reader: count(() => null) });
        ok(dec(r) === 'ask' && calls === 0, `AC3.10: ${tool} \`${command}\` → ask, 0 lời gọi allowEnv/reader (được ${dec(r)}, ${calls} lời gọi)`);
      }
    }

    // ── R35 hồi quy: scope <BE> bật allowEnvFiles không mở .env của thư mục anh em <D>/other qua glob, brace, -C hay thư mục tìm
    {
      fs.mkdirSync(path.join(BE, 'sub'), { recursive: true });
      setG({ scopes: { [BE]: { allowEnvFiles: true } } });
      const rows = [
        ...[
          'cat ../*/.env', 'cat ../o*/.env', 'cat {../other,.}/.env', 'git -C ../other show HEAD:.env', 'tar -C ../other -cf - .env',
          'tar --directory=../other -cf - .env', 'tar -C../other -cf - .env', 'find ../other -name .env', 'find {..,.} -name .env', 'find .* -name .env', 'grep -r KEY ../other --include=.env',
          'GIT_DIR=../other/.git git show HEAD:.env', 'git -c core.worktree=../other diff -- .env', 'echo ../other | xargs -I{} cat {}/.env',
        ].map((c) => ['Bash', c, 'ask']),
        ...[
          'Get-Content ../*/.env', 'git -C ../other show HEAD:.env', 'Get-ChildItem ../other -Recurse -Filter .env', 'gc .env,../other/.env', "'.env','../other/.env' | gc",
          'gci ../other -Force | ? Name -eq .env | gc',
        ].map((c) => ['PowerShell', c, 'ask']),
        ...[
          'cat .env', 'cat */.env', 'cat sub/*/.env', 'cat {sub,.}/.env', 'find . -name .env', 'find sub -name .env', 'git show HEAD:.env', 'git -C sub show HEAD:.env',
          'tar -C sub -cf - .env', "grep -E 'x$' .env", "sed -i 's/^A=.*$/A=1/' .env", 'cat .env > /dev/null', "awk -F= '{print $1}' .env",
          'cat .env src/a.js lib/b.js test/c.js docs/d.md',
        ].map((c) => ['Bash', c, null]),
        ...['Get-Content .env', 'Get-Content sub/*/.env'].map((c) => ['PowerShell', c, null]),
      ];
      for (const [tool, command, want] of rows) {
        const r = bashCall(command, BE, 'default', G, tool);
        ok(dec(r) === want, `R35 anh em: ${tool} \`${command}\` cwd be → ${want} (được ${dec(r)})`);
      }
      // `/\srv` và `\/srv` resolve thành UNC: hỏi mà không tra allowEnv/reader.
      for (const [command, tool] of [["find '/\\srv\\share' -name .env", 'Bash'], ['Get-ChildItem \\/srv/share -Filter .env', 'PowerShell']]) {
        let calls = 0;
        const count = (fn) => (...a) => { calls++; return fn(...a); };
        const r = bashCall(command, BE, 'default', G, tool, { allowEnv: count(() => true), reader: count(() => null) });
        ok(dec(r) === 'ask' && calls === 0, `R35 anh em UNC: ${tool} \`${command}\` → ask, 0 lời gọi (được ${dec(r)}, ${calls})`);
      }
    }

    // ── AC2.1: giao mcpAllow rỗng giữa các tầng → không server nào được phép (fail-closed); đối chứng giao không rỗng
    {
      const mcp = await hook('guard-mcp.mjs');
      const call = (srv) => dec(mcp.decide({ tool_name: `mcp__${srv}__x`, tool_input: {}, cwd: BE, permission_mode: 'default' }, { globalFile: G }));
      const projBE = path.join(BE, '.claude', 'aip-gate.json');
      setG({ mcpAllow: ['a'] });
      writeJson(projBE, { mcpAllow: ['b'] });
      const empty = ['a', 'b', 'z'].map(call);
      setG({ mcpAllow: ['a', 'b'] });
      writeJson(projBE, { mcpAllow: ['b'] });
      const inter = ['a', 'b'].map(call);
      fs.rmSync(path.join(BE, '.claude'), { recursive: true, force: true });
      ok(JSON.stringify(empty) === '["deny","deny","deny"]' && JSON.stringify(inter) === '["deny",null]', `AC2.1: giao rỗng deny cả a/b/z (${empty}); giao ['b'] → a deny, b qua (${inter})`);
    }

    // ── AC1.5: globalFile trỏ tới file không tồn tại đi đúng đường cũ như globalFile undefined (cùng kết quả, cùng số lời gọi tracked)
    {
      const cfg = await hook('gate-config.mjs');
      const projBE = path.join(BE, '.claude', 'aip-gate.json');
      writeJson(projBE, { allowEnvFiles: true, mcpAllow: ['m'] });
      const run = (globalFile) => {
        let n = 0;
        const tracked = () => { n++; return false; };
        const opts = globalFile === undefined ? { tracked } : { tracked, globalFile };
        const out = [
          JSON.stringify(cfg.resolveGate(BE, opts)?.config),
          JSON.stringify(cfg.gateForGuard(BE, opts).gate?.config),
          cfg.envFilesAllowed(BE, opts),
        ];
        return { out, n };
      };
      const base = run(undefined);
      for (const [name, g] of [['đường dẫn không tồn tại', path.join(tmp, 'khong-co.json')], ['null', null]]) {
        const r = run(g);
        ok(JSON.stringify(r) === JSON.stringify(base) && base.n > 0, `AC1.5: globalFile ${name} → cùng kết quả và cùng số lời gọi tracked như undefined (${r.n} / ${base.n})`);
      }
      fs.rmSync(path.join(BE, '.claude'), { recursive: true, force: true });
    }

    // ── R35 (F2): token đã parse không bị tách lại theo khoảng trắng; đường dẫn tuyệt đối ngoài scope có dấu cách/ngoặc/@ phải hỏi
    {
      const spaced = path.join(tmp, 'My Docs (x86)', 'a@corp');
      fs.mkdirSync(spaced, { recursive: true });
      setG(ENV_D);
      const abs = fwd(path.join(spaced, '.env'));
      const rows = [
        ['Bash', `cat "${abs}"`],
        ['Bash', `cat --file="${abs}"`],
        ['Bash', `cat < "${abs}"`],
        ['PowerShell', `Get-Content "${path.join(spaced, '.env')}"`],
        ['PowerShell', `Get-Content -Path:"${path.join(spaced, '.env')}"`],
        ['PowerShell', 'Get-Content Microsoft.PowerShell.Core\\FileSystem::\\\\host\\share\\.env'],
        ['PowerShell', 'Get-Content -Path:\\\\host\\share\\.env'],
        // Hồi quy: token có khoảng trắng, `<` giữa token hay nhiều `=` không được lột thành đường dẫn trong scope.
        ['Bash', 'sh -c "cat ../other/.env"'],
        ['Bash', 'bash -c "cat be/.env ../other/.env"'],
        ['Bash', 'cat x<../other/.env'],
        ['Bash', 'cat --opt=a=../other/.env'],
        ['Bash', 'cat X=Y=../other/.env'],
      ];
      for (const [tool, command] of rows) {
        let calls = 0;
        const count = (fn) => (...a) => { calls++; return fn(...a); };
        const unc = command.includes('host');
        const r = bashCall(command, D, 'default', G, tool, unc ? { allowEnv: count(() => true), reader: count(() => null) } : {});
        ok(dec(r) === 'ask' && (!unc || calls === 0), `R35/AC3.10: ${tool} \`${command}\` → ask (được ${dec(r)}, ${calls} lời gọi allowEnv/reader)`);
      }
    }

    // ── Win32 bỏ dấu chấm/cách cuối mỗi thành phần đường dẫn: `aip-gate.json.` ghi đè `aip-gate.json`; cùng họ với .env/khoá
    {
      const cfgRows = ['.claude/aip-gate.json.', '".claude/aip-gate.json "', '.claude/aip-gate.json...', '.claude/settings.json.', '.claude/settings.local.json.', `${fwd(G)}.`, `${fwd(G)}...`];
      const cfgSafe = ['.claude/aip-gate.json.bak', '.claude/aip-gate.jsonx'];
      const modes = [['guarded', 'default', 'ask'], ['confined', BYPASS, 'deny'], ['open', BYPASS, 'deny']];
      for (const [mode, perm, want] of modes) {
        setG({ scopes: { [D]: { mode } } });
        for (const f of cfgRows) {
          const r = bashCall(`echo {} > ${f}`, D, perm);
          ok(dec(r) === want, `Win32: ${mode} \`echo {} > ${f}\` → ${want} (được ${dec(r)})`);
        }
        for (const f of cfgSafe) ok(dec(bashCall(`echo {} > ${f}`, D, perm)) === null, `Win32: ${mode} \`echo {} > ${f}\` → null`);
      }
      setG(null);
      for (const c of ['cat .env.', 'cat ".env "', 'cat id_rsa.', 'cat id_rsa...', 'cat a.pem.']) {
        ok(dec(bashCall(c, D)) === 'ask', `Win32: \`${c}\` → ask (được ${dec(bashCall(c, D))})`);
      }
      for (const c of ['cat .env.example', 'cat id_rsa.pub']) ok(dec(bashCall(c, D)) === null, `Win32: \`${c}\` → null`);
    }

    // ── Hồi quy F1 (Task 2): file project hỏng dưới scope không được để scope nới quyền (ràng buộc "lỗi khi đọc tầng → hỏi nhiều hơn")
    {
      setG({ scopes: { [D]: { mode: 'confined', allowEnvFiles: true } } });
      const envRead = (perm) => dec(fileCall('Read', { file_path: path.join(BE, '.env') }, BE, perm));
      const control = [envRead(BYPASS), envRead()];
      writeJson(path.join(BE, '.claude', 'aip-gate.json'), '{ hỏng');
      const broken = [envRead(BYPASS), envRead(), dec(fileCall('Write', { file_path: path.join(X, 'y') }, BE, BYPASS))];
      fs.rmSync(path.join(BE, '.claude'), { recursive: true, force: true });
      ok(JSON.stringify(control) === '[null,null]' && JSON.stringify(broken) === '["deny","deny",null]',
        `AC1.4: file project hỏng dưới scope → guarded, allowEnvFiles của scope không áp (đối chứng ${control}, hỏng ${broken})`);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
