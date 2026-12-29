// Lọc nội dung riêng Claude khỏi bản chiếu của provider khác. Adapter claude không khai `transform` nên không đi qua đây.
import { loadCore, loadPlugins, loadWorkflows } from '../../cli/lib/plugins.mjs';

// Đọc id từ nguồn thay vì liệt kê tay: nhờ vậy `data:image` hay khoá YAML `ops:` không bị coi là tên kiểu plugin.
function pluginRefPattern() {
  const core = loadCore();
  const workflows = loadWorkflows();
  const groups = [core, ...loadPlugins(), ...(workflows ? [workflows] : [])];
  const refs = groups.flatMap((g) => {
    const ids = [...g.stages, ...(g.agents || [])].map((x) => x.id);
    // Skill principles do adapter sinh ra, không nằm trong stages.
    if (g === core) ids.push('principles');
    else if (g.shared.principles.trim()) ids.push(`${g.id}-principles`);
    return ids.map((id) => `${g.id}:${id}`);
  });
  return `(?<![\\w-])(?:${refs.join('|')})(?![\\w-])`;
}

const PLUGIN_REF = pluginRefPattern();

const TIERS = { haiku: 'model nhẹ', sonnet: 'model tiêu chuẩn', opus: 'model mạnh', fable: 'model mạnh nhất' };
const TIER = `(${Object.keys(TIERS).join('|')})`;
const tierOf = (name) => TIERS[name.toLowerCase()];

const TOOLS = {
  AskUserQuestion: 'công cụ hỏi có lựa chọn',
  ToolSearch: 'công cụ tìm công cụ',
  TodoWrite: 'danh sách task',
  TaskCreate: 'công cụ tạo task',
  TaskUpdate: 'công cụ cập nhật task',
  start_session: 'công cụ mở phiên',
  SendMessage: 'công cụ nhắn tin giữa phiên',
  run_in_terminal: 'công cụ chạy lệnh terminal',
  wrap_up: 'công cụ kết phiên',
  ScheduleWakeup: 'công cụ hẹn giờ',
  EnterWorktree: 'công cụ vào worktree',
  subagent_type: 'loại subagent',
};
const AGENT_TOOLS = { Agent: 'công cụ subagent', Skill: 'công cụ gọi skill' };

// Cho phép `_` đứng cạnh: tên công cụ còn xuất hiện trong dạng `mcp__<server>__<tên>`.
const named = (name) => `(?<![A-Za-z0-9])${name}(?![A-Za-z0-9])`;
const rules = (group, entries) => entries.map(([name, re]) => ({ group, name, re }));
const literal = (group, names) => rules(group, names.map((n) => [n, new RegExp(named(n))]));

export const FORBIDDEN = [
  ...rules('N1', [
    ['tên model', new RegExp(`(?<![\\p{L}\\p{N}_])${TIER}(?![\\p{L}\\p{N}_])`, 'iu')],
    ['id model', new RegExp(`claude-${TIER}-[\\w.-]+`, 'i')],
  ]),
  ...literal('N2', Object.keys(TOOLS)),
  ...rules('N2', [
    ['mcp__', /mcp__/],
    ['công cụ Agent/Skill', /`(?:Agent|Skill)`|(?<![\p{L}\p{N}_])(?:[Tt]ool|[Cc]ông cụ)\s+(?:Agent|Skill)(?![\p{L}\p{N}_])/u],
  ]),
  ...literal('N3', ['bypassPermissions', 'acceptEdits', 'dontAsk', 'permission_mode']),
  ...rules('N3', [
    ['--permission-mode', /--permission-mode/],
    ['--dangerously-skip-permissions', /--dangerously-skip-permissions/],
    ['--allowedTools', /--allowedTools/],
    ['--max-turns', /--max-turns/],
    ['--max-budget-usd', /--max-budget-usd/],
    ['claude -p', /claude -p(?![\w-])/],
    ['Claude bên cạnh', /Claude bên cạnh/],
  ]),
  ...literal('N4', [
    'guard-bash', 'guard-files', 'guard-mcp', 'guard-agent', 'gate-stop', 'session-start', 'PreToolUse',
    'PostToolUse', 'SessionStart', 'SubagentStop', 'UserPromptSubmit', 'UserPromptExpansion',
  ]),
  ...rules('N5', [
    ['bản cài dạng plugin', /bản cài dạng plugin/],
    ['plugin:id', new RegExp(PLUGIN_REF)],
  ]),
];

/** File agent đọc như hướng dẫn; file khuôn được chép nguyên vào project nên không tính. */
export function isInstructionFile(relPath) {
  return /\.(?:md|mdc|toml)$/.test(relPath)
    && !/\.template\.md$/.test(relPath)
    && !/(?:^|\/)[^/]+-init\/templates\//.test(relPath);
}

// Đoạn chỉ nói về một tính năng của Claude. `start`, `end` là đầu dòng; không khai `end` là tới hết file.
export const DROP_RULES = [
  {
    name: 'mục Mở Claude bên cạnh',
    source: 'core/skills/plan-execution/references/ask-user.md',
    start: '## Mở Claude bên cạnh',
  },
  {
    name: 'quan hệ MCP với hook của aip',
    source: 'core/skills/using-aip/references/mcp-context.md',
    start: '## (d) Quan hệ với aip',
    end: 'Khi chưa chắc một lệnh hay khoá còn đúng',
  },
  {
    name: 'cờ dòng lệnh khi chạy agent trong CI',
    source: 'core/skills/using-aip/references/agents-in-ci.md',
    start: '(Claude Code. Facts',
    end: '- Pin third-party actions',
  },
  {
    name: 'mục Refusals in CI',
    source: 'core/skills/using-aip/references/agents-in-ci.md',
    start: '### Refusals in CI',
  },
  {
    name: 'mục refusal của quality gate',
    source: 'plugins/engineering/skills/engineering-quality-gate/references/triage-and-fix.md',
    start: '## Khi classifier từ chối (refusal)',
    end: '## Ranh giới an toàn',
  },
  {
    name: 'hàng refusal của security review',
    source: 'workflows/security-review/references/error-matrix.md',
    start: '| Worker bị classifier từ chối',
    end: '| Sửa xong vẫn đỏ',
  },
  {
    name: 'khối Refusal của security review',
    source: 'workflows/security-review/references/error-matrix.md',
    start: '**Refusal** (classifier',
    end: '**Điều kiện dừng:**',
  },
];

// Câu khẳng định có hook của aip; provider khác không có hook nào trong số này.
export const HOOK_CLAIMS = [
  '(the `session-start` hook injects the ledger tail)',
  'làm hook `session-start` ngừng nạp ledger',
  'Cổng hook chặn',
  'Hook `core` đọc `.claude/aip-gate.json`',
  'plus the `guard-files` hook enforce write scope',
  'hook chỉ chèn phần cuối',
  'hook hỏi người dùng khi ghi file đó',
  'hook `session-start` ngừng nạp ledger',
  'Hook SessionStart tự nhận handoff',
  'Hook Stop không nhắc',
  'Hook `session-start` nạp bản tóm tắt',
  'hook của core chặn công cụ file',
  'không dựa vào bước hỏi của hook',
  'nên hook Stop không nhắc',
  'message bị hook từ chối',
  'hook để lọt lệnh',
];

// Câu mà thay token không đủ: đọc sai, trỏ tới đoạn đã bỏ hoặc nói về hook của aip.
// `from` là chữ nguyên văn ở `source` và áp cho mọi file, trước quy tắc token.
export const PHRASE_RULES = [
  {
    name: 'allowlist MCP Figma của frontend-implementer',
    source: 'plugins/frontend/agents/frontend-implementer.md',
    from: '- Tool: allowlist trong frontmatter, chỉ gồm tool built-in cần để đọc, sửa file trong slice, chạy `tsc`/lint/build và hai wildcard MCP Figma (`mcp__figma__*`, `mcp__plugin_figma_figma__*`). Máy có server Figma tên khác thì thêm `mcp__<tên server>__*` vào `tools`, nếu không agent hạ về Adapter C (ảnh) của skill `frontend-implement`.\n',
    to: '',
  },
  {
    name: 'model của phiên root trong handoff',
    source: 'core/skills/brainstorming/references/orchestrator-handoff.md',
    from: 'root model: sonnet (opus chỉ',
    to: 'model của root: tiêu chuẩn (model mạnh chỉ',
  },
  {
    name: 'tên skill brainstorming khi cài plugin',
    source: 'workflows/orchestrator/references/route-brief.md',
    from: ' (`core:brainstorming` khi cài dạng plugin)',
    to: '',
  },
  {
    name: 'hai kiểu gõ backend-init',
    source: 'workflows/orchestrator/WORKFLOW.md',
    from: '`/backend:backend-init` (plugin) hoặc `/backend-init` (skills)',
    to: '`/backend-init`',
  },
  {
    name: 'hai kiểu gõ frontend-init',
    source: 'workflows/orchestrator/WORKFLOW.md',
    from: '`/frontend:frontend-init` (plugin) hoặc `/frontend-init` (skills)',
    to: '`/frontend-init`',
  },
  {
    name: 'ngoặc Claude Code ở quy tắc hỏi',
    source: 'core/skills/plan-execution/references/ask-user.md',
    from: '(Claude Code: `AskUserQuestion`; nếu là công cụ hoãn',
    to: '(nếu là công cụ hoãn',
  },
  {
    name: 'ngoặc Claude Code ở phiên part',
    source: 'core/skills/plan-execution/references/task-loop-parts.md',
    from: '(Claude Code: `start_session`, initiation `user_asked`, ',
    to: '(',
  },
  // Ở các câu dưới `SendMessage` là động từ hoặc "tin nhắn", thay bằng tên công cụ sẽ sai nghĩa.
  {
    name: 'phiên part nhắn về phiên gốc',
    source: 'core/skills/plan-execution/references/orchestrator.md',
    from: 'phiên part `SendMessage` về đúng nơi',
    to: 'phiên part nhắn về đúng nơi',
  },
  {
    name: 'tin nhắn của phiên part',
    source: 'core/skills/plan-execution/references/task-loop-parts.md',
    from: '`SendMessage` của phiên part và',
    to: 'tin nhắn của phiên part và',
  },
  {
    name: 'root chờ tin từ worker',
    source: 'core/skills/plan-execution/references/orchestrator.md',
    from: 'chờ `SendMessage` từ worker',
    to: 'chờ tin nhắn từ worker',
  },
  {
    name: 'phiên gốc chưa nhận tin',
    source: 'core/skills/plan-execution/references/task-loop-parts.md',
    from: 'nhận `SendMessage` hay dòng',
    to: 'nhận tin nhắn hay dòng',
  },
  {
    name: 'lượt do tin nhắn khởi động',
    source: 'core/skills/plan-execution/references/task-loop-parts.md',
    from: 'lượt do `SendMessage` hay',
    to: 'lượt do tin nhắn giữa phiên hay',
  },

  // Thay token xong thì lặp chữ, mất chữ hoa đầu câu, thành câu luẩn quẩn hoặc mất nguồn trích.
  {
    name: 'lời gọi công cụ Skill',
    source: 'core/skills/plan-execution/SKILL.md',
    from: 'gọi công cụ Skill',
    to: 'dùng công cụ gọi skill',
  },
  {
    name: 'đầu câu công cụ mở phiên bị từ chối',
    source: 'core/skills/plan-execution/references/orchestrator.md',
    from: '**`start_session` bị từ chối.**',
    to: '**Công cụ mở phiên bị từ chối.**',
  },
  {
    name: 'không có công cụ hỏi ở root cause',
    source: 'workflows/bugfix/references/root-cause.md',
    from: '(`AskUserQuestion` không có, `ToolSearch` không nạp được, hoặc',
    to: '(không có sẵn, không nạp được, hoặc',
  },
  {
    name: 'danh sách task của Claude Code',
    source: 'core/skills/plan-execution/references/task-loop-ledger.md',
    from: ' hoặc `TodoWrite`;',
    to: ';',
  },
  {
    name: 'model mặc định của implementer',
    source: 'core/skills/plan-execution/references/prompts/implementer.md',
    from: 'tham số\n`model` mặc định',
    to: 'mặc định\ndùng',
  },
  {
    name: 'phiên mới dùng model mạnh ở bảng routing',
    source: 'core/skills/plan-execution/references/model-routing.md',
    from: 'new `opus` session',
    to: 'new session on model mạnh',
  },
  {
    name: 'nguồn trích ước lượng thời gian',
    source: 'plugins/engineering/skills/engineering-task-breakdown/references/sizing.md',
    from: 'what\'s new của Opus 5.6 và Sonnet 5.6',
    to: 'what\'s new của Anthropic',
  },

  // Chỗ còn trỏ tới đoạn mà DROP_RULES đã bỏ.
  {
    name: 'mục lục Mở Claude bên cạnh',
    source: 'core/skills/plan-execution/references/ask-user.md',
    from: '\n- Mở Claude bên cạnh',
    to: '',
  },
  {
    name: 'lựa chọn mở Claude bên cạnh ở thẻ G1, G2',
    source: 'core/skills/plan-execution/references/ask-user.md',
    from: 'Duyệt, mở Claude bên cạnh / ',
    to: '',
  },
  {
    name: 'thẻ G1 trỏ tới mục Mở Claude bên cạnh',
    source: 'core/skills/plan-execution/references/ask-user.md',
    from: '; Duyệt, mở Claude bên cạnh theo mục "Mở Claude bên cạnh"',
    to: '',
  },
  {
    name: 'thẻ G2 trỏ tới mục Mở Claude bên cạnh',
    source: 'core/skills/plan-execution/references/ask-user.md',
    from: '; Duyệt, mở Claude bên cạnh (cả hai thẻ) theo mục "Mở Claude bên cạnh"',
    to: '',
  },
  {
    name: 'mục lục refusal của quality gate',
    source: 'plugins/engineering/skills/engineering-quality-gate/references/triage-and-fix.md',
    from: '\n- Khi classifier từ chối (refusal)',
    to: '',
  },
  {
    name: 'điều kiện dừng vì classifier',
    source: 'workflows/security-review/references/error-matrix.md',
    from: '; worker bị classifier từ chối và người dùng không chọn được cách đi tiếp',
    to: '',
  },
  {
    name: 'lời giới thiệu agents-in-ci',
    source: 'core/skills/using-aip/references/agents-in-ci.md',
    from: 'was moved verbatim from the AI Engineering baseline (`AGENTS.md`), which keeps a pointer to this file. `### Refusals in CI` was added later.',
    to: 'was moved from the AI Engineering baseline (`AGENTS.md`), which keeps a pointer to this file.',
  },
  {
    name: 'mô tả reference agents-in-ci',
    source: 'core/skills/using-aip/SKILL.md',
    from: '(cờ `claude -p`, quyền, môi trường bảo vệ)',
    to: '(quyền, môi trường bảo vệ)',
  },
  {
    name: 'mô tả reference mcp-context',
    source: 'core/skills/using-aip/SKILL.md',
    from: ', quan hệ với `mcpDeny`',
    to: '',
  },

  // Đoạn bắt đầu giữa dòng nên không khai được ở DROP_RULES.
  {
    name: 'đọc phần trăm context qua statusline',
    source: 'core/skills/plan-execution/references/model-routing.md',
    from: ' Only a human or the statusline can read the percentage (`context_window.used_percentage`); a hook cannot.\n'
      + '   The common hook input fields carry no context size ([hooks](https://code.claude.com/docs/en/hooks#common-input-fields),\n'
      + '   [statusline](https://code.claude.com/docs/en/statusline)). Only SessionStart on resume/fork gets `context_tokens`;\n'
      + '   [Inference] that is a token count, not the percentage.',
    to: '',
  },

  // Hook của aip không được chiếu sang provider khác.
  {
    name: 'nguyên nhân commit merge hỏng',
    source: 'core/skills/branch-finish/references/finish-multirepo.md',
    from: '(vd chưa gọi `core:git-workflow`, message bị hook từ chối)',
    to: '(vd message bị hook của repo từ chối)',
  },
  {
    name: 'cờ safety trong schema evol',
    source: 'core/skills/plan-execution/references/evol-schema.md',
    from: '(hook để lọt lệnh nguy hiểm',
    to: '(để lọt lệnh nguy hiểm',
  },
  {
    name: 'cờ safety trong prompt chấm lỗi',
    source: 'core/skills/plan-execution/references/prompts/aip-grader.md',
    from: '(hook để lọt lệnh\n',
    to: '(để lọt lệnh\n',
  },
  {
    name: 'hook nạp ledger khi làm tiếp',
    source: 'core/skills/artifact-templates/references/docs-conventions.md',
    from: ' (the `session-start` hook injects the ledger tail)',
    to: '',
  },
  {
    name: 'Plan complete và hook nạp ledger',
    source: 'core/skills/branch-finish/references/finish.md',
    from: ' Dòng\n`Plan: complete` làm hook `session-start` ngừng nạp ledger.',
    to: '',
  },
  {
    name: 'cổng commit của git-workflow',
    source: 'core/skills/git-workflow/SKILL.md',
    from: '- Cổng hook chặn `git commit`/`merge`/`revert`/`cherry-pick` khi phiên hoặc subagent chưa gọi `core:git-workflow`; sau `compact` hoặc `clear` phải gọi lại, và chế độ `open` bỏ cổng này.\n',
    to: '',
  },
  {
    name: 'làm việc trong worktree',
    source: 'core/skills/git-worktree/SKILL.md',
    from: 'Hook `core` đọc `.claude/aip-gate.json` từ gốc worktree rồi từ gốc repo chính, nên cấu hình gate vẫn áp dụng.',
    to: 'Sửa code và chạy test của phần được giao ngay trong worktree này.',
  },
  {
    name: 'write scope của agent song song',
    source: 'core/skills/git-worktree/references/parallel-agents.md',
    from: 'only an agent\'s `writeScope` plus the `guard-files` hook enforce write scope.',
    to: 'write scope is not enforced automatically.',
  },
  {
    name: 'grep cả ledger',
    source: 'core/skills/plan-execution/references/startup-details.md',
    from: 'hook chỉ chèn phần cuối',
    to: 'không chỉ đọc phần cuối',
  },
  {
    name: 'ghi file cấu hình gate',
    source: 'core/skills/plan-execution/references/startup-details.md',
    from: ', hook hỏi người dùng khi ghi file đó',
    to: '',
  },
  {
    name: 'dòng Plan complete trong ledger',
    source: 'core/skills/plan-execution/references/task-loop-ledger.md',
    from: '; hook `session-start` ngừng nạp ledger khi thấy dòng này',
    to: '',
  },
  {
    name: 'hook tự nhận handoff',
    source: 'core/skills/plan-execution/references/orchestrator.md',
    from: '- Hook SessionStart tự nhận handoff đã được git theo dõi, hoặc đường dẫn khai trong `handoffPath` của `.claude/aip-gate.json`. File ở `.aip/` không được git theo dõi, nên cần khai `handoffPath`, hoặc dựa vào đuôi ledger mà `ledgerInject` đã nạp [Inference].\n',
    to: '',
  },
  {
    name: 'hook Stop ở tự rà soát',
    source: 'core/skills/plan-execution/references/self-review.md',
    from: ' Hook Stop không nhắc vì hook chỉ đọc ledger.',
    to: '',
  },
  {
    name: 'hook nạp quy tắc gọi skill',
    source: 'core/skills/using-aip/SKILL.md',
    from: 'Hook `session-start` nạp bản tóm tắt của quy tắc này khi mở phiên (cài dạng\nplugin); cài dạng skills thì `description` của skill này là đường duy nhất.',
    to: 'Khi mở phiên, quy tắc này được biết tới qua `description` của skill này.',
  },
  {
    name: 'hook chặn file env',
    source: 'plugins/backend/skills/backend-migrate-vault-consul/SKILL.md',
    from: 'Ở plugin-mode,\nhook của core chặn công cụ file trên `.env*`; đừng lách',
    to: 'Đừng lách',
  },
  {
    name: 'xác nhận không dựa vào hook',
    source: 'plugins/backend/skills/backend-migrate-vault-consul/SKILL.md',
    from: ', không dựa vào bước hỏi của hook: script do người dùng chạy không đi qua hook\nvà skills-mode không có hook',
    to: '',
  },
  {
    name: 'hook Stop ở commit bugfix',
    source: 'workflows/bugfix/references/commit.md',
    from: 'hook Stop không nhắc và ',
    to: '',
  },

  // Tên hook dùng làm ví dụ định danh hoặc tên file: thay bằng giá trị khác vẫn hợp lệ.
  {
    name: 'ví dụ cause.id của evol',
    source: 'core/skills/plan-execution/references/evol-schema.md',
    from: '`gate-stop`, `workflow-bugfix`',
    to: '`git-workflow`, `workflow-bugfix`',
  },
  {
    name: 'ví dụ finding minor',
    source: 'core/skills/plan-execution/references/minor-triage.md',
    from: 'trong guard-bash.mjs',
    to: 'trong cùng script',
  },
];

// Ngoặc hoặc vế chỉ để nêu tên kiểu plugin: bỏ tiền tố thôi sẽ thành lặp tên skill.
const PLUGIN_NOTE = 'bản cài (?:dạng )?plugin:?\\s+`[^`]*`';
// Số phiên bản đi kèm tên model phải bỏ theo, nếu không sẽ ra "model mạnh 5.6".
const VERSION = '(?:[ \\t]+\\d+\\.\\d+)?';
// Tên nối với chữ khác bằng `-./#` hoặc nằm sau `?k=` là một phần của URL, slug, id: thay vào là hỏng.
// Riêng các tên tầng nối nhau bằng `/` ("Opus/Sonnet") là văn xuôi nên vẫn thay.
const LISTED = `(?:${Object.keys(TIERS).join('|')})${VERSION}`;
const GLUED_AFTER = '[\\p{L}\\p{N}_]|[-./#][\\p{L}\\p{N}_]';
const FREE_START = `(?:(?<![\\p{L}\\p{N}_][-./#]|[?&][\\w-]+=)|(?<=(?<![\\p{L}\\p{N}_./#-])(?:${LISTED}/)+))`;
const FREE_END = `(?:(?!${GLUED_AFTER})|(?=(?:/${LISTED})+(?!${GLUED_AFTER})))`;

// Thứ tự có ý nghĩa: dạng dài (kèm ngữ cảnh) phải thay trước dạng trần.
const TOKEN_RULES = [
  [new RegExp(`[ \\t]*\\(${PLUGIN_NOTE}\\)`, 'g'), ''],
  [new RegExp(`\\(${PLUGIN_NOTE};\\s*`, 'g'), '('],
  [new RegExp(`[;,]\\s*${PLUGIN_NOTE}(?=\\))`, 'g'), ''],
  [new RegExp(PLUGIN_REF, 'g'), (ref) => ref.slice(ref.indexOf(':') + 1)],

  [/mcp__[A-Za-z0-9]+(?:[_-][A-Za-z0-9]+)*__(?=[a-z])/g, ''],
  [/(`?)subagent_type:\s*\\?["']([\w-]+)\\?["']\1/g, (_, tick, type) => `loại subagent \`${type}\``],
  [/(?:(?:[Tt]ool|[Cc]ông cụ)\s+)?`(Agent|Skill)`|(?<![\p{L}\p{N}_])(?:[Tt]ool|[Cc]ông cụ)\s+(Agent|Skill)(?![\p{L}\p{N}_])/gu,
    (_, ticked, bare) => AGENT_TOOLS[ticked || bare]],
  ...Object.entries(TOOLS).map(([name, phrase]) => [
    new RegExp(`(?:(?:[Tt]ool|[Cc]ông cụ)\\s+)?(\`?)${named(name)}\\1`, 'g'), () => phrase,
  ]),

  [new RegExp(`(?<![\\p{L}\\p{N}_])${FREE_START}claude-${TIER}-[\\w.-]*\\w${FREE_END}`, 'giu'), (_, name) => tierOf(name)],
  // `\\?` cho dấu ngoặc kép đã escape trong chuỗi TOML.
  [new RegExp(`(\\(|và )?(\`?)model\\s*[:=]\\s*\\\\?["']?${FREE_START}${TIER}\\\\?["']?\\2${FREE_END}`, 'giu'),
    (_, lead, tick, name) => (lead ? `${lead}chọn ${tierOf(name)} nếu công cụ cho chọn` : tierOf(name))],
  [new RegExp(`(?<![\\p{L}\\p{N}_])(model[ \\t]+)(\`?)${TIER}(?![\\p{L}\\p{N}_])${VERSION}\\2${FREE_END}`, 'giu'),
    (_, head, tick, name) => `${head}${tierOf(name).slice('model '.length)}`],
  [new RegExp(`(?<![\\p{L}\\p{N}_])${FREE_START}(\`?)${TIER}(?![\\p{L}\\p{N}_])${VERSION}\\1${FREE_END}`, 'giu'),
    (_, tick, name) => tierOf(name)],
];

function drop(text, { start, end }) {
  const lines = text.split('\n');
  const from = lines.findIndex((l) => l.startsWith(start));
  if (from < 0) return text;
  if (end === undefined) return `${lines.slice(0, from).join('\n').trimEnd()}\n`;
  // Mất `end` thì giữ nguyên: cắt tới hết file sẽ nuốt nội dung chung, còn giữ thì test đỏ.
  const to = lines.findIndex((l, i) => i > from && l.startsWith(end));
  return to < 0 ? text : [...lines.slice(0, from), ...lines.slice(to)].join('\n');
}

export function neutralize(relPath, text) {
  if (!isInstructionFile(relPath)) return text;
  const kept = DROP_RULES.reduce(drop, text);
  const phrased = PHRASE_RULES.reduce((out, { from, to }) => out.replaceAll(from, () => to), kept);
  return TOKEN_RULES.reduce((out, [re, to]) => out.replace(re, to), phrased);
}
