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

// Chỗ thay token cho ra câu sai hoặc lặp. `from` là chữ nguyên văn ở `source` và áp cho mọi file, trước quy tắc token.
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
];

// Ngoặc hoặc vế chỉ để nêu tên kiểu plugin: bỏ tiền tố thôi sẽ thành lặp tên skill.
const PLUGIN_NOTE = 'bản cài (?:dạng )?plugin:?\\s+`[^`]*`';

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

  [new RegExp(`claude-${TIER}-[\\w.-]*\\w`, 'gi'), (_, name) => tierOf(name)],
  // `\\?` cho dấu ngoặc kép đã escape trong chuỗi TOML.
  [new RegExp(`(\\(|và )?(\`?)model\\s*[:=]\\s*\\\\?["']?${TIER}\\\\?["']?\\2`, 'gi'),
    (_, lead, tick, name) => (lead ? `${lead}chọn ${tierOf(name)} nếu công cụ cho chọn` : tierOf(name))],
  [new RegExp(`(?<![\\p{L}\\p{N}_])(model[ \\t]+)(\`?)${TIER}(?![\\p{L}\\p{N}_])\\2`, 'giu'),
    (_, head, tick, name) => `${head}${tierOf(name).slice('model '.length)}`],
  // Bỏ luôn số phiên bản đi kèm, nếu không sẽ ra "model mạnh 5.6".
  [new RegExp(`(?<![\\p{L}\\p{N}_])(\`?)${TIER}(?![\\p{L}\\p{N}_])(?:[ \\t]+\\d+\\.\\d+)?\\1`, 'giu'),
    (_, tick, name) => tierOf(name)],
];

export function neutralize(relPath, text) {
  if (!isInstructionFile(relPath)) return text;
  const phrased = PHRASE_RULES.reduce((out, { from, to }) => out.replaceAll(from, () => to), text);
  return TOKEN_RULES.reduce((out, [re, to]) => out.replace(re, to), phrased);
}
