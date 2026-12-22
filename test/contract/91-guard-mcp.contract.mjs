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
  // 12-22: hai cờ trái nghĩa → lý do nêu đủ cờ bypass và cờ permission-mode đã thấy.
  const bothFlags = term('claude --dangerously-skip-permissions --permission-mode plan "x"', 'bypassPermissions');
  ok(bothFlags?.decision === 'deny' && bothFlags.reason.includes('--dangerously-skip-permissions') && bothFlags.reason.includes('--permission-mode plan'),
    '12-22: hai cờ trái nghĩa ở phiên bypass → lý do nêu cả --dangerously-skip-permissions và --permission-mode plan');
  // 12-22: server bị chặn tường minh qua mcpDeny thì lý do nêu mcpDeny, không phải lý do cờ.
  const denyBeforeMismatch = term('claude "x"', 'bypassPermissions', { mcpDeny: ['terminal'] });
  ok(denyBeforeMismatch?.decision === 'deny' && /mcpDeny/.test(denyBeforeMismatch.reason) && !/dangerously/.test(denyBeforeMismatch.reason),
    '12-22: server terminal trong mcpDeny + lệnh lệch cờ → lý do nêu mcpDeny, không phải lý do cờ');
  // 12-22: --permission-mode default tương đương không cờ; chữ trong prompt không bị đọc thành cờ.
  const moreFlagCases = [
    ['default + --permission-mode default → tương đương không cờ', 'claude --permission-mode default "x"', 'default', false, ''],
    ['acceptEdits + --permission-mode default vẫn deny', 'claude --permission-mode default "x"', 'acceptEdits', true, '--permission-mode acceptEdits'],
    ['chữ trong prompt không thành cờ bypass', 'claude "do --dangerously-skip-permissions now"', 'bypassPermissions', true, '--dangerously-skip-permissions'],
    ['chữ trong prompt không thành cờ mode', 'claude "use --permission-mode acceptEdits"', 'default', false, ''],
  ];
  for (const [name, command, mode, deny, flag] of moreFlagCases) {
    const r = term(command, mode);
    ok(deny ? r?.decision === 'deny' && r.reason.includes(flag) : r === null, `12-22 ${name}`);
  }
  // F1: giá trị của cờ khác (cách khoảng trắng) không được làm dừng quét cờ permission phía sau.
  const valueBeforeFlagCases = [
    ['giá trị --model trước --dangerously-skip-permissions, phiên default → deny', 'claude --model sonnet --dangerously-skip-permissions "x"', 'default', true, '--dangerously-skip-permissions'],
    ['giá trị --model trước --permission-mode plan, phiên default → deny', 'claude --model sonnet --permission-mode plan "x"', 'default', true, '--permission-mode plan'],
    ['giá trị --add-dir trước --dangerously-skip-permissions, phiên default → deny', 'claude --add-dir /tmp --dangerously-skip-permissions "x"', 'default', true, '--dangerously-skip-permissions'],
    ['giá trị --model trước --dangerously-skip-permissions, phiên bypass → đúng cờ nên cho qua', 'claude --model sonnet --dangerously-skip-permissions "x"', 'bypassPermissions', false, ''],
  ];
  for (const [name, command, mode, deny, flag] of valueBeforeFlagCases) {
    const r = term(command, mode);
    ok(deny ? r?.decision === 'deny' && r.reason.includes(flag) : r === null, `F1 ${name}`);
  }
  // F2: --permission-mode default sau một mode trước đó xoá mode đó (last-wins).
  const resetMode = term('claude --permission-mode plan --permission-mode default "x"', 'plan');
  ok(resetMode?.decision === 'deny' && resetMode.reason.includes('mang cờ (không cờ)') && resetMode.reason.includes('cờ đúng là --permission-mode plan'),
    'F2: --permission-mode default sau --permission-mode plan xoá mode đã thấy → phiên plan deny');
  // F3: giá trị cờ trong nháy (hoặc cờ sau prompt có nháy) không được làm dừng quét cờ permission phía sau.
  const quotedFlagCases = [
    ['giá trị --model trong nháy trước --dangerously-skip-permissions, phiên default → deny', 'claude --model "sonnet" --dangerously-skip-permissions "x"', 'default', true, '--dangerously-skip-permissions'],
    ['giá trị --add-dir có khoảng trắng trong nháy trước --dangerously-skip-permissions, phiên default → deny', 'claude --add-dir "C:/My Dir" --dangerously-skip-permissions "x"', 'default', true, '--dangerously-skip-permissions'],
    ['giá trị --model trong nháy trước --permission-mode plan, phiên default → deny', 'claude --model "sonnet" --permission-mode plan "x"', 'default', true, '--permission-mode plan'],
    ['cờ sau prompt trong nháy kép, phiên default → deny', 'claude "x" --dangerously-skip-permissions', 'default', true, '--dangerously-skip-permissions'],
  ];
  for (const [name, command, mode, deny, flag] of quotedFlagCases) {
    const r = term(command, mode);
    ok(deny ? r?.decision === 'deny' && r.reason.includes(flag) : r === null, `F3 ${name}`);
  }
  // F3: bypass + --permission-mode default vẫn tương đương bypass (default xoá mode đã thấy, cờ bypass còn nguyên).
  ok(term('claude --dangerously-skip-permissions --permission-mode default "x"', 'bypassPermissions') === null,
    'F3: bypass + --permission-mode default ở phiên bypass → cho qua');
  // F4: dấu nháy thoát \" trong chuỗi nháy kép không được mở lại nháy làm nuốt mất cờ phía sau.
  const escapedQuoteCases = [
    ['nháy thoát trong nháy kép trước --dangerously-skip-permissions, phiên default → deny', 'claude "say \\"" --dangerously-skip-permissions', 'default', true, '--dangerously-skip-permissions'],
    ['nháy thoát trong giá trị --model trước --dangerously-skip-permissions, phiên default → deny', 'claude --model "a\\"b" --dangerously-skip-permissions "x"', 'default', true, '--dangerously-skip-permissions'],
  ];
  for (const [name, command, mode, deny, flag] of escapedQuoteCases) {
    const r = term(command, mode);
    ok(deny ? r?.decision === 'deny' && r.reason.includes(flag) : r === null, `F4 ${name}`);
  }
  // F4: token nháy rỗng vẫn là token, chiếm giá trị --permission-mode để cờ kế tiếp không bị lệch tham số.
  ok(term('claude --permission-mode "" --dangerously-skip-permissions "x"', 'bypassPermissions') === null,
    'F4: --permission-mode "" rỗng rồi --dangerously-skip-permissions, phiên bypass → cho qua');
  // F4: đường dẫn Windows kết thúc bằng \ ngay trước nháy đóng không được coi \ là escape làm nuốt nháy và cờ phía sau.
  const trailingBackslash = term(String.raw`claude --add-dir "C:\work\" --dangerously-skip-permissions "x"`, 'default');
  ok(trailingBackslash?.decision === 'deny' && trailingBackslash.reason.includes('--dangerously-skip-permissions'),
    'F4: --add-dir đường dẫn Windows kết thúc bằng \\ trước nháy đóng, phiên default → deny nêu --dangerously-skip-permissions');
  // G3 minor: hợp cờ giữa hai cách tách — cờ bypass/mode đã thấy ở cách tách còn lại không được gây deny oan.
  ok(term(String.raw`claude --add-dir "C:\work\" --dangerously-skip-permissions "x"`, 'bypassPermissions') === null,
    'G3 minor: --add-dir đường dẫn Windows kết thúc bằng \\ trước --dangerously-skip-permissions, phiên bypass → cho qua');
  ok(term(String.raw`claude "say \" now" --permission-mode acceptEdits`, 'acceptEdits') === null,
    'G3 minor: nháy thoát ngay trước khoảng trắng trong prompt trước --permission-mode acceptEdits, phiên acceptEdits → cho qua');
  // F4: \" ngay trước khoảng trắng trong prompt vẫn là nháy thoát, không được đóng nháy để nuốt cờ phía sau.
  const escapedQuoteBeforeSpace = term(String.raw`claude "read \"file.txt\" please" --dangerously-skip-permissions "x"`, 'default');
  ok(escapedQuoteBeforeSpace?.decision === 'deny' && escapedQuoteBeforeSpace.reason.includes('--dangerously-skip-permissions'),
    'F4: nháy thoát ngay trước khoảng trắng trong prompt trước --dangerously-skip-permissions, phiên default → deny nêu --dangerously-skip-permissions');
  const escapedQuoteBeforeSpaceMode = term(String.raw`claude "say \" now" --permission-mode acceptEdits`, 'default');
  ok(escapedQuoteBeforeSpaceMode?.decision === 'deny' && escapedQuoteBeforeSpaceMode.reason.includes('--permission-mode acceptEdits'),
    'F4: nháy thoát ngay trước khoảng trắng trong prompt trước --permission-mode acceptEdits, phiên default → deny nêu --permission-mode acceptEdits');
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
