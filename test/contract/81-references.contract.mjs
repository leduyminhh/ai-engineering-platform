// Contract reference: file reference dài có mục lục và mọi reference được SKILL.md nêu trực tiếp (Anthropic Skill authoring best practices; request 2026-12-01-reference-toc).
const TOC_TITLE = 'Mục lục';
const TOC_MIN_LINES = 100;
const MIN_REFERENCES = 150;
const MIN_LONG = 25;

const lf = (t) => t.replace(/\r\n/g, '\n');
const lineCount = (t) => lf(t).replace(/\n$/, '').split('\n').length;
// Template artifact được chép nguyên ra project đích nên không được chèn mục lục.
const isArtifactTemplate = (t) => /^<!-- artifact-template/m.test(lf(t));

// H2 trong khối code là nội dung mẫu, không phải mục của file. Mọi dòng bắt đầu bằng ``` đổi trạng thái khối, kể cả hàng rào bốn dấu
// (có ở task-template-*.md, hiện < 100 dòng): file dài nào lồng ``` trong hàng rào bốn dấu thì cần đo theo độ dài hàng rào.
function h2List(text) {
  const out = [];
  let fence = false;
  for (const l of lf(text).split('\n')) {
    if (/^\s*```/.test(l)) { fence = !fence; continue; }
    if (!fence && l.startsWith('## ')) out.push(l.slice(3).trim());
  }
  return out;
}

/** Trả '' khi mục lục hợp lệ, ngược lại là thông báo kèm khối cần chép. */
function tocProblem(text) {
  const h2 = h2List(text);
  const hasToc = h2[0] === TOC_TITLE;
  const want = hasToc ? h2.slice(1) : h2;
  const block = [`## ${TOC_TITLE}`, '', ...want.map((t) => `- ${t}`)].join('\n');
  if (!hasToc) return `thiếu "## ${TOC_TITLE}" ngay trước H2 đầu tiên; chèn khối:\n${block}`;
  const lines = lf(text).split('\n');
  const start = lines.indexOf(`## ${TOC_TITLE}`);
  const got = [];
  for (const l of lines.slice(start + 1)) {
    if (l.startsWith('## ')) break;
    if (l.startsWith('- ')) got.push(l.slice(2).trim());
  }
  return JSON.stringify(got) === JSON.stringify(want) ? '' : `mục lục lệch H2 của file; thay bằng khối:\n${block}`;
}

// Nêu thư mục cha là đủ: project-knowledge/, java-spring/, python/, spring-boot/ là bộ file cùng loại được gọi như một khối.
function directlyReferenced(skillText, rel) {
  const parts = rel.split('/');
  const dirs = parts.slice(0, -1).map((_, i) => `references/${parts.slice(0, i + 1).join('/')}/`);
  return [`references/${rel}`, ...dirs].some((s) => skillText.includes(s));
}

const walk = (fs, path, dir) => (fs.existsSync(dir)
  ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(fs, path, path.join(dir, e.name)) : [path.join(dir, e.name)]))
  : []);

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;

  {
    const toc = (items) => `## ${TOC_TITLE}\n\n${items.map((i) => `- ${i}`).join('\n')}\n\n`;
    ok(tocProblem('# T\n\n## A\n\n## B\n') !== '', 'references fixture AC3.1: thiếu mục lục → báo lỗi');
    ok(tocProblem('# T\n\n## A\n\n## B\n').includes(`${toc(['A', 'B']).trimEnd()}`), 'references fixture: khối mong đợi khi thiếu mục lục liệt kê đủ mọi H2');
    ok(tocProblem(`# T\n\n${toc(['A', 'B'])}## A\n\n## B\n`) === '', 'references fixture: mục lục đủ H2 → hợp lệ');
    ok(tocProblem(`# T\n\n${toc(['A'])}## A\n\n## B\n`) !== '', 'references fixture: mục lục thiếu một H2 → báo lỗi');
    ok(tocProblem(`# T\n\n${toc(['A'])}## A\n\n\`\`\`md\n## Trong khối code\n\`\`\`\n`) === '', 'references fixture: H2 trong khối code không bị tính');
    ok(isArtifactTemplate('---\nname: x\n---\n\n<!-- artifact-template\ntype: workflow\n-->\n'), 'references fixture: khối artifact-template được nhận ra');
    ok(directlyReferenced('xem references/a.md', 'a.md') && directlyReferenced('xem references/python/', 'python/README.md'),
      'references fixture: nêu đường dẫn file hoặc thư mục cha là trỏ trực tiếp');
    ok(!directlyReferenced('xem references/a.md', 'b.md') && !directlyReferenced('xem references/a.md', 'sub/a.md'),
      'references fixture: file không được nêu (kể cả cùng tên ở thư mục con) là lỗi');
  }

  const skillDirs = [];
  const addSkills = (base) => {
    if (!fs.existsSync(base)) return;
    for (const d of fs.readdirSync(base)) if (fs.existsSync(path.join(base, d, 'SKILL.md'))) skillDirs.push(path.join(base, d));
  };
  addSkills(path.join(REPO_ROOT, 'core', 'skills'));
  for (const p of fs.readdirSync(path.join(REPO_ROOT, 'plugins'))) addSkills(path.join(REPO_ROOT, 'plugins', p, 'skills'));

  let refCount = 0;
  let longCount = 0;
  const exempt = [];
  for (const sd of skillDirs) {
    const skillText = lf(fs.readFileSync(path.join(sd, 'SKILL.md'), 'utf8'));
    for (const f of walk(fs, path, path.join(sd, 'references')).filter((x) => x.endsWith('.md'))) {
      const relRef = path.relative(path.join(sd, 'references'), f).split(path.sep).join('/');
      const label = path.relative(REPO_ROOT, f).split(path.sep).join('/');
      const text = fs.readFileSync(f, 'utf8');
      refCount++;
      ok(directlyReferenced(skillText, relRef), `references AC2.2: ${label} được SKILL.md nêu trực tiếp (đường dẫn hoặc thư mục cha)`);
      if (lineCount(text) > TOC_MIN_LINES) {
        if (isArtifactTemplate(text)) {
          exempt.push(label);
          continue;
        }
        longCount++;
        const problem = tocProblem(text);
        ok(problem === '', `references AC1.1: ${label} dài hơn ${TOC_MIN_LINES} dòng có mục lục${problem ? ` — ${problem}` : ''}`);
      }
    }
  }
  // Workflow đọc reference theo cùng luật, thân là WORKFLOW.md (request 2026-12-02-workflow-token-budget AC1.3); không tính vào số đếm của skill.
  const wfRoot = path.join(REPO_ROOT, 'workflows');
  for (const w of fs.existsSync(wfRoot) ? fs.readdirSync(wfRoot) : []) {
    const body = path.join(wfRoot, w, 'WORKFLOW.md');
    if (!fs.existsSync(body)) continue;
    const bodyText = lf(fs.readFileSync(body, 'utf8'));
    for (const f of walk(fs, path, path.join(wfRoot, w, 'references')).filter((x) => x.endsWith('.md'))) {
      const relRef = path.relative(path.join(wfRoot, w, 'references'), f).split(path.sep).join('/');
      const label = path.relative(REPO_ROOT, f).split(path.sep).join('/');
      const text = fs.readFileSync(f, 'utf8');
      ok(directlyReferenced(bodyText, relRef), `workflow references AC1.3: ${label} được WORKFLOW.md nêu trực tiếp`);
      if (lineCount(text) > TOC_MIN_LINES) {
        const problem = tocProblem(text);
        ok(problem === '', `workflow references AC1.3: ${label} dài hơn ${TOC_MIN_LINES} dòng có mục lục${problem ? ` — ${problem}` : ''}`);
      }
    }
  }
  // Chỉ hai template artifact dài được miễn; thêm file thứ ba vào danh sách này là quyết định có chủ ý, không phải lọt marker.
  ok(exempt.sort().join(',') === [
    'core/skills/artifact-templates/references/task.template.md',
    'core/skills/artifact-templates/references/workflow.template.md',
  ].join(','), `references AC1.3: tập file dài được miễn mục lục là đúng hai template artifact (=${exempt.join(', ')})`);
  const planExec = path.join(REPO_ROOT, 'core', 'skills', 'plan-execution');
  ok(['SKILL.md', 'references/task-loop.md'].every((f) => lf(fs.readFileSync(path.join(planExec, f), 'utf8')).includes('task-size.md')),
    'references AC2.1: SKILL.md và task-loop.md của plan-execution cùng trỏ task-size.md');
  ok(refCount >= MIN_REFERENCES, `references: quét ${refCount} file reference (kỳ vọng ≥ ${MIN_REFERENCES})`);
  ok(longCount >= MIN_LONG, `references: quét ${longCount} file dài hơn ${TOC_MIN_LINES} dòng (kỳ vọng ≥ ${MIN_LONG})`);
}
