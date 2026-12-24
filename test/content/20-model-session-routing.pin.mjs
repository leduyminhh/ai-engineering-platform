// Pin: model and session routing (docs/requests/2026-10-21-model-session-routing). Task 2: mục baseline + README (AC2.1, AC2.2, AC3.1).
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8');

  const tpl = read('core', 'agents', 'AGENTS.template.md');
  const start = tpl.indexOf('### Model and session routing');
  const rest = start < 0 ? '' : tpl.slice(start + 5);
  const next = rest.indexOf('\n### ');
  const sec = start < 0 ? '' : tpl.slice(start, next < 0 ? tpl.length : start + 5 + next);

  const mr = read('core', 'skills', 'plan-execution', 'references', 'model-routing.md');

  ok(start >= 0 && start < tpl.indexOf('### Language')
    && ['`haiku`', '`sonnet`', '`opus`', 'new session'].every((s) => sec.includes(s))
    && ['`/clear`', '`/compact', '15 minutes', 'acknowledg'].every((s) => mr.includes(s)),
    'AC2.1: baseline có mục Model and session routing, chi tiết ở model-routing.md (baseline-slim AC2.2, AC3.2)');

  // Thí nghiệm 2026-10-30: spec-analyst chạy haiku ngang chất lượng sonnet, rẻ hơn; haiku giữ effort mặc định.
  const HAIKU = ['engineering-spec-analyst'];
  const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
  const offRoute = ctx.allAgents.filter((a) => (HAIKU.includes(a.id)
    ? a.model !== 'haiku' || a.effort : a.model !== 'sonnet' || !EFFORTS.includes(a.effort)));
  ok(ctx.allAgents.length > 0 && !offRoute.length,
    `AC1.2: agent khai model sonnet + effort hợp lệ, spec-analyst khai haiku không effort${offRoute.map((a) => ' ' + a.id).join('')}`);

  // Trial 2026-11-03: task review haiku sót lỗi major ở task BE cả hai lần (opus ở review cuối mới bắt), nên task code review bằng sonnet.
  const pe = read('core', 'skills', 'plan-execution', 'SKILL.md');
  ok(/task review của task code \(mọi kind trừ `DOCS`\) dùng\s+`sonnet`/.test(pe) && /re-review, task `DOCS` và task review của task `DOCS` dùng `haiku`/.test(pe),
    'plan-execution: task review của task code dùng sonnet; re-review và DOCS dùng haiku');

  ok(['`effort`', '`medium`', '`high`'].every((s) => mr.includes(s)),
    'AC2.1: model-routing.md nêu quy tắc effort (opus mặc định medium, sonnet khai theo từng agent)');

  ok(['code.claude.com/docs/en/prompt-caching', 'code.claude.com/docs/en/sub-agents', 'code.claude.com/docs/en/costs',
    'anthropic.com/engineering/multi-agent-research-system'].every((s) => mr.includes(s)),
    'AC2.2: số liệu có nguồn');

  for (const f of ['README.md', 'README_VI.md']) {
    const t = read(f);
    ok(t.includes('CLAUDE_CODE_SUBAGENT_MODEL') && t.includes('"env"'), `AC3.1: ${f} hướng dẫn CLAUDE_CODE_SUBAGENT_MODEL`);
  }
}
