// Contract dữ kiện model: bảng tầng ở AGENTS.template.md (nguồn) phải khớp bảng ở model-routing.md.
export default async function run({ ok, ctx }) {
  const { fs, path, pathToFileURL, REPO_ROOT, CORE_DIR } = ctx;
  const { MODEL_ALIASES } = await import(pathToFileURL(path.join(REPO_ROOT, 'cli', 'lib', 'conventions.mjs')).href);

  const HEADING = '### Model and session routing';
  const read = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

  // Trích đúng bảng đầu tiên sau heading; hàng tiêu đề và hàng phân cách không phải dữ liệu.
  function extractTierTable(markdown) {
    const lines = markdown.split('\n');
    const start = lines.findIndex((l) => l.trim() === HEADING);
    if (start < 0) return [];
    const rows = [];
    let inTable = false;
    for (const line of lines.slice(start + 1)) {
      if (!line.trim().startsWith('|')) {
        if (inTable) break;
        continue;
      }
      inTable = true;
      const cells = line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim().replace(/\s+/g, ' '));
      if (cells[0] === 'Tier' || /^-+$/.test(cells[0])) continue;
      rows.push({ tier: cells[0], model: cells[2] });
    }
    return rows;
  }

  const sourceText = read(path.join(CORE_DIR, 'agents', 'AGENTS.template.md'));
  const detailText = read(path.join(CORE_DIR, 'skills', 'plan-execution', 'references', 'model-routing.md'));

  {
    const source = extractTierTable(sourceText);
    const detail = extractTierTable(detailText);
    // Trích rỗng làm so khớp xanh giả, nên khẳng định số hàng trước khi so.
    ok(source.length === 5 && detail.length === 5, `AC3.1: hai bảng tầng cùng 5 hàng (nguồn ${source.length}, chi tiết ${detail.length})`);
    ok(JSON.stringify(source) === JSON.stringify(detail), 'AC3.1: hai bảng tầng khớp (Tier → Default model) theo thứ tự hàng');
  }

  {
    const errors = findModelFactErrors(extractTierTable(sourceText), extractTierTable(detailText));
    ok(errors.length === 0, `AC3.3: token backtick cột Default model hợp lệ (${errors.join('; ') || 'không lỗi'})`);
  }

  ok(JSON.stringify(MODEL_ALIASES) === JSON.stringify(['sonnet', 'opus', 'haiku', 'fable']), 'AC3.4: MODEL_ALIASES được export từ conventions.mjs');
}
