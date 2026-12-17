// Pin tài liệu (không phải kiểm hành vi): khoá các câu mà người đọc giao thức điều phối phải thấy,
// và điểm nối từ SKILL.md và task-loop.md tới orchestrator.md. Không chạy giao thức.
import { taskLoopText } from '../task-loop-text.mjs';

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const base = path.join(REPO_ROOT, 'core', 'skills', 'plan-execution');
  const read = (rel) => fs.readFileSync(path.join(base, rel), 'utf8');
  const orch = read('references/orchestrator.md');
  const skill = read('SKILL.md');
  const loop = taskLoopText();

  const gates = ['Duyệt design', 'Duyệt plan', 'Part vướng', 'G3 / kết thúc nhánh'];
  ok(gates.every((g) => orch.includes(g)) && orch.includes('Giữa hai part không hỏi người dùng'),
    'AC5.1: orchestrator.md nêu đủ bốn cổng người duyệt và không hỏi giữa hai part');
  ok(orch.includes('đang làm') && orch.includes('dispatch.mjs next') && orch.includes('Phụ thuộc'),
    'AC1.1: orchestrator.md đánh dấu đang làm và chỉ chọn part có Phụ thuộc đã merged');
  ok(orch.includes('3 vòng sửa') && orch.includes('`Blocked: <lý do>`') && orch.includes('Không chạy vòng 4')
    && orch.includes('không dùng `max_attempts`'),
    'AC3.2: orchestrator.md ghi Blocked sau 3 vòng sửa, không chạy vòng 4, không dùng max_attempts');
  ok(orch.includes('.aip/runs/<request>/root/handoff.md') && orch.includes('W27'),
    'AC4.2: orchestrator.md đặt handoff ở .aip/runs/ và nêu W27');
  ok(orch.includes('Push và merge vào nhánh gốc chỉ ở bước kết thúc nhánh') && orch.includes('merge --no-ff'),
    'AC5.2: orchestrator.md không push, không merge vào nhánh gốc khi chưa xác nhận, merge part bằng --no-ff');

  const heading = '## Chế độ điều phối part';
  const start = skill.indexOf(heading);
  const after = start < 0 ? '' : skill.slice(start + heading.length);
  const next = after.search(/\n## /);
  const section = start < 0 ? '' : heading + (next < 0 ? after : after.slice(0, next));
  ok(start >= 0 && section.trimEnd().split('\n').length <= 15,
    'Wiring: SKILL.md có mục "Chế độ điều phối part" không quá 15 dòng');
  ok(section.includes('references/orchestrator.md')
    && ['plan', 'brief', 'consume', 'next'].every((c) => section.includes(`dispatch.mjs ${c}`))
    && section.toLowerCase().includes('không push'),
    'Wiring: mục SKILL.md trỏ tới orchestrator.md, nêu bốn lệnh dispatch.mjs và "không push"');

  const modeStart = loop.indexOf('## Chế độ part');
  const modeEnd = loop.indexOf('\n## ', modeStart + 1);
  const partMode = modeStart < 0 ? '' : loop.slice(modeStart, modeEnd < 0 ? undefined : modeEnd);
  ok(partMode.includes('orchestrator.md'),
    'Wiring: task-loop.md, mục "Chế độ part", trỏ sang orchestrator.md');
}
