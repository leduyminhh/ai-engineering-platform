// Pin: docs/requests/2026-12-22-branch-finish-superpowers-followups part 02 — sáu sửa từ cụm lỗi.
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (rel) => fs.readFileSync(path.join(REPO_ROOT, ...rel.split('/')), 'utf8').replace(/\r\n/g, '\n');

  // AC2.2: mục dạng lỗi phải thử nằm trong prompt review cuối; review của bugfix dùng cùng mục.
  {
    const section = /\nDạng lỗi phải thử[\s\S]*?\n\n/.exec(read('core/skills/plan-execution/references/prompts/final-review.md'))?.[0] ?? '';
    const missing = ['đầu vào biên', 'phá huỷ', 'deleted=1', 'mốc thời gian', 'gọi ra ngoài', 'không hạ xuống `minor`'].filter((s) => !section.includes(s));
    ok(missing.length === 0, `AC2.2: mục "Dạng lỗi phải thử" đủ năm dạng và luật mức (thiếu: ${missing.join(', ') || 'không'})`);
    const bugfix = read('workflows/bugfix/WORKFLOW.md');
    const step8 = bugfix.slice(bugfix.indexOf('### Bước 8'), bugfix.indexOf('### Bước 9'));
    ok(step8.includes('Dạng lỗi phải thử') && step8.includes('final-review.md'), 'AC2.2: workflow-bugfix Bước 8 trỏ mục "Dạng lỗi phải thử" của final-review.md');
  }
}
