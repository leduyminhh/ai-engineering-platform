// Pin request 2026-12-30-aip-incident-fixes, mục 3 và 4 (văn bản hướng dẫn).
export default async function run({ ok, ctx }) {
  const { fs, path, CORE_DIR } = ctx;
  const read = (...p) => fs.readFileSync(path.join(CORE_DIR, 'skills', 'plan-execution', 'references', ...p), 'utf8').replace(/\r\n/g, '\n');

  // Mục 3: cô lập worktree của Claude Code chặn Write/Edit vào checkout gốc, nơi .aip/ chứa report của task.
  const loop = read('task-loop.md');
  const end = loop.indexOf('\n## Việc phát sinh ngoài plan');
  const units = loop.slice(0, end).split(/\n\s*\n|\n(?=\d+\. |- )/);
  ok(end > 0 && units.some((u) => /worktree/i.test(u) && /report|báo cáo/i.test(u) && /\bWrite\b|\bEdit\b|\bBash\b|heredoc|chặn|cô lập/i.test(u)),
    'Mục 3: task-loop.md (phần đầu và "Các bước của một task") có một đoạn cho phiên worktree về cách ghi file report');

  // Mục 4: hai dạng lỗi mà review cuối để lọt, phải nằm trong chính danh sách "Dạng lỗi phải thử".
  const lines = read('prompts', 'final-review.md').split('\n');
  const head = lines.findIndex((l) => l.startsWith('Dạng lỗi phải thử'));
  const bullets = [];
  for (let i = head + 1; head >= 0 && i < lines.length; i++) {
    if (lines[i].startsWith('- ')) bullets.push(lines[i]);
    else if (/^\s+\S/.test(lines[i]) && bullets.length) bullets[bullets.length - 1] += ` ${lines[i].trim()}`;
    else break;
  }
  ok(bullets.length >= 4, `Mục 4: đọc được danh sách "Dạng lỗi phải thử" (đếm được ${bullets.length})`);
  const some = (...res) => bullets.some((b) => res.every((re) => re.test(b)));
  ok(some(/văn bản|tài liệu|hướng dẫn|chỉ dẫn|docs/i, /script|\.mjs|bộ kiểm|lệnh kiểm|validator/i, /lệch|không khớp|khác|trái|mâu thuẫn/i),
    'Mục 4a: danh sách có dạng văn bản hướng dẫn lệch với script kiểm nó');
  ok(some(/quy tắc|luật|rule|hook|mẫu|bộ kiểm/i, /từ chối|chặn|loại/i, /hợp lệ|hợp pháp|legit/i),
    'Mục 4b: danh sách có dạng quy tắc loại hay chặn mới phải thử với ca hợp lệ');
}
