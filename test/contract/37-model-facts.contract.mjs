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

  // Token effort hợp lệ theo luật checkAgentModel (sonnet cố định high, opus medium hoặc high).
  const EFFORTS = ['medium', 'high'];

  // Trả mảng lỗi (rỗng khi khớp): tập (tier, model) hai bảng phải bằng nhau, token backtick kiểm theo hai tập.
  function findModelFactErrors(sourceTable, detailTable) {
    const errors = [];
    const key = (r) => `${r.tier} → ${r.model}`;
    const sourceKeys = new Set(sourceTable.map(key));
    const detailKeys = new Set(detailTable.map(key));
    for (const k of sourceKeys) if (!detailKeys.has(k)) errors.push(`hàng chỉ có ở nguồn: ${k}`);
    for (const k of detailKeys) if (!sourceKeys.has(k)) errors.push(`hàng chỉ có ở bản chi tiết: ${k}`);
    for (const [name, table] of [['nguồn', sourceTable], ['chi tiết', detailTable]]) {
      for (const row of table) {
        for (const m of String(row.model).matchAll(/`([^`]+)`/g)) {
          // Token đứng ngay sau "effort " là mức effort, không phải alias model.
          const isEffort = /effort $/.test(row.model.slice(0, m.index));
          const valid = isEffort ? EFFORTS : MODEL_ALIASES;
          if (!valid.includes(m[1])) errors.push(`${name}, ${row.tier}: ${isEffort ? 'effort' : 'model'} "${m[1]}" không hợp lệ`);
        }
      }
    }
    return errors;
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

  // Mutation chạy trên bản sao trong bộ nhớ; khẳng định văn bản thật sự đổi để ca đỏ không vô nghĩa.
  {
    const mutate = (from, to) => {
      const text = detailText.replace(from, to);
      ok(text !== detailText, `AC3.2: mutation "${from}" → "${to}" áp được lên bản sao`);
      return findModelFactErrors(extractTierTable(sourceText), extractTierTable(text));
    };
    ok(mutate('`sonnet` (frontmatter)', '`gpt` (frontmatter)').length > 0, 'AC3.2: đổi sonnet thành gpt ở một hàng làm contract đỏ');
    ok(mutate('effort `high`', 'effort `ultra`').length > 0, 'AC3.3: effort token ngoài {medium, high} làm contract đỏ');
    ok(mutate('`haiku` (call-time', '`opus` (call-time').length > 0, 'AC3.2: đổi model mặc định hợp lệ nhưng lệch nguồn làm contract đỏ');
    ok(findModelFactErrors(extractTierTable(sourceText), extractTierTable(detailText)).length === 0, 'AC3.2: bản gốc không lỗi');
  }

  ok(JSON.stringify(MODEL_ALIASES) === JSON.stringify(['sonnet', 'opus', 'haiku', 'fable']), 'AC3.4: MODEL_ALIASES được export từ conventions.mjs');
}
