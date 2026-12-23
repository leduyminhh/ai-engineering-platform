// Pin: docs/requests/2026-12-22-branch-finish-superpowers-followups part 04 — Goal và Global Constraints đi kèm brief.
import os from 'node:os';

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const tb = await import(new URL('../../core/skills/plan-execution/scripts/task-brief.mjs', import.meta.url).href);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-brief-gc-'));
  try {
    const brief = (plan) => {
      fs.writeFileSync(path.join(tmp, 'plan.md'), plan);
      tb.main([path.join(tmp, 'plan.md'), '1', '--out', tmp]);
      return fs.readFileSync(path.join(tmp, 'task-1-brief.md'), 'utf8');
    };
    const log = console.log;
    console.log = () => {};
    try {
      const context = '**Goal:** làm x.\n\n## Global Constraints\n\n- a\n\n```md\n## không phải heading\n```\n\n### Nhóm con\n- b\n\n';
      const task = '### Task 1: t\n**Kind:** BE\n\n```\n**Goal:** giả\n## Global Constraints\n- giả\n```\n';
      const full = `# P\n\n${context}## Review Focus\n\n- r\n\n${task}`;
      const out = brief(full);
      ok(out.startsWith(`${context}### Task 1: t\n`), 'AC4.1: brief mở đầu bằng Goal và Global Constraints nguyên văn (cả khối mã có "## " và mục con), rồi tới task');
      ok(!out.includes('Review Focus') && !out.includes('- r\n'), 'AC4.1: Review Focus không vào brief');
      ok(brief(`# P\n\n${task}`).startsWith('### Task 1: t\n'), 'AC4.1: plan không có hai khối thì brief như cũ; chữ trong khối mã của task không tính');
      const crlf = brief(full.replace(/\n/g, '\r\n'));
      ok(!crlf.includes('\r') && crlf === out, 'AC4.1: plan CRLF cho cùng brief, không lẫn \\r');
    } finally {
      console.log = log;
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  const prompt = fs.readFileSync(path.join(REPO_ROOT, 'core', 'skills', 'plan-execution', 'references', 'prompts', 'implementer.md'), 'utf8');
  ok(!/Global Constraints[^\n]*nằm trong plan/.test(prompt), 'AC4.1: implementer.md không còn bảo tự đọc Global Constraints ở plan');
}
