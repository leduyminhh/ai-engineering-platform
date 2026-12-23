// Helper dựng agent (Claude .md / Codex .toml) và preamble dispatch cho workflow. Là thư viện,
// không phải adapter (thư mục `_shared` bị build bỏ qua khi discover).
import { frontmatter } from '../../cli/lib/write.mjs';
import { principlesDigest } from './lib.mjs';

const CLAUDE_DENY = { 'read-only': 'Edit, Write, NotebookEdit, Agent', write: 'Agent' };

/** Tên skill ở 2 dạng vì cài phẳng và cài plugin đặt tên khác nhau (`x` vs `plugin:x`). */
export function skillPointer(fullIds) {
  return fullIds.map((sid) => {
    const [p, s] = sid.split('/');
    return `\`${s}\` (bản cài dạng plugin: \`${p}:${s}\`)`;
  }).join(', ');
}

export function claudeAgentMd(agent) {
  const tools = agent.tools || [];
  const head = frontmatter([
    ['name', agent.id],
    ['description', agent.description],
    ['tools', tools.length ? tools.join(', ') : null],
    ['disallowedTools', CLAUDE_DENY[agent.mode]],
    // Preload chỉ skill chính: preload nhét toàn bộ nội dung skill vào mỗi lần dispatch; skill khác gọi qua tool Skill.
    ['skills', agent.skills.length ? [agent.skills[0].split('/')[1]] : null],
    ['model', agent.model],
    ['effort', agent.effort],
    ['color', agent.color],
    ['maxTurns', agent.maxTurns ?? null],
    ['isolation', agent.isolation ?? null],
    // Chỉ true được ghi: false là mặc định của Claude Code (nạp CLAUDE.md), ghi ra chỉ thêm chữ.
    ['omitClaudeMd', agent.omitClaudeMd === true ? true : null],
  ]);
  const note = `> **Dùng skill:** ${skillPointer(agent.skills)}.\n${principlesDigest({ provider: 'claude' })}`;
  return `${head}\n\n${note}\n\n${agent.body.replace(/^\n+/, '')}`;
}

// Không dùng disable-model-invocation (ẩn description → orchestrator không route được); chặn bằng xác nhận đầu.
const startGate = (wf) => (['high', 'critical'].includes(wf.risk)
  ? `> **⏸ Xác nhận trước khi bắt đầu:** workflow risk ${wf.risk} — tóm tắt phạm vi, môi trường đích và các bước có tác động; dừng chờ người dùng đồng ý rồi mới vào Bước 1.`
  : null);

export function workflowPreamble(wf, agentsById, provider, { softDeps = [] } = {}) {
  const L = [];
  const gate = startGate(wf);
  if (provider === 'claude') {
    L.push(principlesDigest({ provider: 'claude' }));
    if (gate) L.push(gate);
    if (softDeps.length) {
      L.push(`> **Plugin cần có:** ${softDeps.map((p) => `\`${p}\``).join(', ')} (không nằm trong dependency của plugin workflows — cài thêm trước khi chạy).`);
    }
    if (wf.agents.length) {
      L.push('> **Cách dispatch trên Claude:** bước ghi `agent <id>` → gọi subagent qua tool Agent: ' +
        wf.agents.map((id) => `\`${id}\` (bản cài dạng plugin: \`${(agentsById.get(id) || {}).plugin}:${id}\`)`).join(', ') + '.' +
        ' Ký hiệu `∥` giữa các agent = gửi nhiều lời gọi Agent trong **một** message để chạy song song.');
    }
    if (wf.requires.length) L.push(`> **Skill dùng trực tiếp:** ${skillPointer(wf.requires)}.`);
  } else {
    L.push(principlesDigest({ provider: 'codex' }));
    if (gate) L.push(gate);
    if (wf.agents.length) {
      L.push('> **Cách dispatch trên Codex:** bước ghi `agent <id>` → spawn subagent theo tên: ' +
        wf.agents.map((id) => `\`${codexAgentName(id)}\``).join(', ') + '.' +
        ' `∥` = spawn song song.');
    }
    if (wf.requires.length) L.push(`> **Skill dùng trực tiếp:** ${wf.requires.map((s) => `\`${s.split('/')[1]}\``).join(', ')}.`);
  }
  L.push('> Không có subagent → chạy tuần tự skill tương ứng trong session chính.');
  return L.join('\n');
}

// [Inference] Tài liệu subagents (learn.chatgpt.com) dùng snake_case cho `name` ở 6/6 ví dụ dù filename giữ `-`; chưa xác thực runtime.
export function codexAgentName(id) { return id.replace(/-/g, '_'); }

export function tomlBasic(s) {
  return '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';
}

// Escape MỌI dấu " (không chỉ chuỗi """) để luôn hợp lệ kể cả khi content kết thúc bằng " sát dấu đóng """
// (tránh 4 dấu " liên tiếp gây lỗi cú pháp TOML). Giữ nguyên newline thật, không escape thành \n.
export function tomlMultiline(s) {
  return '"""\n' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"""';
}

const CODEX_SANDBOX = { 'read-only': 'read-only', write: 'workspace-write' };
// [Unverified] Codex chỉ nhận low/medium/high cho model_reasoning_effort; mức khác bỏ qua thay vì ghi sai.
const CODEX_EFFORT = new Set(['low', 'medium', 'high']);

export function codexAgentToml(agent) {
  const lines = [
    `name = ${tomlBasic(codexAgentName(agent.id))}`,
    `description = ${tomlBasic(agent.description)}`,
    `sandbox_mode = ${tomlBasic(CODEX_SANDBOX[agent.mode])}`,
  ];
  // Effort đi kèm tầng model Claude (sonnet/opus) không mang sang model Codex; inherit không chọn tầng nên vẫn giữ effort.
  if ((!agent.model || agent.model === 'inherit') && agent.effort && CODEX_EFFORT.has(agent.effort)) lines.push(`model_reasoning_effort = ${tomlBasic(agent.effort)}`);
  const note = `> Dùng skill: ${agent.skills.map((s) => `\`${s.split('/')[1]}\``).join(', ')}.\n${principlesDigest({ provider: 'codex' })}`;
  lines.push(`developer_instructions = ${tomlMultiline(`${note}\n\n${agent.body.replace(/^\n+/, '')}`)}`);
  return lines.join('\n') + '\n';
}
