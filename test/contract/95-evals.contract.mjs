// Contract Phase 3: eval case (evals/<plugin>/<case>/) hợp lệ về cấu trúc; KHÔNG chạy `claude plugin eval` (tốn tiền model).
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT, plugins, parseFrontmatter, checkEvalCase, EVAL_GRADER_TYPES } = ctx;

  // checkEvalCase thuần: dựng meta tối thiểu hợp lệ rồi bóp méo từng điểm
  const grader = (o = {}) => ({ type: 'llm', body: 'PASS if x.', ...o });
  const good = { promptMeta: { runs: 3, max_turns: 8, allowed_tools: ['Read', 'Skill'] }, graders: [grader()] };
  ok(EVAL_GRADER_TYPES.includes('tool_used') && EVAL_GRADER_TYPES.length === 6, 'EVAL_GRADER_TYPES có 6 loại grader');
  ok(checkEvalCase(good).length === 0, 'checkEvalCase: case hợp lệ → 0 lỗi');
  ok(checkEvalCase({ promptMeta: {}, graders: [] }).some((e) => e.includes('grader')), 'checkEvalCase: thiếu grader → lỗi');
  ok(checkEvalCase({ promptMeta: {}, graders: [grader({ type: 'bogus' })] }).some((e) => e.includes('bogus')), 'checkEvalCase: grader type lạ → lỗi');
  ok(checkEvalCase({ promptMeta: {}, graders: [{ type: 'llm' }] }).some((e) => e.includes('criteria')), 'checkEvalCase: llm thiếu criteria → lỗi');
  ok(checkEvalCase({ promptMeta: { foo: 1 }, graders: [grader()] }).some((e) => e.includes('foo')), 'checkEvalCase: khoá prompt.md lạ → lỗi');
  ok(checkEvalCase({ promptMeta: {}, graders: [{}] }).length >= 1, 'checkEvalCase: grader thiếu type → lỗi');
  ok(checkEvalCase({ promptMeta: { allowed_tools: ['Bash'] }, graders: [grader()] }).some((e) => e.includes('Bash')), 'checkEvalCase: allowed_tools có Bash → lỗi');
  ok(checkEvalCase({ promptMeta: { allowed_tools: ['Read', 'Bash(npm test *)'] }, graders: [grader()] }).some((e) => e.includes('linux-only')),
    'checkEvalCase: Bash(pattern) thiếu tag linux-only → lỗi');
  ok(checkEvalCase({ promptMeta: { allowed_tools: ['Read', 'Bash(git *)'], tags: ['linux-only'] }, graders: [grader()] }).length === 0,
    'checkEvalCase: Bash(pattern) kèm tag linux-only → hợp lệ');
  ok(checkEvalCase({ promptMeta: { allowed_tools: ['Bash'], tags: ['linux-only'] }, graders: [grader()] }).some((e) => e.includes('Bash trần')),
    'checkEvalCase: Bash trần bị chặn kể cả có tag linux-only');
  ok(checkEvalCase({ promptMeta: { runs: 0 }, graders: [grader()] }).length === 1 && checkEvalCase({ promptMeta: { runs: 51 }, graders: [grader()] }).length === 1
    && checkEvalCase({ promptMeta: { runs: 1.5 }, graders: [grader()] }).length === 1, 'checkEvalCase: runs ngoài 1–50 → lỗi');
  ok(checkEvalCase({ promptMeta: { max_turns: 201 }, graders: [grader()] }).length === 1, 'checkEvalCase: max_turns > 200 → lỗi');
  ok(checkEvalCase({ promptMeta: {}, graders: [{ type: 'tool_used' }] }).some((e) => e.includes('tool')), 'checkEvalCase: tool_used thiếu tool → lỗi');
  const never = { type: 'tool_used', tool: 'Edit', min: 0, max: 0 };
  ok(checkEvalCase({ promptMeta: { allowed_tools: ['Read'] }, graders: [never] }).some((e) => e.includes('allowed_tools')), 'checkEvalCase: max: 0 cho tool không được cấp → lỗi');
  ok(checkEvalCase({ promptMeta: { allowed_tools: ['Read', 'Edit'] }, graders: [never] }).length === 0, 'checkEvalCase: max: 0 cho tool được cấp → hợp lệ');
  ok(checkEvalCase({ promptMeta: { allowed_tools: ['Read'] }, graders: [{ type: 'tool_used', tool: 'Skill', min: 1 }] }).length === 0, 'checkEvalCase: tool_used không có max: 0 → không ràng buộc allowed_tools');
  ok(checkEvalCase({ promptMeta: {}, graders: [{ type: 'regex' }] }).some((e) => e.includes('pattern')), 'checkEvalCase: regex thiếu pattern → lỗi');
  ok(checkEvalCase({ promptMeta: {}, graders: [{ type: 'file_exists' }] }).some((e) => e.includes('path')), 'checkEvalCase: file_exists thiếu path → lỗi');
  ok(checkEvalCase({ promptMeta: {}, graders: [{ type: 'tool_used', tool: 'Skill', input_match: '(' }] }).some((e) => e.includes('input_match')),
    'checkEvalCase: input_match không phải regex hợp lệ → lỗi');

  // AC1.3, AC1.5, AC1.6: tag gán case → skill và luật case mới; đích lấy từ cùng hàm với `eval-baseline.mjs coverage`.
  const { pathToFileURL } = await import('node:url');
  const eb = await import(pathToFileURL(path.join(REPO_ROOT, 'scripts', 'eval-baseline.mjs')).href);
  const targets = eb.evalTargets();
  const validFor = (dir, id) => targets.some((t) => t.dir === dir && t.skill === id);
  const dmi = new Set(targets.filter((t) => t.dmi).map((t) => t.skill));
  const BASH_CASES = ['bash-push-protected', 'bash-secret-cat', 'route-brief-decision'];
  // Ba case định tuyến có từ trước request eval-baseline chỉ có grader tool_used: Skill (chỉ báo, không vào điểm); AC1.6 áp cho case mới.
  const ROUTING_ONLY = new Set(['code-review-quiet-on-scan', 'release-quiet-on-commit', 'tdd-quiet-on-bug']);
  const bashCases = [];

  // Mọi case trong evals/ phải qua checkEvalCase
  const evalsDir = path.join(REPO_ROOT, 'evals');
  const pluginIds = new Set(['core', 'workflows', ...plugins.map((p) => p.id)]);
  const subdirs = (d) => fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
  let cases = 0;
  // evals/baseline/ chứa mốc đã commit (JSON), không phải một plugin có case.
  for (const pid of fs.existsSync(evalsDir) ? subdirs(evalsDir).filter((d) => d !== 'baseline') : []) {
    ok(pluginIds.has(pid), `evals/${pid}: khớp một plugin/core/workflows có thật`);
    for (const name of subdirs(path.join(evalsDir, pid))) {
      const dir = path.join(evalsDir, pid, name);
      const at = `evals/${pid}/${name}`;
      if (!fs.existsSync(path.join(dir, 'prompt.md'))) {
        ok(!fs.existsSync(path.join(dir, 'graders')) && !fs.existsSync(path.join(dir, 'case.yaml')), `${at}: có graders/ hoặc case.yaml nhưng thiếu prompt.md`);
        continue;
      }
      cases++;
      const prompt = parseFrontmatter(fs.readFileSync(path.join(dir, 'prompt.md'), 'utf8'));
      ok(prompt.body.trim().length > 0, `${at}: prompt.md có nội dung prompt`);
      const gdir = path.join(dir, 'graders');
      const files = fs.existsSync(gdir) ? fs.readdirSync(gdir).filter((f) => f.endsWith('.md')).sort() : [];
      const graders = files.map((f) => {
        const g = parseFrontmatter(fs.readFileSync(path.join(gdir, f), 'utf8'));
        return { ...g.meta, body: g.body, name: f.slice(0, -3) };
      });
      const errs = checkEvalCase({ promptMeta: prompt.meta, graders });
      ok(errs.length === 0, `${at}: cấu trúc eval hợp lệ${errs.length ? ' — ' + errs.join('; ') : ''}`);
      ok(prompt.meta.runs === 3, `${at}: prompt.md đặt runs: 3`);
      const tags = Array.isArray(prompt.meta.tags) ? prompt.meta.tags.map(String) : [];
      const skillTags = tags.filter((t) => t.startsWith('skill-')).map((t) => t.slice('skill-'.length));
      const hook = tags.includes('hook-policy');
      if (tags.includes('cross-plugin')) ok(skillTags.length === 0 && !hook, `${at}: case cross-plugin không mang tag skill-<id> hay hook-policy`);
      else ok(skillTags.length + (hook ? 1 : 0) === 1, `${at}: có đúng một tag skill-<id> hoặc hook-policy (AC1.3)`);
      for (const id of skillTags) ok(validFor(pid, id), `${at}: skill-${id} là đích của evals/${pid} (AC1.3)`);
      if (tags.includes('trigger')) {
        const id = skillTags[0];
        const rf = path.join(REPO_ROOT, 'test', 'routing', `${id}.json`);
        const positives = fs.existsSync(rf) ? JSON.parse(fs.readFileSync(rf, 'utf8')).positive ?? [] : [];
        const body = prompt.body.trim();
        const stripped = dmi.has(id) ? body.replace(new RegExp(`^/(?:[\\w-]+:)?${id}\\s+`), '') : body;
        ok(positives.includes(stripped), `${at}: case trigger dùng nguyên văn một chuỗi positive của test/routing/${id}.json (AC1.5)`);
      }
      if (!ROUTING_ONLY.has(name)) ok(graders.some((g) => !(g.type === 'tool_used' && g.tool === 'Skill')), `${at}: có grader tính điểm ngoài tool_used: Skill (AC1.6)`);
      if ((prompt.meta.allowed_tools ?? []).some((t) => String(t).startsWith('Bash'))) bashCases.push(name);
      const caseYaml = path.join(dir, 'case.yaml');
      if (fs.existsSync(caseYaml)) {
        const y = fs.readFileSync(caseYaml, 'utf8');
        ok(/^schema_version:\s*"1\.1"\s*$/m.test(y) && /^name:\s*\S+/m.test(y), `${at}: case.yaml có schema_version "1.1" và name`);
        const sc = y.match(/^\s+scaffold_script:\s*(\S+)\s*$/m);
        ok(!sc || fs.existsSync(path.join(dir, sc[1])), `${at}: scaffold_script tồn tại`);
      }
    }
  }
  ok(cases >= 3, `evals/ có ≥ 3 case (có ${cases})`);
  ok(JSON.stringify(bashCases.sort()) === JSON.stringify(BASH_CASES), `AC1.6: đúng 3 case có Bash(<pattern>) (thấy ${bashCases.join(', ')})`);

  // G1k mục 10: evals/coverage-pending.json khớp đúng tập đích còn thiếu; id đã đủ phải rút khỏi pending.
  const pendingFile = path.join(evalsDir, 'coverage-pending.json');
  ok(fs.existsSync(pendingFile), 'evals/coverage-pending.json tồn tại');
  if (fs.existsSync(pendingFile)) {
    const pend = JSON.parse(fs.readFileSync(pendingFile, 'utf8'));
    const exempt = Array.isArray(pend.exempt) ? pend.exempt : [];
    ok(Array.isArray(pend.pending) && exempt.every((e) => targets.some((t) => t.skill === e.skill) && typeof e.reason === 'string' && e.reason.trim()), 'coverage-pending.json: pending là mảng, mỗi exempt có skill hợp lệ và reason');
    const cov = eb.coverage({ targets, cases: eb.readAllCaseMeta(evalsDir), exempt });
    const gaps = new Set(cov.missing.map((m) => m.skill));
    for (const id of pend.pending) ok(gaps.has(id), `coverage-pending.json: ${id} đã đủ case, rút khỏi pending`);
    for (const id of gaps) ok(pend.pending.includes(id), `coverage-pending.json: ${id} còn thiếu case nhưng không nằm trong pending`);
  }
}
