// Contract hook guard-mcp: cổng allow/deny theo server MCP qua mcpAllow/mcpDeny trong aip-gate.json.
export default async function run({ ok, ctx }) {
  const { fs, path, os, execFileSync, pathToFileURL, CORE_DIR, checkHooksJson, claudeDir } = ctx;
  const hooksDir = path.join(CORE_DIR, 'hooks');
  const script = path.join(hooksDir, 'scripts', 'guard-mcp.mjs');

  const obj = JSON.parse(fs.readFileSync(path.join(hooksDir, 'hooks.json'), 'utf8'));
  const entry = (obj.hooks.PreToolUse || []).find((e) => e.matcher === 'mcp__.*');
  ok(!!entry && /guard-mcp\.mjs$/.test(entry.hooks?.[0]?.args?.[0] || ''), 'AC2.1: hooks.json có PreToolUse matcher mcp__.* trỏ guard-mcp.mjs');
  ok(checkHooksJson(obj, { scriptsExist: (rel) => fs.existsSync(path.join(hooksDir, rel)) }).length === 0, 'AC2.1: hooks.json qua checkHooksJson không lỗi');
  if (fs.existsSync(claudeDir)) {
    ok(fs.existsSync(path.join(claudeDir, 'plugins', 'core', 'hooks', 'scripts', 'guard-mcp.mjs')), 'AC2.1: build claude ship guard-mcp.mjs');
  }

  const { decide, parseMcpTool } = await import(pathToFileURL(script).href);
  const call = (tool, config) => decide({ tool_name: tool, cwd: '.' }, { config });

  ok(parseMcpTool('mcp__a__t')?.server === 'a' && parseMcpTool('mcp__plugin_p_a__t')?.server === 'plugin:p:a'
    && parseMcpTool('mcp__my_server__t')?.server === 'my_server', 'parseMcpTool: server thường, plugin, có dấu gạch dưới');
  ok(parseMcpTool('mcp__a__b__c')?.server === 'a' && parseMcpTool('mcp__plugin_p_my_server__t')?.server === 'plugin:p:my_server'
    && parseMcpTool('mcp__plugin_x__t')?.server === 'plugin_x', 'AC2.3: parseMcpTool tool chứa __, server plugin có dấu gạch dưới, plugin thiếu phần server → tên thường');
  ok(['mcp__', 'mcp__a', 'mcp____t', 'Bash', ''].every((n) => parseMcpTool(n) === null), 'AC2.5: parseMcpTool tên hỏng/không phải MCP → null');

  ok(call('mcp__a__t', null) === null && call('mcp__a__t', {}) === null, 'AC2.2: không cấu hình (null, {}) → không quyết định');

  const table = [
    ['AC2.3: mcpAllow chặn server ngoài danh sách', { mcpAllow: ['a'] }, 'mcp__b__t', true],
    ['AC2.3: mcpAllow cho server trong danh sách', { mcpAllow: ['a'] }, 'mcp__a__t', false],
    ['AC2.3: plugin server trong mcpAllow', { mcpAllow: ['plugin:p:a'] }, 'mcp__plugin_p_a__t', false],
    ['AC2.3: plugin server ngoài mcpAllow', { mcpAllow: ['plugin:p:a'] }, 'mcp__plugin_p_b__t', true],
    ['AC2.3: server có dấu gạch dưới', { mcpAllow: ['my_server'] }, 'mcp__my_server__t', false],
    ['AC2.4: mcpDeny thắng mcpAllow', { mcpAllow: ['a'], mcpDeny: ['a'] }, 'mcp__a__t', true],
    ['AC2.4: mcpDeny đơn lẻ chặn đúng server', { mcpDeny: ['a'] }, 'mcp__a__t', true],
    ['AC2.4: mcpDeny đơn lẻ không chặn server khác', { mcpDeny: ['a'] }, 'mcp__b__t', false],
    ['AC2.5: mcpAllow sai kiểu (chuỗi) → bỏ qua', { mcpAllow: 'a' }, 'mcp__b__t', false],
    ['AC2.5: mcpAllow toàn phần tử không phải chuỗi → bỏ qua', { mcpAllow: [1] }, 'mcp__b__t', false],
    ['AC2.5: mcpAllow null → bỏ qua', { mcpAllow: null }, 'mcp__b__t', false],
    ['AC2.5: mảng lẫn kiểu: chỉ giữ chuỗi', { mcpAllow: ['a', 1] }, 'mcp__b__t', true],
    ['AC2.5: tên tool hỏng mcp__', { mcpAllow: ['a'] }, 'mcp__', false],
    ['AC2.5: tên tool thiếu phần tool mcp__a', { mcpDeny: ['a'] }, 'mcp__a', false],
    ['AC2.5: tool không phải MCP', { mcpAllow: ['a'] }, 'Bash', false],
    ['AC2.3: server thường tên plugin_acme_docs bị phân loại plugin:acme:docs nên không khớp tên trần', { mcpAllow: ['plugin_acme_docs'] }, 'mcp__plugin_acme_docs__t', true],
    ['AC2.3: tên plugin chứa "_" (giới hạn đã nêu): fail-closed với mcpAllow', { mcpAllow: ['plugin:my_plugin:docs'] }, 'mcp__plugin_my_plugin_docs__t', true],
    ['AC2.3: phần tử có khoảng trắng hai đầu vẫn khớp (mcpAllow)', { mcpAllow: [' a '] }, 'mcp__a__t', false],
    ['AC2.4: phần tử có khoảng trắng hai đầu vẫn khớp (mcpDeny)', { mcpDeny: ['  a  '] }, 'mcp__a__t', true],
    ['AC2.5: phần tử chỉ có khoảng trắng bị bỏ → mcpAllow coi như không khai báo', { mcpAllow: ['  '] }, 'mcp__b__t', false],
    ['AC2.3: tên phân biệt hoa thường (mcpAllow)', { mcpAllow: ['A'] }, 'mcp__a__t', true],
    ['AC2.4: tên phân biệt hoa thường (mcpDeny không chặn khác hoa thường)', { mcpDeny: ['A'] }, 'mcp__a__t', false],
  ];
  for (const [name, cfg, tool, deny] of table) {
    const r = call(tool, cfg);
    ok(deny ? r?.decision === 'deny' && typeof r.reason === 'string' && r.reason.length > 0 : r === null, name);
  }
  const reason = call('mcp__b__t', { mcpAllow: ['a'] })?.reason || '';
  ok(reason.includes('b') && /mcpAllow/.test(reason), 'AC2.3: lý do nêu server bị chặn và khoá cần sửa');
  ok(/mcpDeny/.test(call('mcp__a__t', { mcpDeny: ['a'] })?.reason || ''), 'AC2.4: lý do deny nêu mcpDeny');

  // AC10.1: start_session không truyền model sẽ kế thừa model của phiên cha (opus); chặn trừ offer (người dùng chọn sau) và proposal_id (đã có brief)
  const START = 'mcp__ccd_session__start_session';
  const start = (tool_input, tool = START, config = null) => decide({ tool_name: tool, tool_input, cwd: '.' }, { config });
  const startCases = [
    ['thiếu model, own_initiative', { initiation: 'own_initiative', prompt: 'x' }, START, true],
    ['thiếu model, user_asked', { initiation: 'user_asked', prompt: 'x' }, START, true],
    ['thiếu model, không có initiation', { prompt: 'x' }, START, true],
    ['thiếu tool_input', undefined, START, true],
    ['model rỗng coi như thiếu', { initiation: 'own_initiative', model: '' }, START, true],
    ['có model sonnet', { initiation: 'own_initiative', model: 'sonnet' }, START, false],
    ['có model opus tường minh', { initiation: 'user_asked', model: 'opus' }, START, false],
    ['initiation offer, thiếu model', { initiation: 'offer', prompt: 'x' }, START, false],
    ['có proposal_id, thiếu model', { proposal_id: 'p1' }, START, false],
    ['tool khác của cùng server', { initiation: 'own_initiative' }, 'mcp__ccd_session__list_start_targets', false],
    ['tool server khác tên start_session', { initiation: 'own_initiative' }, 'mcp__other__start_session', false],
  ];
  for (const [name, input, tool, deny] of startCases) {
    const r = start(input, tool);
    ok(deny ? r?.decision === 'deny' && /model/.test(r.reason) && /sonnet/.test(r.reason) : r === null, `AC10.1: start_session ${name}`);
  }
  ok(start({ initiation: 'own_initiative' }, START, { mcpAllow: ['ccd_session'] })?.decision === 'deny', 'AC10.1: chặn kể cả khi mcpAllow cho phép server');
  ok(start({ initiation: 'own_initiative', model: 'sonnet' }, START, { mcpDeny: ['ccd_session'] })?.decision === 'deny', 'AC10.1: mcpDeny vẫn chặn khi có model (không đổi)');

  // 12-21: lệnh claude qua công cụ terminal phải mang cờ permission của phiên cha.
  const TERM = 'mcp__terminal__run_in_terminal';
  const term = (command, mode, config = null, tool = TERM, extra = {}) => decide({
    tool_name: tool, tool_input: { command, ...extra }, cwd: '.', permission_mode: mode,
  }, { config });
  const flagCases = [
    ['AC3.1: bypass + --dangerously-skip-permissions', 'claude --dangerously-skip-permissions "x"', 'bypassPermissions', false, ''],
    ['AC3.1: bypass + --permission-mode bypassPermissions', 'claude --permission-mode bypassPermissions "x"', 'bypassPermissions', false, ''],
    ['AC3.1: bypass thiếu cờ', 'claude "x"', 'bypassPermissions', true, '--dangerously-skip-permissions'],
    ['AC3.1: bypass nâng quyền khi cha default', 'claude --dangerously-skip-permissions "x"', 'default', true, '--dangerously-skip-permissions'],
    ['AC3.1: default không cờ', 'claude "x"', 'default', false, ''],
    ['AC3.1: acceptEdits đúng cờ', 'claude --permission-mode acceptEdits "x"', 'acceptEdits', false, ''],
    ['AC3.1: acceptEdits cờ dạng =', 'claude --permission-mode=acceptEdits "x"', 'acceptEdits', false, ''],
    ['AC3.1: acceptEdits thiếu cờ', 'claude "x"', 'acceptEdits', true, '--permission-mode acceptEdits'],
    ['AC3.1: plan nhận cờ acceptEdits', 'claude --permission-mode acceptEdits "x"', 'plan', true, '--permission-mode plan'],
    ['AC3.1: hai cờ trái nghĩa', 'claude --dangerously-skip-permissions --permission-mode plan "x"', 'bypassPermissions', true, '--dangerously-skip-permissions'],
  ];
  for (const [name, command, mode, deny, flag] of flagCases) {
    const r = term(command, mode);
    ok(deny ? r?.decision === 'deny' && r.reason.includes(flag) : r === null, `12-21 ${name}`);
  }
  ok(term('npm run dev', 'bypassPermissions') === null, '12-21 AC3.2: lệnh không bắt đầu bằng claude → null');
  ok(term('claude "x"', undefined) === null, '12-21 AC3.2: thiếu permission_mode → null');
  ok(term('claude "x"', 'khongCoMode') === null, '12-21 AC3.2: mode ngoài bảng → null');
  ok(term('claude "x"', 'bypassPermissions', null, 'mcp__terminal__list_terminal_tabs') === null,
    '12-21 AC3.2: tool khác cùng server → null');
  ok(term('claude "x"', 'bypassPermissions', null, 'mcp__other__run_in_terminal')?.decision === 'deny',
    '12-21 AC3.2: tool __run_in_terminal của server khác vẫn xét');
  ok(term('Claude.exe "x"', 'bypassPermissions')?.decision === 'deny', '12-21 Q4: Claude.exe được xét như claude');
  ok(term('claude "x"', 'bypassPermissions', null, TERM, { tab_id: 'tab-1' })?.decision === 'deny',
    '12-21 Q4: có tab_id thay cwd vẫn xét');
  ok(term('claude "x"', 'bypassPermissions', { mode: 'open' }) === null,
    '12-21 AC3.3: phiên bypass ở mode open bỏ qua kiểm cờ');
  ok(term('claude "x"', 'bypassPermissions', { mode: 'open', mcpDeny: ['terminal'] })?.decision === 'deny',
    '12-21 AC3.3: mcpDeny chặn server terminal dù mode open bỏ qua kiểm cờ');

  const run = (stdin, cwd) => execFileSync('node', [script], { input: stdin, encoding: 'utf8', cwd, stdio: ['pipe', 'pipe', 'ignore'] });
  ok(run('') === '' && run('nope') === '' && run('{}') === '', 'AC2.5: CLI input rỗng/hỏng/{} → exit 0, không in gì');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-mcp-'));
  try {
    const repo = path.join(tmp, 'repo');
    const plain = path.join(tmp, 'plain');
    fs.mkdirSync(path.join(repo, '.claude'), { recursive: true });
    fs.mkdirSync(plain);
    execFileSync('git', ['init', '-q', repo]);
    fs.writeFileSync(path.join(repo, '.claude', 'aip-gate.json'), '﻿' + JSON.stringify({ mcpAllow: ['a'] }));
    const payload = (cwd) => '﻿' + JSON.stringify({ tool_name: 'mcp__b__t', cwd });
    const out = JSON.parse(run(payload(repo), repo) || '{}');
    ok(out.hookSpecificOutput?.hookEventName === 'PreToolUse' && out.hookSpecificOutput?.permissionDecision === 'deny'
      && /b/.test(out.hookSpecificOutput?.permissionDecisionReason || ''), 'AC2.3: CLI BOM stdin + aip-gate.json có BOM trong git repo → in JSON deny');
    ok(run(JSON.stringify({ tool_name: 'mcp__a__t', cwd: repo }), repo) === '', 'AC2.3: CLI server được phép → không in gì');
    fs.writeFileSync(path.join(repo, '.claude', 'aip-gate.json'), JSON.stringify({ mcpDeny: ['b'] }));
    const deny = JSON.parse(run(JSON.stringify({ tool_name: 'mcp__b__t', cwd: repo }), repo) || '{}');
    ok(deny.hookSpecificOutput?.permissionDecision === 'deny' && /mcpDeny/.test(deny.hookSpecificOutput?.permissionDecisionReason || ''), 'AC2.4: CLI mcpDeny trong git repo → in JSON deny');
    ok(run(JSON.stringify({ tool_name: 'mcp__a__t', cwd: repo }), repo) === '', 'AC2.4: CLI mcpDeny không chặn server khác → không in gì');
    ok(run(payload(plain), plain) === '', 'AC2.2: CLI thư mục không phải git → không in gì');
    const termCli = run(JSON.stringify({ tool_name: TERM, tool_input: { command: 'claude "x"' }, cwd: plain, permission_mode: 'bypassPermissions' }), plain);
    const termOut = JSON.parse(termCli || '{}');
    ok(termOut.hookSpecificOutput?.permissionDecision === 'deny'
      && termOut.hookSpecificOutput?.permissionDecisionReason.includes('--dangerously-skip-permissions'),
    '12-21 AC3.4: CLI chặn claude thiếu cờ ở thư mục không phải git, lý do nêu cờ đúng');
    const sess = (tool_input) => JSON.stringify({ tool_name: START, tool_input, cwd: plain });
    const sd = JSON.parse(run(sess({ initiation: 'own_initiative' }), plain) || '{}');
    ok(sd.hookSpecificOutput?.permissionDecision === 'deny' && /model/.test(sd.hookSpecificOutput?.permissionDecisionReason || ''), 'AC10.1: CLI start_session thiếu model, không có aip-gate.json → deny');
    ok(run(sess({ initiation: 'own_initiative', model: 'sonnet' }), plain) === '', 'AC10.1: CLI start_session có model → không in gì');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
