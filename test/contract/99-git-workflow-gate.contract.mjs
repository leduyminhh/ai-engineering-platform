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
  } finally {
    for (const s of sids) fs.rmSync(mark.markDir(s), { recursive: true, force: true });
  }
}
