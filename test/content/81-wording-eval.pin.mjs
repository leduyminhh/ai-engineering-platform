// Pin: docs/requests/2026-12-22-branch-finish-superpowers-followups part 07 — chỉ dẫn định hình hành vi phải đo trước và sau.
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (rel) => fs.readFileSync(path.join(REPO_ROOT, ...rel.split('/')), 'utf8').replace(/\r\n/g, '\n');
  const command = 'node scripts/eval-run.mjs --plugin <id> --case <glob> --max-cost-usd <usd>';

  // AC7.1: ba file cùng nêu lệnh, đo trước khi viết rồi đo lại, và nhóm đối chứng.
  for (const [file, title, words] of [
    ['.claude/skills/aip-add-content/SKILL.md', 'Checking behavior-shaping wording', ['before writing', 'run it again', 'control']],
    ['evals/README.md', 'Checking behavior-shaping wording', ['before writing', 'run it again', 'control']],
    ['evals/README_VI.md', 'Kiểm câu chữ định hình hành vi', ['trước khi viết', 'chạy lại', 'đối chứng']],
  ]) {
    const section = read(file).split(`\n## ${title}\n`)[1]?.split('\n## ')[0] ?? '';
    // Runner chỉ tự build khi chưa có thư mục build, nên thiếu bước này là đo nội dung cũ.
    const missing = [command, 'npm run build', '--scaffold', ...words].filter((s) => !section.includes(s));
    ok(missing.length === 0, `AC7.1: ${file} mục "${title}" (thiếu: ${missing.join(', ') || 'không'})`);
  }
}
