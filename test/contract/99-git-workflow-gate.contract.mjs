// Contract cổng commit qua git-workflow: ghi dấu khi gọi Skill, guard-bash chặn commit thiếu dấu, session-start xoá dấu khi compact/clear (docs/requests/2026-12-10-commit-via-git-workflow).
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

export default async function run({ ok, ctx }) {
  const { fs, path, os, CORE_DIR, pathToFileURL, checkHooksJson } = ctx;
  const scripts = path.join(CORE_DIR, 'hooks', 'scripts');
  const markScript = path.join(scripts, 'mark-git-workflow.mjs');
  if (!fs.existsSync(markScript)) { ok(false, 'AC3.1: thiếu core/hooks/scripts/mark-git-workflow.mjs'); return; }
  const mark = await import(pathToFileURL(markScript).href);

  const sids = [];
  const newSid = () => { const s = randomUUID(); sids.push(s); return s; };
  const spawn = (script, input, cwd) => {
    const r = spawnSync(process.execPath, [script], { input, encoding: 'utf8', cwd });
    return { code: r.status, out: r.stdout, err: r.stderr };
  };
  const markHook = (obj, cwd) => spawn(markScript, typeof obj === 'string' ? obj : JSON.stringify(obj), cwd);
  const skillCall = (sid, skill, extra = {}) => ({ hook_event_name: 'PreToolUse', session_id: sid, tool_name: 'Skill', tool_input: { skill }, ...extra });

  try {
    // R3 — ghi dấu
    {
      const a = newSid(); markHook(skillCall(a, 'core:git-workflow'));
      const b = newSid(); markHook(skillCall(b, 'git-workflow'));
      const c = newSid(); markHook(skillCall(c, 'core:git-workflow', { agent_id: 'A' }));
      ok(mark.hasMark(a) && mark.hasMark(b), 'AC3.1: Skill core:git-workflow và git-workflow → có dấu main');
      ok(mark.hasMark(c, 'A') && !mark.hasMark(c), 'AC3.1: Skill trong subagent A → dấu của A, không có dấu main');
      const others = ['core:git-worktree', 'x:git-workflow-extra', 'git-workflow-extra'].map((s) => { const sid = newSid(); markHook(skillCall(sid, s)); return mark.hasMark(sid); });
      ok(others.every((x) => !x), 'AC3.1: skill khác (git-worktree, git-workflow-extra) → không ghi dấu');
      ok(!fs.existsSync(mark.markDir(newSid())), 'AC3.1: phiên chưa gọi skill → không có thư mục dấu');
    }
    {
      const s = newSid();
      markHook({ hook_event_name: 'UserPromptExpansion', session_id: s, prompt: '/core:git-workflow' });
      ok(mark.hasMark(s), 'AC3.2: UserPromptExpansion → dấu main');
    }
    {
      const bad = [markHook('{không phải json'), markHook({ hook_event_name: 'PreToolUse', tool_name: 'Skill', tool_input: { skill: 'core:git-workflow' } }), markHook('')];
      ok(bad.every((r) => r.code === 0 && r.out === '' && r.err === ''), 'AC3.3: stdin hỏng hoặc thiếu session_id → exit 0, stdout và stderr rỗng');
    }
    {
      const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-gwf-repo-'));
      try {
        spawnSync('git', ['init', '-q', repo]);
        const s = newSid();
        const r = markHook({ ...skillCall(s, 'core:git-workflow'), cwd: repo }, repo);
        const st = spawnSync('git', ['-C', repo, 'status', '--porcelain'], { encoding: 'utf8' });
        ok(r.code === 0 && mark.hasMark(s) && st.stdout === '' && !mark.markDir(s).startsWith(repo), 'AC3.4: hook không ghi vào cây làm việc');
      } finally { fs.rmSync(repo, { recursive: true, force: true }); }
    }

    // R5 — đăng ký
    {
      const hooks = JSON.parse(fs.readFileSync(path.join(CORE_DIR, 'hooks', 'hooks.json'), 'utf8'));
      const expected = { type: 'command', command: 'node', args: ['${CLAUDE_PLUGIN_ROOT}/hooks/scripts/mark-git-workflow.mjs'], timeout: 10 };
      const has = (ev, matcher) => (hooks.hooks[ev] || []).some((g) => g.matcher === matcher && g.hooks.length === 1 && JSON.stringify(g.hooks[0]) === JSON.stringify(expected));
      ok(has('PreToolUse', 'Skill') && has('UserPromptExpansion', '^(core:)?git-workflow$'), 'AC5.1: hooks.json đăng ký mark-git-workflow ở PreToolUse/Skill và UserPromptExpansion');
      ok((hooks.hooks.SessionStart || []).some((g) => g.hooks.some((h) => h.args?.[0]?.endsWith('session-start.mjs'))), 'AC5.1: SessionStart vẫn gọi session-start.mjs');
      ok(checkHooksJson(hooks, { scriptsExist: () => true }).length === 0, 'AC5.1: checkHooksJson nhận hooks.json có UserPromptExpansion');
    }

    // R1, R2, R6 — cổng trong guard-bash
    const guard = await import(pathToFileURL(path.join(scripts, 'guard-bash.mjs')).href);
    const proj = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-gwf-proj-'));
    try {
      const base = { currentBranch: () => 'feature/x', reader: () => null, allowEnv: () => false };
      const dec = (command, { sid, agent, tool = 'Bash', extra = {}, opts = {} } = {}) => guard.decide(
        { tool_name: tool, cwd: proj, tool_input: { command }, ...(sid ? { session_id: sid } : {}), ...(agent ? { agent_id: agent } : {}), ...extra },
        { ...base, ...opts });
      const gated = (r) => r?.decision === 'deny' && r.reason.includes('core:git-workflow') && r.reason.includes('compact');
      const writeMark = (sid, agent) => { fs.mkdirSync(mark.markDir(sid), { recursive: true }); fs.writeFileSync(mark.markFile(sid, agent), ''); };

      const s1 = newSid();
      ok(gated(dec('git commit -F m.txt', { sid: s1 })), 'AC1.1: chưa có dấu → git commit -F bị deny, lý do nêu core:git-workflow');
      const cli = spawnSync(process.execPath, [path.join(scripts, 'guard-bash.mjs')],
        { input: JSON.stringify({ tool_name: 'Bash', cwd: proj, session_id: s1, tool_input: { command: 'git commit -F m.txt' } }), encoding: 'utf8' });
      let out; try { out = JSON.parse(cli.stdout).hookSpecificOutput; } catch { out = null; }
      ok(cli.status === 0 && out?.permissionDecision === 'deny' && out.permissionDecisionReason.includes('core:git-workflow'), 'AC1.1: hook thật in JSON deny, exit 0');

      const s2 = newSid(); writeMark(s2);
      ok(dec('git commit -F m.txt', { sid: s2 }) === null, 'AC1.2: có dấu main → cổng không chặn');
      ok(dec('git commit -m "feat: x" -m "Co-Authored-By: a <b@c>"', { sid: s2 })?.reason?.includes('Co-Authored-By'), 'AC1.2: có dấu, Co-Authored-By vẫn bị deny');

      const s3 = newSid();
      ok(['git merge feature/x', 'git revert abc123', 'git cherry-pick abc123', 'git cherry-pick --continue'].every((c) => gated(dec(c, { sid: s3 }))),
        'AC1.3: merge, revert, cherry-pick, cherry-pick --continue chưa có dấu → deny');
      ok(['git merge --abort', 'git merge --quit', 'git cherry-pick --abort', 'git cherry-pick --skip'].every((c) => !gated(dec(c, { sid: s3 }))),
        'AC1.3: --abort, --quit, --skip → cổng không chặn');

      ok(gated(dec(`git -C ${proj} commit -F m.txt`, { sid: s3 })) && gated(dec(`cd ${proj} && git commit -F m.txt`, { sid: s3 })),
        'AC1.4: git -C <dir> commit và cd <dir> && git commit → deny');
      ok(['git commit -F m.txt', `git -C ${proj} commit -F m.txt`, `Set-Location ${proj}; git commit -F m.txt`].every((c) => gated(dec(c, { sid: s3, tool: 'PowerShell' }))),
        'AC1.4: tool PowerShell (commit, git -C, Set-Location; commit) → deny');

      ok(['echo "git commit -m x"', 'git status', 'git commit-tree abc123', 'git rebase main', 'git am patch.mbox'].every((c) => !gated(dec(c, { sid: s3 }))),
        'AC1.5: chuỗi trong nháy, status, commit-tree, rebase, am → cổng không chặn');

      const bypass = (mode) => dec('git commit -F m.txt', { sid: s3, extra: { permission_mode: 'bypassPermissions' }, opts: { config: { mode }, repoRoot: proj } });
      ok(bypass('open') === null, 'AC1.6: mode open + bypassPermissions → cổng không chặn');
      ok(gated(bypass('guarded')) && gated(bypass('confined')), 'AC1.6: guarded và confined → deny');

      ok(dec('git commit -F m.txt') === null, 'AC1.7: thiếu session_id → cổng không chặn');
      const boom = { hasMark: () => { throw new Error('io'); } };
      ok(dec('git commit -F m.txt', { sid: s3, opts: boom }) === null, 'AC1.7: lỗi đọc dấu → cổng không chặn');
      ok(dec('git commit -m "feat: x" -m "Co-Authored-By: a <b@c>"', { sid: s3, opts: boom })?.reason?.includes('Co-Authored-By'),
        'AC6.2: cổng ném lỗi → các kiểm khác vẫn chạy (Co-Authored-By deny)');

      // FS thật: FILE đúng chỗ markDir → stat ENOTDIR (POSIX); Windows trả ENOENT nên không tạo được lỗi I/O thật.
      if (process.platform === 'win32') {
        ok(true, 'AC1.7: bỏ qua ca FS thật trên Windows (đi xuyên file cho ENOENT, ACL deny không làm stat lỗi); ca seam hasMark ở trên vẫn chạy');
      } else {
        const sIo = newSid(); const blocker = mark.markDir(sIo);
        fs.mkdirSync(path.dirname(blocker), { recursive: true });
        fs.writeFileSync(blocker, '');
        try {
          const hook = markHook(skillCall(sIo, 'core:git-workflow'));
          ok(dec('git commit -F m.txt', { sid: sIo }) === null, 'AC1.7: thư mục dấu là file thường (lỗi I/O thật) → cổng không chặn');
          ok(hook.code === 0 && hook.err === '', 'AC3.3: thư mục dấu không ghi được → hook exit 0, stderr rỗng');
        } finally { fs.rmSync(blocker, { force: true }); }
      }

      const s4 = newSid(); writeMark(s4);
      ok(gated(dec('git commit -F m.txt', { sid: s4, agent: 'A' })), 'AC2.1: dấu main không mở cổng cho subagent A');
      writeMark(s4, 'A');
      ok(dec('git commit -F m.txt', { sid: s4, agent: 'A' }) === null, 'AC2.2: subagent A có dấu riêng → cổng không chặn');

      // Mọi đường gọi git của decide() đi qua seam currentBranch hoặc reader; cổng chỉ được đọc dấu đúng một lần.
      const n = { mark: 0, branch: 0, reader: 0 };
      const spy = { hasMark: () => { n.mark++; return true; }, currentBranch: () => { n.branch++; return 'feature/x'; }, reader: () => { n.reader++; return null; } };
      const r = dec('git commit -F m.txt', { sid: s2, opts: spy });
      ok(r === null && n.mark === 1 && n.branch === 0 && n.reader === 0,
        `AC6.1: cổng có dấu chỉ đọc dấu một lần, không gọi git (hasMark ${n.mark}, currentBranch ${n.branch}, reader ${n.reader})`);
    } finally { fs.rmSync(proj, { recursive: true, force: true }); }

    // R4 — xoá dấu khi compact/clear; AC5.3 — câu bootstrap
    const startScript = path.join(scripts, 'session-start.mjs');
    const home = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-gwf-start-'));
    try {
      const start = (sid, source) => spawn(startScript, JSON.stringify({ hook_event_name: 'SessionStart', session_id: sid, source, cwd: home }), home);
      const seed = (sid) => { fs.mkdirSync(mark.markDir(sid), { recursive: true }); fs.writeFileSync(mark.markFile(sid), ''); fs.writeFileSync(mark.markFile(sid, 'A'), ''); };
      for (const source of ['compact', 'clear']) {
        const s = newSid(); seed(s);
        const r = start(s, source);
        const after = guard.decide({ tool_name: 'Bash', cwd: home, session_id: s, tool_input: { command: 'git commit -F m.txt' } },
          { currentBranch: () => 'feature/x', reader: () => null, allowEnv: () => false });
        ok(r.code === 0 && !mark.hasMark(s) && !mark.hasMark(s, 'A') && after?.decision === 'deny', `AC4.1: source ${source} xoá dấu main và subagent, commit kế tiếp bị deny`);
      }
      for (const source of ['startup', 'resume']) {
        const s = newSid(); seed(s); start(s, source);
        ok(mark.hasMark(s) && mark.hasMark(s, 'A'), `AC4.2: source ${source} giữ nguyên dấu`);
      }
      const empty = start(newSid(), 'compact');
      ok(empty.code === 0 && empty.err === '', 'AC4.3: compact khi chưa có thư mục dấu → exit 0, không lỗi');
      const ss = await import(pathToFileURL(startScript).href);
      const boot = ss.decide({ source: 'startup', cwd: home })?.additionalContext ?? '';
      ok(boot.length > 0 && boot.length <= 1200 && boot.includes('core:git-workflow') && boot.includes('compact'),
        `AC5.3: bootstrap ≤ 1200 ký tự (đo ${boot.length}), nêu core:git-workflow và việc gọi lại sau compact`);
    } finally { fs.rmSync(home, { recursive: true, force: true }); }
  } finally {
    for (const s of sids) fs.rmSync(mark.markDir(s), { recursive: true, force: true });
  }
}
