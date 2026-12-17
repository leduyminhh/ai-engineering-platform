// Contract hook guard-agent: chặn một lần Agent thiếu `model` để subagent không kế thừa opus (request 2026-12-17-token-diet, part 01).
export default async function run({ ok, ctx }) {
  const { path, pathToFileURL, CORE_DIR } = ctx;
  const script = path.join(CORE_DIR, 'hooks', 'scripts', 'guard-agent.mjs');
  const { decide } = await import(pathToFileURL(script).href);

  const mkDeps = ({ config = null, boom = null, marks = new Set() } = {}) => {
    const guard = (name, fn) => (...a) => { if (boom === name) throw new Error('boom ' + name); return fn(...a); };
    return {
      config,
      marks,
      tmpdir: guard('tmpdir', () => 'T'),
      marker: { has: guard('has', (m) => marks.has(m)), set: guard('set', (m) => { if (marks.has(m)) throw new Error('EEXIST'); marks.add(m); }) },
    };
  };
  const call = (tool_input, { tool = 'Agent', sid = 's1', extra = {}, deps = mkDeps() } = {}) =>
    decide({ tool_name: tool, tool_input, session_id: sid, cwd: '.', ...extra }, deps);
  const denied = (r) => r?.decision === 'deny' && typeof r.reason === 'string';

  // AC4.1: thiếu model, subagent_type vắng hoặc general-purpose → deny kèm lý do
  for (const tool of ['Agent', 'Task']) {
    for (const [name, ti] of [['vắng subagent_type', { description: 'd', prompt: 'p' }], ['general-purpose', { subagent_type: 'general-purpose', prompt: 'p' }], ['model rỗng', { subagent_type: 'general-purpose', model: '', prompt: 'p' }]]) {
      const r = call(ti, { tool, sid: `s-${tool}-${name}` });
      ok(denied(r), `AC4.1: ${tool} ${name}, thiếu model → deny`);
    }
  }
  {
    const r = call({ prompt: 'p' });
    const reason = r?.reason ?? '';
    ok(reason.length > 0 && reason.length <= 400, `AC4.1: lý do ≤ 400 ký tự (được ${reason.length})`);
    for (const w of ['model', 'haiku', 'sonnet', 'opus', 'không hỏi người dùng', 'agentModelGuard', 'gọi lại không truyền `model`']) ok(reason.includes(w), `AC4.1: lý do chứa "${w}"`);
  }

  // AC4.2: cùng (phiên, subagent_type) lần hai → null; subagent_type khác vẫn deny lần đầu
  {
    const deps = mkDeps();
    ok(denied(call({ prompt: 'p' }, { deps })), 'AC4.2: lần một deny');
    ok(call({ prompt: 'p' }, { deps }) === null, 'AC4.2: lần hai cùng phiên và cùng subagent_type → null (đường thoát khi công cụ lỗi với model)');
    ok(call({ subagent_type: 'general-purpose', prompt: 'p' }, { deps }) === null, 'AC4.2: vắng subagent_type được tính là general-purpose (cùng khoá dấu phiên)');
  }
  {
    const deps = mkDeps({ config: { agentModelTypes: ['Explore'] } });
    ok(denied(call({ subagent_type: 'general-purpose', prompt: 'p' }, { deps })), 'AC4.2: general-purpose lần đầu deny');
    ok(denied(call({ subagent_type: 'Explore', prompt: 'p' }, { deps })), 'AC4.2: subagent_type khác (Explore, qua agentModelTypes) vẫn deny lần đầu');
    ok(call({ subagent_type: 'Explore', prompt: 'p' }, { deps }) === null, 'AC4.2: Explore lần hai → null');
    ok(denied(call({ subagent_type: 'general-purpose', prompt: 'p' }, { sid: 's-other', deps })), 'AC4.2: phiên khác có dấu riêng');
    ok(call({ subagent_type: 'Plan', prompt: 'p' }, { deps }) === null, 'AC4.3: subagent_type ngoài danh sách (Plan) → không chặn');
  }

  // AC4.3: có model, hoặc subagent_type của plugin → null
  ok(call({ subagent_type: 'general-purpose', model: 'sonnet', prompt: 'p' }) === null, 'AC4.3: có model → null');
  ok(call({ model: 'haiku', prompt: 'p' }) === null, 'AC4.3: có model, vắng subagent_type → null');
  ok(call({ subagent_type: 'backend:backend-fixer', prompt: 'p' }) === null, 'AC4.3: subagent_type có tiền tố plugin → null');
  ok(call({ subagent_type: 'Explore', prompt: 'p' }) === null, 'AC4.3: agent dựng sẵn khác không bị chặn theo mặc định');
  ok(call({ prompt: 'p' }, { tool: 'Bash' }) === null && call({ prompt: 'p' }, { tool: 'mcp__a__b' }) === null, 'AC4.3: tool khác Agent/Task → null');

  // Khoá agentModelGuard và mode
  {
    ok(call({ prompt: 'p' }, { deps: mkDeps({ config: { agentModelGuard: 'off' } }) }) === null, 'AC4.4: agentModelGuard "off" → null');
    const d = mkDeps({ config: { agentModelGuard: 'deny' } });
    ok(denied(call({ prompt: 'p' }, { deps: d })) && denied(call({ prompt: 'p' }, { deps: d })), 'AC4.4: "deny" → deny mọi lần');
    for (const v of ['kỳ-lạ', 5, null, true, 'ASK', 'ask']) {
      const dd = mkDeps({ config: { agentModelGuard: v } });
      const first = call({ prompt: 'p' }, { deps: dd });
      ok(denied(first) && call({ prompt: 'p' }, { deps: dd }) === null && first.decision !== 'ask', `AC4.4: giá trị ${JSON.stringify(v)} coi như once, không bao giờ ask`);
    }
    const open = (permission_mode) => call({ prompt: 'p' }, { extra: { permission_mode }, deps: mkDeps({ config: { mode: 'open' } }) });
    ok(open('bypassPermissions') === null, 'AC4.4: mode open + bypassPermissions → bỏ guard');
    ok(denied(open('default')), 'AC4.4: mode open nhưng phiên không bypass → vẫn guard');
    const conf = call({ prompt: 'p' }, { extra: { permission_mode: 'bypassPermissions' }, deps: mkDeps({ config: { mode: 'confined' } }) });
    ok(denied(conf), 'AC4.4: mode confined vẫn guard (chỉ open bỏ)');
    ok(call({ prompt: 'p' }, { deps: mkDeps({ config: { agentModelTypes: 'sai-kieu' } }) }) !== undefined, 'AC4.4: agentModelTypes sai kiểu không ném');
    const typed = mkDeps({ config: { agentModelTypes: ['Explore', 5, ' Plan '] } });
    ok(denied(call({ subagent_type: 'Plan', prompt: 'p' }, { deps: typed })), 'AC4.4: agentModelTypes chỉ nhận chuỗi, cắt khoảng trắng hai đầu');
  }

  // AC4.5: lỗi → không in; dấu phiên chỉ ở tmpdir/aip-agent-guard
  {
    for (const boom of ['tmpdir', 'has', 'set']) {
      let res;
      let threw = false;
      try { res = call({ prompt: 'p' }, { deps: mkDeps({ boom }) }); } catch { threw = true; }
      ok(!threw && res === null, `AC4.5: ${boom} ném lỗi → không in, không ném`);
    }
    const deps = mkDeps();
    call({ prompt: 'p' }, { deps });
    const marks = [...deps.marks];
    ok(marks.length === 1 && marks[0].startsWith(path.join('T', 'aip-agent-guard') + path.sep) && marks[0].includes('s1'), `AC4.5: dấu phiên ở <tmpdir>/aip-agent-guard/<sid>-<type> (${marks})`);
    ok(call({ prompt: 'p' }, { extra: { session_id: undefined }, deps: mkDeps() }) === null, 'AC4.5: thiếu session_id ở chế độ once → null (không có khoá để nhớ, tránh lặp deny)');
    ok(decide(null, mkDeps()) === null && decide({}, mkDeps()) === null && decide({ tool_name: 'Agent' }, {}) === null, 'AC4.5: input null/rỗng, deps rỗng → null');
  }

  // Tiến trình thật
  {
    const { fs, os, execFileSync } = ctx;
    const cwd = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'aip-ga-')));
    const sid = 'gacontract-' + Math.random().toString(36).slice(2);
    const markerDir = path.join(os.tmpdir(), 'aip-agent-guard');
    const exec = (stdin) => execFileSync(process.execPath, [script], { input: stdin, encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] });
    try {
      const stdin = JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Agent', tool_input: { description: 'd', prompt: 'p', subagent_type: 'general-purpose' }, session_id: sid, cwd });
      const out = exec(stdin);
      let parsed = null;
      try { parsed = JSON.parse(out); } catch { /* ok báo lỗi */ }
      const hso = parsed?.hookSpecificOutput;
      ok(hso?.hookEventName === 'PreToolUse' && hso.permissionDecision === 'deny' && hso.permissionDecisionReason?.includes('model'), 'AC4.1: tiến trình thật in hookSpecificOutput deny kèm lý do');
      ok(fs.existsSync(path.join(markerDir, `${sid}-general-purpose`)), 'AC4.5: tiến trình thật tạo dấu phiên ở <tmpdir>/aip-agent-guard/');
      ok(exec(stdin) === '', 'AC4.2: tiến trình thật lần hai cùng phiên → stdout rỗng');
      ok(exec('không phải json {{{') === '' && exec('') === '', 'AC4.5: stdin hỏng hoặc rỗng → stdout rỗng, thoát 0');
    } finally {
      for (const f of fs.existsSync(markerDir) ? fs.readdirSync(markerDir) : []) if (f.startsWith(sid)) fs.rmSync(path.join(markerDir, f), { force: true });
      fs.rmSync(cwd, { recursive: true, force: true });
    }
  }
}
