// Pin: docs/requests/2026-12-22-branch-finish-superpowers-followups part 01 — skill kết thúc nhánh.
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const at = (rel) => path.join(REPO_ROOT, ...rel.split('/'));
  const mdFiles = (rel) => fs.readdirSync(at(rel), { recursive: true }).map(String)
    .filter((f) => f.endsWith('.md')).map((f) => `${rel}/${f.replace(/\\/g, '/')}`);

  // AC1.1: skill mới giữ finish.md, không còn đường dẫn cũ ở đâu trong nội dung chiếu.
  {
    ok(fs.existsSync(at('core/skills/branch-finish/SKILL.md')), 'AC1.1: có core/skills/branch-finish/SKILL.md');
    ok(fs.existsSync(at('core/skills/branch-finish/references/finish.md')), 'AC1.1: finish.md nằm ở skill branch-finish');
    ok(!fs.existsSync(at('core/skills/plan-execution/references/finish.md')), 'AC1.1: plan-execution không còn references/finish.md');
    const skillDir = (file) => file.split('/').slice(0, 3).join('/');
    // Trỏ `references/finish.md` trần chỉ đúng khi đứng trong chính skill branch-finish.
    const stale = ['core', 'workflows', 'plugins'].flatMap(mdFiles).filter((file) => {
      const text = fs.readFileSync(at(file), 'utf8');
      if (/plan-execution\/references\/finish\.md|\(references\/finish\.md\)|\(finish\.md\)/.test(text) && skillDir(file) !== 'core/skills/branch-finish') return true;
      return /`finish\.md` (của|of) (`)?plan-execution/.test(text) || /finish\.md` của skill đó/.test(text);
    });
    ok(stale.length === 0, `AC1.1: không file nào còn trỏ finish.md của plan-execution (còn: ${stale.join(', ') || 'không'})`);
  }

  // AC1.7: skill mới có bộ câu định tuyến; rank 1 và floor do 56-routing-score và 59-floor kiểm.
  {
    const file = at('test/routing/branch-finish.json');
    const data = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { positive: [], negative: [] };
    ok(data.positive.length >= 3 && data.negative.length >= 2, 'AC1.7: test/routing/branch-finish.json có ≥ 3 positive và ≥ 2 negative');
  }
}
