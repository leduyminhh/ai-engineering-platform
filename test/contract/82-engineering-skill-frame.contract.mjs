// Contract khung skill engineering: bản đồ 6 nhóm (request 2026-12-08-engineering-standardize, R1).
const GROUPS = [
  { label: '[Đặc tả] ', ids: ['engineering-spec-writing', 'engineering-api-research', 'engineering-adr', 'engineering-diagram'] },
  { label: '[Kế hoạch] ', ids: ['engineering-plan-writing', 'engineering-task-breakdown'] },
  { label: '[Khi code] ', ids: ['engineering-tdd', 'engineering-debugging'] },
  { label: '[Chất lượng] ', ids: ['engineering-quality-gate', 'engineering-convention-enforce'] },
  { label: '[Project có sẵn] ', ids: ['engineering-codebase-onboarding', 'engineering-spec-backfill', 'engineering-repo-audit'] },
  { label: '[Viết] ', ids: ['engineering-writing-style', 'engineering-release-notes'] },
];
const ORDERED = GROUPS.flatMap((g) => g.ids.map((id) => ({ id, label: g.label })));
const INTAKE = [
  ['project-knowledge/', 'engineering-codebase-onboarding'],
  ['docs/specs/', 'engineering-spec-backfill'],
  ['rủi ro', 'engineering-repo-audit'],
];

const lf = (t) => t.replace(/\r\n/g, '\n');

// H2 trong khối code là nội dung mẫu, không phải mục của file.
function h2List(text) {
  const out = [];
  let fence = false;
  for (const l of lf(text).split('\n')) {
    if (/^\s*```/.test(l)) { fence = !fence; continue; }
    if (!fence && l.startsWith('## ')) out.push(l.slice(3).trim());
  }
  return out;
}

const fmValue = (text, key) => {
  const fm = lf(text).match(/^---\n([\s\S]*?)\n---/);
  const m = fm && fm[1].match(new RegExp(`^${key}:\\s*(.*)$`, 'm'));
  return m ? m[1].trim().replace(/^"(.*)"$/, '$1') : undefined;
};

// Bảng đầu tiên (khối dòng bắt đầu bằng '|') kể từ dòng chứa `from`.
function tableAfter(lines, from) {
  const start = lines.findIndex((l) => l.includes(from));
  if (start < 0) return [];
  const rows = [];
  for (const l of lines.slice(start + 1)) {
    if (l.startsWith('|')) rows.push(l);
    else if (rows.length) break;
  }
  return rows;
}

export { GROUPS, h2List };

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const ENG = path.join(REPO_ROOT, 'plugins', 'engineering');
  const read = (...p) => {
    try { return lf(fs.readFileSync(path.join(ENG, ...p), 'utf8')); } catch { return ''; }
  };

  const dirs = fs.readdirSync(path.join(ENG, 'skills')).filter((d) => fs.existsSync(path.join(ENG, 'skills', d, 'SKILL.md')));
  ok(JSON.stringify([...dirs].sort()) === JSON.stringify(ORDERED.map((s) => s.id).sort()),
    `engineering-skill-frame AC1.1: thư mục skill khớp đúng 15 id của 6 nhóm (có: ${dirs.join(', ')})`);

  ORDERED.forEach(({ id, label }, i) => {
    const skill = read('skills', id, 'SKILL.md');
    ok(fmValue(skill, 'order') === String(i + 1), `engineering-skill-frame AC1.1: ${id} có order ${i + 1} (có ${fmValue(skill, 'order')})`);
    const title = fmValue(skill, 'title') ?? '';
    ok(title.startsWith(label) && !title.includes('(skill dùng chung)'),
      `engineering-skill-frame AC1.2: title của ${id} bắt đầu bằng "${label}" và không còn "(skill dùng chung)" (có "${title}")`);
    ok(fmValue(skill, 'name') === id, `engineering-skill-frame AC1.6: name của ${id} bằng tên thư mục`);
  });

  const pr = read('shared', 'principles.md');
  const prLines = pr.split('\n');
  const section = pr.slice(pr.indexOf('## Bản chất plugin'), pr.indexOf('\n## ', pr.indexOf('## Bản chất plugin') + 1));
  const groupRows = tableAfter(prLines, '## Bản chất plugin').join('\n');
  const counts = ORDERED.map(({ id }) => [id, groupRows.split(`\`${id}\``).length - 1]);
  ok(groupRows !== '' && counts.every(([, n]) => n === 1),
    `engineering-skill-frame AC1.3: bảng nhóm ở "Bản chất plugin" nêu mỗi id đúng một lần (${counts.filter(([, n]) => n !== 1).map(([id, n]) => `${id}=${n}`).join(', ')})`);
  ok(GROUPS.every((g) => groupRows.includes(g.label.trim())), 'engineering-skill-frame AC1.3: bảng nhóm nêu đủ 6 nhãn');
  // Câu cũ có định dạng "**recipe docs-only** — …" nên grep nguyên văn của AC luôn ra 0; kiểm cả cụm docs-only trong mục.
  ok(!pr.includes('docs-only, KHÔNG sinh mã nguồn') && !section.includes('docs-only'),
    'engineering-skill-frame AC1.3: "Bản chất plugin" không còn câu docs-only áp cho mọi skill');
  const intake = tableAfter(prLines, 'Tiếp nhận project có sẵn: muốn gì thì dùng skill nào');
  const bodyRows = intake.filter((r) => !/^\|\s*-/.test(r)).slice(1);
  ok(section.includes('Tiếp nhận project có sẵn: muốn gì thì dùng skill nào') && bodyRows.length === 3
    && INTAKE.every(([want, id]) => bodyRows.some((r) => r.includes(want) && r.includes(`\`${id}\``))),
    'engineering-skill-frame AC1.4: bảng "Tiếp nhận project có sẵn" đúng ba dòng onboarding / spec-backfill / repo-audit');

  const desc = JSON.parse(read('.manifest.json') || '{}').description ?? '';
  const pos = GROUPS.map((g) => desc.indexOf(g.label.trim()));
  ok(pos.every((p, i) => p >= 0 && (i === 0 || p > pos[i - 1])), 'engineering-skill-frame AC1.5: manifest description nêu 6 nhãn nhóm theo thứ tự');
  ok(ORDERED.every(({ id }) => desc.includes(id)), 'engineering-skill-frame AC1.5: manifest description nêu đủ 15 id');
}
