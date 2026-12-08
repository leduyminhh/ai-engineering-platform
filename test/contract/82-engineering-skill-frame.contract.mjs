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
  let fence = null;
  for (const l of lf(text).split('\n')) {
    const m = l.match(/^\s*(```|~~~)/);
    if (m && (!fence || m[1] === fence)) { fence = fence ? null : m[1]; continue; }
    if (!fence && l.startsWith('## ')) out.push(l.slice(3).trim());
  }
  return out;
}

const FRAME = ['Ranh giới an toàn', 'Quy trình', 'Quan hệ với các skill khác', 'Verification (trước khi báo hoàn thành)'];
const OPTIONAL_SIGNS = 'Dấu hiệu đang tự biện minh';
// debugging giữ tên riêng "Dấu hiệu đang đoán thay vì điều tra" (pin 47), nên vị trí kiểm theo tiền tố chung.
const SIGNS_PREFIX = 'Dấu hiệu';
const MAP = 'Bản đồ tài liệu';

/** Lỗi khung H2 của một SKILL.md engineering (rỗng = đạt). hasRefs: skill có references/ hoặc scripts/. */
function frameProblems(text, { hasRefs }) {
  const h2 = h2List(text);
  const at = (t) => h2.findIndex((h) => h === t || (t === 'Quy trình' && h.startsWith(t)));
  const out = [];
  const pos = FRAME.map((t) => {
    const i = at(t);
    if (i < 0) out.push(`thiếu "## ${t}"`);
    return i;
  });
  const present = pos.filter((i) => i >= 0);
  if (present.some((i, k) => k > 0 && i < present[k - 1])) out.push(`thứ tự H2 phải là ${FRAME.map((t) => `"${t}"`).join(' → ')}`);
  const signs = h2.findIndex((h) => h.startsWith(SIGNS_PREFIX));
  if (signs >= 0 && pos[1] >= 0 && pos[2] >= 0 && !(pos[1] < signs && signs < pos[2])) {
    out.push(`"${h2[signs]}" phải nằm giữa "Quy trình" và "Quan hệ với các skill khác"`);
  }
  if (h2.filter((h) => h.startsWith('Quan hệ với')).length > 1) out.push('có hơn một H2 bắt đầu bằng "Quan hệ với"');
  const map = h2.indexOf(MAP);
  if (hasRefs && map < 0) out.push(`thiếu "## ${MAP}" (skill có references/ hoặc scripts/)`);
  else if (map >= 0 && map !== h2.length - 1) out.push(`"## ${MAP}" phải là H2 cuối`);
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

export { GROUPS, h2List, frameProblems };

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const ENG = path.join(REPO_ROOT, 'plugins', 'engineering');
  const read = (...p) => {
    try { return lf(fs.readFileSync(path.join(ENG, ...p), 'utf8')); } catch { return ''; }
  };

  {
    const doc = (...hs) => `# T\n\n${hs.map((h) => `## ${h}\n\nx\n`).join('\n')}`;
    const [R, P, Q, V] = FRAME;
    const good = [R, `${P} — a`, `${OPTIONAL_SIGNS}`, Q, V, MAP];
    ok(frameProblems(doc(...good), { hasRefs: true }).length === 0, 'engineering-skill-frame fixture: khung đủ → không lỗi');
    const cases = [
      ['thiếu Quan hệ', doc(R, P, V, MAP), `thiếu "## ${Q}"`],
      ['thiếu Verification', doc(R, P, Q, MAP), `thiếu "## ${V}"`],
      ['thiếu Bản đồ khi có references/', doc(R, P, Q, V), `thiếu "## ${MAP}"`],
      ['Verification đứng trước Quan hệ', doc(R, P, V, Q, MAP), 'thứ tự H2'],
      ['hai H2 "Quan hệ với"', doc(R, P, Q, 'Quan hệ với plan.md', V, MAP), 'hơn một H2'],
      ['Dấu hiệu nằm sau Quan hệ', doc(R, P, Q, OPTIONAL_SIGNS, V, MAP), 'phải nằm giữa'],
      ['Dấu hiệu tên riêng nằm sau Quan hệ', doc(R, P, Q, 'Dấu hiệu đang đoán thay vì điều tra', V, MAP), 'phải nằm giữa'],
    ];
    for (const [name, text, want] of cases) {
      const got = frameProblems(text, { hasRefs: true });
      ok(got.length === 1 && got[0].includes(want),
        `engineering-skill-frame fixture AC2.2: ${name} → đúng một lỗi "${want}" (có ${got.length}: ${got.join(' | ')})`);
    }
    for (const f of ['```', '~~~']) {
      const fenced = `# T\n\n## ${R}\n\n## ${P}\n\n${f}md\n## ${Q}\n${f}\n\n## ${V}\n`;
      ok(frameProblems(fenced, { hasRefs: false }).some((e) => e.includes(Q)), `engineering-skill-frame fixture AC2.2: H2 trong khối code ${f} không được tính`);
    }
    ok(frameProblems(doc(R, P, Q, V), { hasRefs: false }).length === 0, 'engineering-skill-frame fixture: không references/ thì Bản đồ tuỳ chọn');
  }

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
    const hasRefs = ['references', 'scripts'].some((d) => fs.existsSync(path.join(ENG, 'skills', id, d)));
    const problems = frameProblems(skill, { hasRefs });
    ok(problems.length === 0, `engineering-skill-frame AC2.1/AC2.3/AC2.7: ${id} theo khung H2 chung${problems.length ? ` — ${problems.join('; ')}` : ''}`);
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

  // Ngưỡng tính trên bộ câu routing cố định 63 positive; 44 là số negative engineering đo trước khi sửa description (2026-12-08).
  const S = await import(ctx.pathToFileURL(path.join(REPO_ROOT, 'scripts', 'routing-score.mjs')).href);
  const data = S.loadRoutingData();
  const m = S.measure({ docs: S.loadRoutingDocs(), data });
  const eng = new Set(ORDERED.map((s) => s.id));
  const total = (kind) => [...eng].reduce((n, id) => n + (data[id]?.[kind]?.length ?? 0), 0);
  const missed = (kind) => m.misses.filter((x) => x.kind === kind && eng.has(x.id)).length;
  const posHit = total('positive') - missed('positive');
  const negHit = total('negative') - missed('negative');
  const steal = m.misses.filter((x) => x.kind === 'positive' && !eng.has(x.id) && eng.has(x.top)).length;
  ok(posHit >= 56, `engineering-skill-frame AC3.1: positive của 15 skill engineering ≥ 56 (có ${posHit}/${total('positive')})`);
  ok(steal <= 20, `engineering-skill-frame AC3.4: skill engineering giành hạng 1 của skill khác ≤ 20 lần (có ${steal})`);
  ok(negHit >= 44, `engineering-skill-frame AC3.6: negative engineering không thấp hơn 44 (có ${negHit}/${total('negative')})`);
}
