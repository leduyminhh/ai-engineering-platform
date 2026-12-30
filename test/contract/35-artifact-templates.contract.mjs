// Contract artifact-templates: helper khối header, mục lục skill core `artifact-templates` và từng template qua validator của chính nó.
import { TEMPLATES_DIR, templateHeader, stripTemplateHeader, templateIndex } from '../../cli/lib/templates.mjs';
import { splitList } from '../../cli/lib/plugins.mjs';
import { coworkSkillIds } from '../../cli/lib/pack.mjs';

export default async function run({ ok, ctx }) {
  const { fs, path, pathToFileURL, CORE_DIR, PLUGINS_DIR, core, plugins, workflows, allAgents, parseFrontmatter, checkWorkflowBody, missingAnchors, checkSourceKeys, checkSkillBody, checkDescription, checkDescriptionStyle, checkAgentDescription, checkAgentTools } = ctx;
  const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

  // 1. UNIT: templateHeader / stripTemplateHeader — một hành vi, nhiều đầu vào.
  {
    const HDR = '<!-- artifact-template\ntype: demo\nversion: 2\nvalidator: chưa có\nsources: A; B\nBỏ khối này khi chép template ra dùng.\n-->';
    const FM = '---\nname: x\n---';
    const cases = [
      { name: 'header ở đầu file', text: `${HDR}\n\n# Tiêu đề\n`, stripped: '# Tiêu đề\n' },
      { name: 'header sau frontmatter', text: `${FM}\n\n${HDR}\n\n# Tiêu đề\n`, stripped: `${FM}\n\n# Tiêu đề\n` },
      { name: 'file CRLF', text: `${FM}\n\n${HDR}\n\n# Tiêu đề\n`.replace(/\n/g, '\r\n'), stripped: `${FM}\n\n# Tiêu đề\n`.replace(/\n/g, '\r\n') },
      { name: 'không có header', text: `${FM}\n\n# Tiêu đề\n`, stripped: `${FM}\n\n# Tiêu đề\n`, none: true },
    ];
    for (const c of cases) {
      const h = templateHeader(c.text);
      if (c.none) ok(h === null, `templateHeader: ${c.name} → null`);
      else {
        ok(!!h && h.type === 'demo' && h.version === 2 && h.validator === 'chưa có' && h.sources === 'A; B',
          `templateHeader: ${c.name} → đọc đủ type/version/validator/sources`);
      }
      ok(stripTemplateHeader(c.text) === c.stripped, `stripTemplateHeader: ${c.name}`);
    }
    const fm = parseFrontmatter(stripTemplateHeader(cases[1].text));
    ok(fm.meta.name === 'x', 'stripTemplateHeader: frontmatter còn đọc được sau khi bỏ header');
    ok(parseFrontmatter(cases[1].text).meta.name === 'x', 'header sau frontmatter: parser vẫn đọc được frontmatter');
  }

  // 2. Mục lục SKILL.md: mỗi dòng trỏ tới file có header đúng loại.
  const skillFile = path.join(CORE_DIR, 'skills', 'artifact-templates', 'SKILL.md');
  ok(fs.existsSync(skillFile), 'core/skills/artifact-templates/SKILL.md tồn tại');
  ok(path.basename(path.dirname(TEMPLATES_DIR)) === 'artifact-templates' && path.basename(TEMPLATES_DIR) === 'references',
    'TEMPLATES_DIR trỏ tới core/skills/artifact-templates/references');
  const skillText = fs.existsSync(skillFile) ? read(skillFile) : '';
  const index = templateIndex(skillText);
  ok(index.length > 0, 'mục lục artifact-templates có ít nhất một dòng');
  const TYPES = ['skill', 'agent', 'workflow', 'requirement', 'design', 'plan', 'task', 'adr', 'project-knowledge', 'handoff', 'spec', 'brief', 'specs-readme', 'quality-bar', 'bugfix'];
  ok(JSON.stringify(index.map((r) => r.type).sort()) === JSON.stringify([...TYPES].sort()),
    `mục lục artifact-templates có đúng 15 loại (đang có: ${index.map((r) => r.type).join(', ')})`);
  const tplOf = (type) => {
    const row = index.find((r) => r.type === type);
    return row ? read(path.join(path.dirname(skillFile), row.file)) : '';
  };
  for (const row of index) {
    const target = path.join(path.dirname(skillFile), row.file);
    const exists = fs.existsSync(target);
    ok(exists, `mục lục: ${row.type} → ${row.file} tồn tại`);
    if (!exists) continue;
    // Dòng thư mục (project-knowledge): mọi .md bên trong có header; file khác (tech-stack.yml) không có header, được miễn.
    const files = row.isDir
      ? fs.readdirSync(target).filter((n) => n.endsWith('.md')).sort().map((n) => path.join(target, n))
      : [target];
    if (row.isDir) ok(files.length > 0, `mục lục: ${row.type} → ${row.file} có ít nhất một file .md`);
    for (const file of files) {
      const rel = path.relative(path.dirname(skillFile), file).split(path.sep).join('/');
      const h = templateHeader(fs.readFileSync(file, 'utf8'));
      ok(h !== null, `${rel}: có khối <!-- artifact-template -->`);
      // Header và mục lục lặp cùng thông tin; kiểm lệch để không trôi dần (bỏ dấu backtick của cột Validator).
      ok(!!h && h.validator === row.validator.replace(/`/g, '') && h.sources === row.sources, `${rel}: header validator/sources khớp dòng mục lục`);
      ok(!!h && h.type === row.type, `${rel}: header type khớp cột Loại (${row.type})`);
      ok(!!h && Number.isInteger(h.version) && h.validator !== '' && h.sources !== '', `${rel}: header đủ version/validator/sources`);
    }
  }

  {
    const row = index.find((r) => r.type === 'spec');
    ok(!!row && row.validator.includes('check-request.mjs'), 'AC1.1: mục lục có dòng spec với validator check-request.mjs');
    const tpl = tplOf('spec');
    for (const h of ['Mục đích', 'Phạm vi', 'Yêu cầu', 'Lịch sử']) {
      ok(new RegExp(`^## ${h}\\s*$`, 'm').test(tpl), `AC1.2: spec.template.md có mục ## ${h}`);
    }
    ok(/^- \*\*<năng-lực>\/R1\*\* — .*Nguồn: \[<slug>\]\(.*\) \(thêm\)/m.test(tpl), 'AC1.2: spec.template.md có dòng yêu cầu mẫu');
    ok(/^- ~~\*\*<năng-lực>\/R2\*\* — .*~~ đã bỏ bởi \[<slug>\]\(.*\)/m.test(tpl), 'AC1.2: spec.template.md có dòng yêu cầu bị bỏ mẫu');
  }

  {
    const tpl = tplOf('design');
    ok(/^## Ảnh hưởng spec\s*$/m.test(tpl), 'AC2.1: design.template.md có mục ## Ảnh hưởng spec');
    ok(tpl.indexOf('## Thiết kế') < tpl.indexOf('## Ảnh hưởng spec') && tpl.indexOf('## Ảnh hưởng spec') < tpl.indexOf('## Ngoài phạm vi'),
      'AC2.1: mục Ảnh hưởng spec nằm sau ## Thiết kế');
    ok(/^- <năng-lực>: thêm R<n>, đổi R<m>, bỏ R<k>/m.test(tpl) && /^Không ảnh hưởng: <lý do>/m.test(tpl),
      'AC2.1: design.template.md có cả hai dạng mẫu');
  }

  {
    const tpl = tplOf('quality-bar');
    ok(/^## Lệnh kiểm\s*$/m.test(tpl) && tpl.includes('| Lệnh | Ngưỡng | Owner |'), 'AC3.1: quality-bar.template.md có mục ## Lệnh kiểm và bảng | Lệnh | Ngưỡng | Owner |');
    ok(/^## Ngoại lệ\s*$/m.test(tpl) && tpl.includes('| Ngoại lệ | Lý do | Owner | Hạn |'), 'AC3.1: quality-bar.template.md có mục ## Ngoại lệ và bảng | Ngoại lệ | Lý do | Owner | Hạn |');
  }

  // 3. Workflow template qua validator workflow hiện có.
  {
    const tpl = tplOf('workflow');
    ok(tpl !== '', 'template workflow đọc được qua mục lục');
    const errs = checkWorkflowBody(tpl);
    ok(errs.length === 0, `template workflow PASS checkWorkflowBody${errs.length ? ' — ' + errs.join('; ') : ''}`);
    ok(missingAnchors(tpl).length === 0, 'template workflow chứa mọi dòng neo WF_ANCHORS');
    const keys = Object.fromEntries(Object.keys(parseFrontmatter(tpl).meta).map((k) => [k, true]));
    const kerrs = checkSourceKeys('workflow', keys);
    ok(Object.keys(keys).length > 0 && kerrs.length === 0, `template workflow: khoá frontmatter trong allowlist${kerrs.length ? ' — ' + kerrs.join('; ') : ''}`);
  }

  // 3b. Skill template: bản đã điền qua validator skill; bản thô giữ các điểm tiến hoá (checklist, vòng validate, 500 dòng, một tầng).
  {
    const raw = tplOf('skill');
    ok(raw !== '', 'template skill đọc được qua mục lục');
    const FILL = {
      '<skill-id>': 'demo-skill',
      '<Hành động một câu, ≤ 200 ký tự>': 'Soạn bản nháp mẫu cho một tình huống cụ thể.',
      '<trigger 1>': 'soạn mẫu một', '<trigger 2>': 'soạn mẫu hai', '<trigger 3>': 'soạn mẫu ba',
      '<tình huống>': 'cần việc khác',
      '<id-skill-khác>': 'git-workflow',
      '<n>': '9',
      '<Tiêu đề skill>': 'Demo Skill — mẫu',
      '<plan|execute>': 'plan',
    }; // placeholder còn lại (heading, checklist) điền 'mẫu'.
    const body = stripTemplateHeader(raw);
    const filled = body.replace(/<[^<>\n]+>/g, (p) => FILL[p] ?? 'mẫu');
    const fm = parseFrontmatter(filled);
    ok(fm.meta.name === 'demo-skill', 'template skill: frontmatter đọc được ở dòng 1 sau khi bỏ header');
    ok(parseFrontmatter(raw).meta.name === '<skill-id>', 'template skill: frontmatter đọc được khi header còn nguyên');
    const bodyErrs = checkSkillBody(fm.body);
    ok(bodyErrs.length === 0, `template skill (đã điền) PASS checkSkillBody${bodyErrs.length ? ' — ' + bodyErrs.join('; ') : ''}`);
    const ids = new Set([...core.stages.map((x) => x.id), ...plugins.flatMap((p) => p.stages.map((x) => x.id)),
      ...(workflows ? workflows.stages.map((x) => x.id) : []), ...allAgents.map((a) => a.id)]);
    const dErrs = checkDescription(fm.meta.description ?? '', ids, fm.meta.name);
    ok(dErrs.length === 0, `template skill (đã điền) PASS checkDescription${dErrs.length ? ' — ' + dErrs.join('; ') : ''}`);
    const sErrs = checkDescriptionStyle(fm.meta.description ?? '');
    ok(sErrs.length === 0, `template skill (đã điền) PASS checkDescriptionStyle${sErrs.length ? ' — ' + sErrs.join('; ') : ''}`);
    const kErrs = checkSourceKeys('skill', fm.meta);
    ok(Object.keys(fm.meta).length > 0 && kErrs.length === 0, `template skill: khoá frontmatter trong allowlist${kErrs.length ? ' — ' + kErrs.join('; ') : ''}`);
    for (const [needle, what] of [['- [ ]', 'checklist trong quy trình'], ['500 dòng', 'giới hạn SKILL.md 500 dòng'], ['một tầng', 'reference sâu một tầng']]) {
      ok(raw.includes(needle), `template skill (thô) có ${what}`);
    }
    ok(/validate[^\n]*→[^\n]*sửa[^\n]*→[^\n]*validate/i.test(raw), 'template skill (thô) có vòng validate → sửa → validate');
    ok(!fs.existsSync(path.join(path.dirname(CORE_DIR), 'templates', 'skills')), 'templates/skills/ đã bị xóa');
  }

  // 3c. Agent template: bản đã điền qua validator agent; bản thô giữ 3 tầng Phạm vi, Khi được gọi, bảng Report.
  {
    const raw = tplOf('agent');
    ok(raw !== '', 'template agent đọc được qua mục lục');
    const FILL = {
      '<plugin>': 'demo', '<slug>': 'agent',
      '<read-only|write>': 'write',
      '<Read, Edit, Write, Bash, Grep, Glob, Skill>': 'Read, Edit, Write, Bash, Grep, Glob, Skill',
      '<skill-1>': 'git-workflow', '<skill-2>': 'principles',
      '<n>': '30',
      '<glob/**>': 'src/**',
      '<Vai trò một câu, ≤ 200 ký tự>': 'Sửa mẫu trong một thư mục được giao',
      '<điều kiện gọi agent>': 'workflow cần một bước sửa mẫu',
    }; // placeholder còn lại (đầu vào, bước, dòng Report) điền 'mẫu'.
    const filled = stripTemplateHeader(raw).replace(/<[^<>\n]+>/g, (p) => FILL[p] ?? 'mẫu');
    const fm = parseFrontmatter(filled);
    ok(fm.meta.name === 'demo-agent', 'template agent: frontmatter đọc được ở dòng 1 sau khi bỏ header');
    ok(parseFrontmatter(raw).meta.name === '<plugin>-<slug>', 'template agent: frontmatter đọc được khi header còn nguyên');
    const agent = { mode: fm.meta.mode, skills: splitList(fm.meta.skills), tools: splitList(fm.meta.tools), writeScope: splitList(fm.meta.writeScope) };
    ok(agent.tools.length > 0 && agent.writeScope.length > 0, 'template agent (đã điền): khai tools và writeScope');
    const tErrs = checkAgentTools(agent);
    ok(tErrs.length === 0, `template agent (đã điền) PASS checkAgentTools${tErrs.length ? ' — ' + tErrs.join('; ') : ''}`);
    const mErrs = ctx.checkAgentModel({ id: 'demo-agent', model: fm.meta.model || null, effort: fm.meta.effort || null, body: fm.body || '' });
    ok(mErrs.length === 0, `AC1.1: template agent khai model${mErrs.length ? ' — ' + mErrs.join('; ') : ''}`);
    const dErrs = checkAgentDescription(fm.meta.description ?? '');
    ok(dErrs.length === 0, `template agent (đã điền) PASS checkAgentDescription${dErrs.length ? ' — ' + dErrs.join('; ') : ''}`);
    const kErrs = checkSourceKeys('agent', fm.meta);
    ok(Object.keys(fm.meta).length > 0 && kErrs.length === 0, `template agent: khoá frontmatter trong allowlist${kErrs.length ? ' — ' + kErrs.join('; ') : ''}`);
    for (const h of ['Vai trò', 'Phạm vi', 'Quy trình', 'Report trả về']) ok(fm.body.includes(`## ${h}`), `template agent (đã điền): có heading "## ${h}"`);
    const section = (h) => (raw.split(new RegExp(`^## ${h}\\s*$`, 'm'))[1] ?? '').split(/^## /m)[0];
    const scope = section('Phạm vi');
    for (const t of ['**Luôn làm:**', '**Hỏi trước:**', '**Không bao giờ:**']) ok(scope.includes(t), `template agent: Phạm vi có tầng ${t}`);
    const proc = section('Quy trình');
    ok(proc.trimStart().startsWith('Khi được gọi:'), 'template agent: Quy trình mở bằng "Khi được gọi:"');
    ok(/chạy[^\n]*→[^\n]*sửa[^\n]*→[^\n]*chạy/i.test(proc), 'template agent: Quy trình có bước kiểm chứng chạy → sửa → chạy lại');
    const rep = section('Report trả về');
    for (const r of ['Kết quả', 'Evidence', 'File đã đổi', 'Rủi ro còn lại']) ok(rep.includes(`| ${r} |`), `template agent: Report có dòng "| ${r} |"`);
    ok(rep.includes('agent_result'), 'SWC AC1.2: template agent: Report trỏ tới agent_result');
  }

  // 3d. Requirement / design / plan: validator là scripts/check-request.mjs (cảnh báo cấu trúc AC); ở đây pin thêm heading và mẫu dòng.
  {
    const heads = (t) => t.split('\n').filter((l) => /^#{1,3} /.test(l)).map((l) => l.trimEnd());
    const req = tplOf('requirement');
    ok(req !== '', 'template requirement đọc được qua mục lục');
    for (const h of ['Yêu cầu gốc', 'Bối cảnh', 'Ràng buộc', 'Tiêu chí chấp nhận', 'Không đổi (bugfix)']) {
      ok(heads(req).includes(`## ${h}`), `template requirement: có heading "## ${h}"`);
    }
    ok(req.includes('Hệ thống PHẢI'), 'template requirement: câu requirement dạng "Hệ thống PHẢI …"');
    ok(req.includes('**AC1.1** — Given'), 'template requirement: AC dạng "**AC1.1** — Given … When … Then …"');
    ok(/Given [^\n]*When [^\n]*Then /.test(req), 'template requirement: dòng AC đủ Given/When/Then');

    const design = tplOf('design');
    ok(design !== '', 'template design đọc được qua mục lục');
    for (const h of ['Vấn đề và lý do', 'Quyết định đã chốt', 'Tiêu chí chấp nhận', 'Thiết kế', 'Ngoài phạm vi và anti-goal', 'Ràng buộc', 'Kiểm thử', 'Để builder quyết', 'Rủi ro và câu hỏi mở']) {
      ok(heads(design).includes(`## ${h}`), `template design: có heading "## ${h}"`);
    }
    for (const m of ['- Ngày:', '- Trạng thái:', '- Requirement:']) ok(design.includes(m), `template design: có dòng "${m}"`);

    const plan = tplOf('plan');
    ok(plan !== '', 'template plan đọc được qua mục lục');
    ok(/^> \*\*For agentic workers:\*\*[^\n]*plan-execution/m.test(plan), 'template plan: header trỏ skill plan-execution');
    ok(!/superpowers:/.test(plan), 'template plan: không còn tham chiếu skill superpowers:*');
    for (const m of ['**Goal:**', '**Architecture:**', '**Tech Stack:**', '**Spec:** design.md', '**Requirement:**', '**Phủ AC:**']) {
      ok(plan.includes(m), `template plan: có "${m}"`);
    }
    for (const h of ['Global Constraints', 'Review Focus']) ok(heads(plan).includes(`## ${h}`), `template plan: có heading "## ${h}"`);
    ok(/^### Task 1: /m.test(plan), 'template plan: có khung "### Task 1: …"');
    ok(!/Phase/.test(plan), 'template plan: không còn khung Phase');

    const specStructure = read(path.join(PLUGINS_DIR, 'engineering', 'skills', 'engineering-spec-writing', 'references', 'spec-structure.md'));
    ok(!specStructure.includes('Phase/Task'), 'spec-structure.md: không còn "Phase/Task"');
    ok(specStructure.includes('artifact-templates'), 'spec-structure.md: plan.md trỏ tới template plan của artifact-templates');
  }

  // 3e. ADR (MADR 4.0, tiếng Việt) + project-knowledge + skill/agent đọc ADR trỏ về template core.
  {
    const heads = (t) => t.split('\n').filter((l) => /^#{1,3} /.test(l)).map((l) => l.trimEnd());
    const adr = tplOf('adr');
    ok(adr !== '', 'template adr đọc được qua mục lục');
    for (const h of ['## Bối cảnh và vấn đề', '## Yếu tố quyết định', '## Các phương án', '## Kết quả quyết định', '### Hệ quả', '### Xác nhận', '## Ưu nhược từng phương án']) {
      ok(heads(adr).includes(h), `template adr: có heading "${h}"`);
    }
    for (const m of ['- Trạng thái:', '- Ngày:', '- Người quyết định:']) ok(adr.includes(m), `template adr: có dòng metadata "${m}"`);

    const pkRow = index.find((r) => r.type === 'project-knowledge');
    ok(!!pkRow && pkRow.isDir === true, 'mục lục: project-knowledge là dòng thư mục');
    const pkDir = path.join(path.dirname(skillFile), 'references', 'project-knowledge');
    for (const n of ['project-overview.md', 'domain-context.md', 'architecture.md', 'source-structure.md', 'code-convention.md', 'tech-stack.yml']) {
      ok(fs.existsSync(path.join(pkDir, n)), `references/project-knowledge/${n} tồn tại`);
    }
    ok(fs.existsSync(path.join(pkDir, 'tech-stack.yml')) && templateHeader(fs.readFileSync(path.join(pkDir, 'tech-stack.yml'), 'utf8')) === null, 'tech-stack.yml: không có khối header');
    ok(skillText.includes('references/project-knowledge/') && skillText.includes('tech-stack.yml'), 'SKILL.md: mục lục và bản đồ tài liệu nhắc project-knowledge/tech-stack.yml');

    for (const rel of ['skills/engineering-adr/SKILL.md', 'skills/engineering-adr/references/adr-structure.md', 'agents/engineering-spec-analyst.md']) {
      const t = read(path.join(PLUGINS_DIR, 'engineering', rel));
      ok(!t.includes('Nygard'), `engineering/${rel}: không còn "Nygard"`);
      ok(t.includes('MADR') && t.includes('artifact-templates'), `engineering/${rel}: nhắc MADR và trỏ tới artifact-templates`);
    }
    const initDir = path.join(path.dirname(CORE_DIR), 'templates', 'init');
    for (const n of ['0001-vi-du-quyet-dinh.md', '0002-code-convention.md']) {
      const t = read(path.join(initDir, 'docs', 'decisions', n));
      ok(t.includes('## Bối cảnh và vấn đề') && t.includes('## Kết quả quyết định'), `ADR ví dụ ${n}: theo khung MADR tiếng Việt`);
    }
    for (const gone of ['project-knowledge', 'docs/decisions/_TEMPLATE.md']) {
      ok(!fs.existsSync(path.join(initDir, gone)), `templates/init/${gone} đã bị xóa`);
    }
  }

  // 3f. Task: bản thô giữ khung chung + header task; bản điền mẫu UC01 qua check-tasks.mjs; skill task-breakdown trỏ về core.
  {
    const raw = tplOf('task');
    ok(raw !== '', 'template task đọc được qua mục lục');
    const tbDir = path.join(PLUGINS_DIR, 'engineering', 'skills', 'engineering-task-breakdown');
    for (const h of ['## 2. Use case', '## 3. Bảng tổng task', '## 5. Chi tiết task', '## 6. Câu hỏi mở & giả định']) {
      ok(raw.includes(h), `template task (thô): có heading "${h}"`);
    }
    ok(['CT', 'DB', 'BE', 'FE-UI', 'FE-INT', 'E2E'].every((t) => raw.includes(`| \`${t}\` |`)), 'template task (thô): bảng đủ 6 loại task');
    ok(['**Ngữ cảnh:**', '**Acceptance criteria:**', '**File dự kiến:**', '**Lệnh verify:**', '**DoD:**'].every((m) => raw.includes(m)),
      'template task (thô): header task đủ Ngữ cảnh/AC/File dự kiến/Lệnh verify/DoD');
    ok(raw.includes('N/A — <lý do>') && raw.includes('[giả định]') && raw.includes('Chỉ sinh loại cần'), 'template task (thô): quy tắc N/A, [giả định], chỉ sinh loại cần');

    const checkScript = path.join(tbDir, 'scripts', 'check-tasks.mjs');
    const tb = await import(pathToFileURL(checkScript).href);
    const items = (p, n) => Array.from({ length: n }, (_, i) => `- **${p}${i + 1}. Mục:** x`).join('\n');
    // Điền mẫu UC01: bảng tổng của template có sẵn dòng CT/BE/FE-UI/FE-INT; khối chi tiết BE của template được nhân cho
    // CT/FE-UI/FE-INT (đổi ID, anchor, Loại) và thêm mục riêng theo loại (B1–B10, F1–F9) để check-tasks đọc đủ 4 task.
    const body = stripTemplateHeader(raw);
    const marker = body.match(/^<mục riêng theo loại[^\n]*>$/m)?.[0] ?? '';
    const bStart = body.indexOf('<a id="uc01-be-01"></a>');
    ok(marker !== '' && bStart >= 0 && bStart < body.indexOf(marker), 'template task (thô): có khối chi tiết UC01-BE-01 và dòng "mục riêng theo loại"');
    const beBlock = body.slice(bStart, body.indexOf(marker));
    const clone = (id, type, tail) => beBlock
      .replace(/uc01-be-01/g, id.toLowerCase()).replace(/UC01-BE-01/g, id)
      .replace('| Loại | BE |', `| Loại | ${type} |`) + tail;
    const feTail = `#### Frontend\n\n${items('F', 9)}\n\n`;
    const extra = [
      clone('UC01-CT-01', 'CT', '#### Contract\n\n- **Endpoint cần chốt:** x\n\n'),
      clone('UC01-FE-01', 'FE-UI', feTail),
      clone('UC01-FE-02', 'FE-INT', feTail),
    ].join('');
    const filled = body
      .replace(marker, () => `#### Backend\n\n${items('B', 10)}\n\n${extra}`)
      .replace(/<[^<>\n]+>/g, (p) => (/^<a id=|^<\/a>$/.test(p) ? p : 'mẫu'));
    const model = tb.parseTasks(filled);
    const res = tb.checkTasks(model);
    const probs = [...res.errors, ...res.warnings].map((p) => `${p.code} ${p.msg}`).join(' | ');
    ok(res.errors.length === 0 && res.warnings.length === 0, `template task (điền mẫu UC01) PASS check-tasks${probs ? ' — ' + probs : ''}`);
    ok(model.useCases.length === 1 && model.tasks.length === 4 && model.details.length === 4, 'template task (điền mẫu): đọc được 1 use case, 4 task, 4 chi tiết');
    ok(JSON.stringify(model.tasks.map((t) => [t.id, t.type])) === JSON.stringify([['UC01-CT-01', 'CT'], ['UC01-BE-01', 'BE'], ['UC01-FE-01', 'FE-UI'], ['UC01-FE-02', 'FE-INT']]),
      'template task (điền mẫu): bảng tổng có CT, BE, FE-UI, FE-INT với ID khớp Loại');

    const skill = read(path.join(tbDir, 'SKILL.md'));
    ok(skill.includes('artifact-templates') && !skill.includes('task-template-common.md'), 'engineering-task-breakdown SKILL.md: trỏ artifact-templates, không còn task-template-common.md');
    ok(!fs.existsSync(path.join(tbDir, 'references', 'task-template-common.md')), 'engineering-task-breakdown: task-template-common.md đã bị xóa');
    for (const rel of ['references/output-formats.md', 'references/breakdown-checklist.md', 'references/task-template-backend.md']) {
      const t = read(path.join(tbDir, rel));
      ok(!t.includes('task-template-common') && t.includes('artifact-templates'), `engineering-task-breakdown/${rel}: trỏ template task của artifact-templates`);
    }
    ok(!read(path.join(tbDir, 'references', 'output-formats.md')).includes('## 6. Câu hỏi mở & giả định'), 'output-formats.md: khung tasks.md chung không còn lặp lại');
  }

  // 4. Chính skill artifact-templates qua validator skill.
  {
    const s = core.stages.find((x) => x.id === 'artifact-templates');
    ok(!!s, 'loadCore: có skill artifact-templates');
    if (s) {
      const bodyErrs = checkSkillBody(s.body);
      ok(bodyErrs.length === 0, `artifact-templates: khung H2${bodyErrs.length ? ' — ' + bodyErrs.join('; ') : ''}`);
      const ids = new Set([...core.stages.map((x) => x.id), ...plugins.flatMap((p) => p.stages.map((x) => x.id)),
        ...(workflows ? workflows.stages.map((x) => x.id) : []), ...allAgents.map((a) => a.id)]);
      const dErrs = checkDescription(s.description, ids, s.id);
      ok(dErrs.length === 0, `artifact-templates: description${dErrs.length ? ' — ' + dErrs.join('; ') : ''}`);
      const stErrs = checkDescriptionStyle(s.description);
      ok(stErrs.length === 0, `artifact-templates: description đúng mẫu${stErrs.length ? ' — ' + stErrs.join('; ') : ''}`);
      ok(s.body.split('\n').length < 500, 'artifact-templates: SKILL.md dưới 500 dòng');
    }
  }

  // 5. Cowork: zip chỉ chứa skill có trong _cowork.json, nên skill nhắc artifact-templates cần core:artifact-templates đi cùng.
  {
    const ids = coworkSkillIds();
    const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = path.join(dir, e.name);
      return e.isDirectory() ? walk(p) : (/\.(md|mjs)$/.test(e.name) ? [p] : []);
    });
    const dependents = ids.filter((id) => id !== 'core:artifact-templates').filter((id) => {
      const [plugin, skill] = id.split(':');
      const dir = plugin === 'core' ? path.join(CORE_DIR, 'skills', skill) : path.join(PLUGINS_DIR, plugin, 'skills', skill);
      return fs.existsSync(dir) && walk(dir).some((f) => read(f).includes('artifact-templates'));
    });
    ok(dependents.length > 0, 'Cowork: có skill nhắc artifact-templates (điều kiện của kiểm tra bên dưới không rỗng)');
    ok(ids.includes('core:artifact-templates'),
      `Cowork: core:artifact-templates có trong _cowork.json (cần cho ${dependents.join(', ')})`);
  }

  // 6. check-request.mjs: truy vết AC → test (W7–W9, --tests, --strict).
  {
    const cr = await import(pathToFileURL(path.join(CORE_DIR, 'skills', 'artifact-templates', 'scripts', 'check-request.mjs')).href);
    const tick = (p) => '`' + p + '`';
    const DESIGN = ['# Thiết kế', '## 3. Tiêu chí chấp nhận',
      '- [ ] **AC1.1** — Given a When b Then c', '- [ ] **AC1.2** — Given c When d Then e', '- [ ] **AC1.10** — Given e When f Then g', ''].join('\n');
    const FILES = ['**Files:**', `- Modify: ${tick('src/a.mjs:10-20')}`, `- Test: ${tick('test/a.contract.mjs:5')}`, `- Create: ${tick('tests/b_test.py')}`];
    const planOf = (files) => ['# Plan', '**Goal:** x', '**Spec:** design.md', '**Phủ AC:** AC1.1, AC1.2, AC1.10', '', ...files, ''].join('\n');
    const PLAN = planOf(FILES);
    const TESTS = { 'test/a.contract.mjs': "ok(x, 'AC1.10: …')", 'tests/b_test.py': 'def test_ac1_2_rejects(): pass' };
    const reader = (m) => (p) => (Object.hasOwn(m, p) ? m[p] : null);
    const check = (plan, m, extra = {}) => cr.checkRequest({ 'design.md': DESIGN, 'plan.md': plan }, { readTest: reader(m), ...extra });
    const of = (ws, code) => ws.filter((w) => w.code === code);
    const quiet = (fn) => {
      const log = console.log; const err = console.error; const out = [];
      console.log = (...a) => out.push(a.join(' ')); console.error = () => {};
      try { return { code: fn(), out }; } finally { console.log = log; console.error = err; }
    };

    const w7 = of(check(PLAN, TESTS), 'W7');
    ok(w7.length === 1 && w7[0].file === 'design.md' && w7[0].line === 3 && w7[0].msg.includes('AC1.1 '),
      'AC2.1: AC không có trong file test của plan → W7 tại dòng AC');
    ok(w7.every((w) => !w.msg.includes('AC1.2') && !w.msg.includes('AC1.10')),
      'AC2.2: AC1.10 không phủ AC1.1; test_ac1_2_* phủ AC1.2');
    ok(of(check(PLAN, { ...TESTS, 'tests/b_test.py': 'void testAc1_2Rejects()' }), 'W7').every((w) => !w.msg.includes('AC1.2')),
      'AC2.2: testAc1_2* phủ AC1.2');
    ok([...cr.acIdsIn('AC1.2 ac1_2 Ac1.2 AC1.20 xAC3_4')].sort().join() === 'AC1.2,AC1.20,AC3.4',
      'AC2.2: acIdsIn chuẩn hóa ID, không khớp một phần số');

    const noTest = check(planOf([FILES[0], FILES[1]]), TESTS);
    ok(of(noTest, 'W8').length === 1 && of(noTest, 'W7').length === 0 && of(noTest, 'W8')[0].line === 6,
      'AC2.6: plan có **Files:** nhưng không file test → W8, không W7');
    const w9 = of(check(PLAN, { 'test/a.contract.mjs': TESTS['test/a.contract.mjs'] }), 'W9');
    ok(w9.length === 1 && w9[0].file === 'plan.md' && w9[0].line === 9 && w9[0].msg.includes('tests/b_test.py'),
      'AC2.6: file test ghi trong plan chưa tồn tại → W9');
    const planTime = check(PLAN, {});
    ok(of(planTime, 'W9').length === 2 && of(planTime, 'W7').length === 0,
      'AC2.6: không file test nào của plan đọc được (lúc lập plan) → W9 từng file, không W7');

    const pt = (line) => cr.planTestPaths(`**Files:**\n${line}\n`).entries.map((e) => e.path);
    const cases = [
      ['- Modify: ', 'src/a.mjs', []], ['- Modify: ', 'src/a.mjs:10-20', []],
      ['- Create: ', 'test/x.mjs', ['test/x.mjs']], ['- Create: ', 'tests/x.py', ['tests/x.py']],
      ['- Create: ', 'src/__tests__/x.ts', ['src/__tests__/x.ts']], ['- Create: ', 'spec/x.rb', ['spec/x.rb']],
      ['- Create: ', 'a.test.ts', ['a.test.ts']], ['- Create: ', 'a.spec.js', ['a.spec.js']],
      ['- Create: ', 'a_test.go', ['a_test.go']], ['- Create: ', 'test_a.py', ['test_a.py']],
      ['- Create: ', 'FooTest.java', ['FooTest.java']], ['- Test: ', 'qa/x.feature', ['qa/x.feature']],
      ['- Test: ', 'qa/x.feature:3-9', ['qa/x.feature']], ['- Create: ', 'test/a.mjs:5-9', ['test/a.mjs']],
      ['- Create: ', 'test/a.mjs:15,342', ['test/a.mjs']], ['- Create: ', 'test/a.mjs:15-16,42-50', ['test/a.mjs']],
    ];
    for (const [lead, p, want] of cases) {
      ok(JSON.stringify(pt(lead + tick(p))) === JSON.stringify(want), `AC2.6: planTestPaths ${lead}${p}`);
    }
    const same = cr.planTestPaths(`# P\n**Files:** ${tick('test/a.mjs')}\n`);
    ok(same.hasFiles && same.entries.length === 1 && same.entries[0].path === 'test/a.mjs' && same.entries[0].line === 2,
      'AC2.6: planTestPaths nhận file test cùng dòng **Files:**');
    const none = cr.planTestPaths('# P\n**Goal:** x\n');
    const noFiles = check('# Plan\n**Goal:** x\n**Spec:** design.md\n**Phủ AC:** AC1.1, AC1.2, AC1.10\n', {});
    ok(none.hasFiles === false && none.entries.length === 0 && !noFiles.some((w) => ['W7', 'W8', 'W9'].includes(w.code)),
      'AC2.6: plan không có **Files:** → hasFiles=false, không W7/W8/W9');

    const ov = check(planOf([FILES[0], FILES[1]]), { 'qa/': 'AC1.1 AC1.2 AC1.10' }, { override: ['qa/'] });
    ok(ov.length === 0, 'AC2.7: override thay phạm vi plan, không W8/W9');
    ok(of(check(PLAN, { 'qa/': 'AC1.1 AC1.2 AC1.10' }, { override: ['qa/'] }), 'W9').length === 0,
      'AC2.7: override không đọc danh sách file test của plan');

    const tmp = fs.mkdtempSync(path.join(ctx.os.tmpdir(), 'check-request-tests-'));
    try {
      const put = (rel, data) => {
        const p = path.join(tmp, rel);
        fs.mkdirSync(path.dirname(p), { recursive: true });
        fs.writeFileSync(p, data);
      };
      fs.mkdirSync(path.join(tmp, '.git'));
      const dir = path.join(tmp, 'docs', 'requests', 'r');
      // main cấp readSpec nên W10 chạy; fixture có mục ảnh hưởng để các kiểm --strict vẫn chỉ nói về W7–W9.
      put('docs/requests/r/design.md', DESIGN + '- [ ] **AC2.1** — Given h When i Then j\n## Ảnh hưởng spec\nKhông ảnh hưởng: fixture\n');
      put('docs/requests/r/plan.md', ['# Plan', '**Goal:** x', '**Spec:** design.md', '**Phủ AC:** AC1.1, AC1.2, AC1.10, AC2.1', '', '**Files:**', `- Test: ${tick('test/')}`, ''].join('\n'));
      put('test/sub/a.mjs', 'AC1.1 AC1.2 AC1.10');
      for (const f of ['test/node_modules/x.js', 'test/build/y.js']) put(f, 'AC2.1');
      put('test/bin.dat', Buffer.concat([Buffer.from([0]), Buffer.from('AC2.1')]));
      const r = quiet(() => cr.main([dir]));
      const w7s = r.out.filter((l) => l.includes('[W7]'));
      ok(r.code === 0 && w7s.length === 1 && w7s[0].includes('AC2.1') && r.out.every((l) => !l.includes('[W8]') && !l.includes('[W9]')),
        'AC2.3: quét thư mục đệ quy, bỏ thư mục loại trừ và file nhị phân');

      ok(quiet(() => cr.main([dir, '--strict'])).code === 1, 'AC2.4: --strict exit 1 khi có cảnh báo');
      ok(quiet(() => cr.main([dir])).code === 0, 'AC2.4: không cờ → vẫn exit 0 khi có cảnh báo');
      put('test/sub/c.mjs', 'AC2.1');
      ok(quiet(() => cr.main([dir, '--strict'])).code === 0, 'AC2.4: --strict exit 0 khi sạch');
      fs.rmSync(path.join(tmp, 'test', 'sub', 'c.mjs'));
      put('qa/all.mjs', 'AC1.1 AC1.2 AC1.10 AC2.1');
      ok(quiet(() => cr.main([dir, '--tests', path.join(tmp, 'qa'), '--strict'])).code === 0,
        'AC2.7: --tests <path> thay phạm vi plan');
      for (const bad of [[dir, '--tests'], [dir, '--bogus'], [dir, dir], [dir, '--tests', 'không-có-xyz'], [dir, '--tests', '--strict']]) {
        ok(quiet(() => cr.main(bad)).code === 2, `AC2.4: đối số sai → exit 2 (${bad.slice(1).join(' ')})`);
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }

    // --base: file test dùng chung còn ID AC của request cũ; chỉ dòng thêm từ base (và file chưa track) mới phủ AC.
    const { execFileSync } = await import('node:child_process');
    const gtmp = fs.mkdtempSync(path.join(ctx.os.tmpdir(), 'check-request-base-'));
    try {
      const git = (...a) => execFileSync('git', a, { cwd: gtmp, stdio: 'pipe' });
      const put = (rel, data) => {
        const p = path.join(gtmp, rel);
        fs.mkdirSync(path.dirname(p), { recursive: true });
        fs.writeFileSync(p, data);
      };
      const dir = path.join(gtmp, 'docs', 'requests', 'r');
      const SHARED = 'ok(a, "AC1.1: cũ")\nok(b, "AC1.2: cũ")\nok(c, "AC1.10: cũ")\n';
      put('docs/requests/r/design.md', DESIGN);
      put('docs/requests/r/plan.md', ['# Plan', '**Goal:** x', '**Spec:** design.md', '**Phủ AC:** AC1.1, AC1.2, AC1.10', '', '**Files:**', `- Test: ${tick('test/')}`, ''].join('\n'));
      put('test/shared.mjs', SHARED);
      git('init', '-q');
      git('config', 'user.name', 'T');
      git('config', 'user.email', 't@example.com');
      git('config', 'commit.gpgsign', 'false');
      git('add', '-A');
      git('commit', '-q', '-m', 'init');
      const w7ids = (argv) => quiet(() => cr.main(argv)).out.filter((l) => l.includes('[W7]')).map((l) => l.match(/AC\d+\.\d+/)[0]).sort().join();
      const cases = [
        { name: 'không --base → giữ hành vi cũ, ID cũ vẫn phủ', argv: [dir], want: '' },
        { name: '--base, file dùng chung không đổi → mọi AC W7', argv: [dir, '--base', 'HEAD'], want: 'AC1.1,AC1.10,AC1.2' },
        { name: '--base, dòng thêm nhắc AC1.1 → chỉ AC1.1 được phủ', argv: [dir, '--base', 'HEAD'], edit: () => put('test/shared.mjs', SHARED + 'ok(d, "AC1.1: mới")\n'), want: 'AC1.10,AC1.2' },
        { name: '--base, dòng xoá nhắc AC1.2 không tính là phủ', argv: [dir, '--base', 'HEAD'], edit: () => put('test/shared.mjs', SHARED.replace('ok(b, "AC1.2: cũ")\n', '')), want: 'AC1.1,AC1.10,AC1.2' },
        { name: '--base, file test mới chưa track → phủ cả file', argv: [dir, '--base', 'HEAD'], edit: () => put('test/new.mjs', 'AC1.2 AC1.10'), want: 'AC1.1' },
        { name: '--base ref không có → giữ hành vi cũ', argv: [dir, '--base', 'khong-ton-tai-ref'], want: '' },
      ];
      for (const c of cases) {
        put('test/shared.mjs', SHARED);
        fs.rmSync(path.join(gtmp, 'test', 'new.mjs'), { force: true });
        c.edit?.();
        ok(w7ids(c.argv) === c.want, `W7 theo request: ${c.name}`);
      }
    } finally {
      fs.rmSync(gtmp, { recursive: true, force: true });
    }
  }

  // 7. check-request.mjs: trạng thái request (W15–W16), một hành vi nhiều đầu vào.
  {
    const cr = await import(pathToFileURL(path.join(CORE_DIR, 'skills', 'artifact-templates', 'scripts', 'check-request.mjs')).href);
    const cases = [
      { name: 'merged còn plan.md → W16', status: 'merged — master `abc1234`', plan: true, code: 'W16' },
      { name: 'abandoned còn plan.md → W16', status: 'abandoned', plan: true, code: 'W16' },
      { name: 'merged đã xoá plan.md → sạch', status: 'merged', plan: false, code: null },
      { name: 'in-progress còn plan.md → sạch', status: 'in-progress — chờ duyệt', plan: true, code: null },
      { name: 'giá trị cũ không thuộc tập → W15', status: 'đã duyệt', plan: false, code: 'W15' },
    ];
    for (const c of cases) {
      const texts = { 'design.md': ['# T', `- Trạng thái: ${c.status}`, '## 3. Tiêu chí chấp nhận', '- [ ] **AC1.1** — Given a When b Then c', ''].join('\n') };
      if (c.plan) texts['plan.md'] = ['# Plan', '**Goal:** x', '**Spec:** design.md', '**Phủ AC:** AC1.1', ''].join('\n');
      const codes = cr.checkRequest(texts).map((w) => w.code).filter((k) => k === 'W15' || k === 'W16');
      ok(c.code ? codes.length === 1 && codes[0] === c.code : codes.length === 0, `check-request trạng thái: ${c.name}`);
    }
  }

  // 8. check-request.mjs: dòng **TDD:** của task (W21), một hành vi nhiều đầu vào.
  {
    const cr = await import(pathToFileURL(path.join(CORE_DIR, 'skills', 'artifact-templates', 'scripts', 'check-request.mjs')).href);
    const cases = [
      { name: 'BE + có → sạch', kind: 'BE', tdd: 'có', warns: false },
      { name: 'TOOLING + có → sạch', kind: 'TOOLING', tdd: 'có', warns: false },
      { name: 'FE-INT + có → sạch', kind: 'FE-INT', tdd: 'có', warns: false },
      { name: 'FE-UI + có → W21', kind: 'FE-UI', tdd: 'có', warns: true },
      { name: 'không thiếu lý do → W21', kind: 'BE', tdd: 'không', warns: true },
      { name: 'không — để trống lý do → W21', kind: 'BE', tdd: 'không —', warns: true },
      { name: 'giá trị lạ → W21', kind: 'BE', tdd: 'sau', warns: true },
      { name: 'không — lý do → sạch', kind: 'BE', tdd: 'không — script dùng một lần', warns: false },
      { name: 'không có dòng TDD → sạch', kind: 'FE-UI', tdd: null, warns: false },
      { name: 'thiếu Kind + có → W21 (mặc định theo kind là không)', kind: null, tdd: 'có', warns: true },
    ];
    for (const c of cases) {
      const plan = ['# Plan', '**Goal:** x', '**Spec:** design.md', '**Phủ AC:** AC1.1', '### Task 1: t', ...(c.kind === null ? [] : [`**Kind:** ${c.kind}`]), ...(c.tdd === null ? [] : [`**TDD:** ${c.tdd}`]), ''].join('\n');
      const design = ['# T', '## 3. Tiêu chí chấp nhận', '- [ ] **AC1.1** — Given a When b Then c', ''].join('\n');
      const w21 = cr.checkRequest({ 'design.md': design, 'plan.md': plan }).filter((w) => w.code === 'W21');
      ok(c.warns ? w21.length === 1 : w21.length === 0, `AC5.1: check-request TDD: ${c.name}`);
    }
    ok(JSON.stringify(cr.TDD_ALLOWED_KINDS) === JSON.stringify(['BE', 'TOOLING', 'FE-INT']), 'AC5.1: TDD_ALLOWED_KINDS = BE, TOOLING, FE-INT');
  }

  // 8b. check-request.mjs: dòng **UI dùng:** của task FE-UI (W24), một hành vi nhiều đầu vào.
  {
    const cr = await import(pathToFileURL(path.join(CORE_DIR, 'skills', 'artifact-templates', 'scripts', 'check-request.mjs')).href);
    const design = ['# T', '## 3. Tiêu chí chấp nhận', '- [ ] **AC1.1** — Given a When b Then c', ''].join('\n');
    const task = (n, kind, ui) => [`### Task ${n}: t`, `**Kind:** ${kind}`, ...(ui === null ? [] : [`**UI dùng:** ${ui}`])];
    const planOf = (...tasks) => ['# Plan', '**Goal:** x', '**Spec:** design.md', '**Phủ AC:** AC1.1', ...tasks.flat(), ''].join('\n');
    const w24Of = (files) => cr.checkRequest({ 'design.md': design, ...files }).filter((w) => w.code === 'W24');
    const cases = [
      { name: 'FE-UI thiếu dòng → W24', plan: planOf(task(1, 'FE-UI', null)), want: 1 },
      { name: 'FE-UI có nội dung → sạch', plan: planOf(task(1, 'FE-UI', '`AppButton`')), want: 0 },
      { name: 'FE-UI dòng để trống → W24', plan: planOf(task(1, 'FE-UI', '')), want: 1 },
      { name: 'FE-UI dòng chỉ khoảng trắng → W24', plan: planOf(task(1, 'FE-UI', '   ')), want: 1 },
      { name: 'FE-INT thiếu dòng → sạch', plan: planOf(task(1, 'FE-INT', null)), want: 0 },
      { name: 'BE thiếu dòng → sạch', plan: planOf(task(1, 'BE', null)), want: 0 },
      { name: 'DOCS thiếu dòng → sạch', plan: planOf(task(1, 'DOCS', null)), want: 0 },
      { name: 'plan không có task → sạch', plan: planOf(), want: 0 },
    ];
    for (const c of cases) {
      ok(w24Of({ 'plan.md': c.plan }).length === c.want, `AC3.1: check-request UI dùng: ${c.name}`);
    }
    // Task đầu thiếu, task sau có: dòng của task sau không được tính cho task đầu.
    const adj = w24Of({ 'plan.md': planOf(task(1, 'FE-UI', null), task(2, 'FE-UI', '`AppButton`')) });
    ok(adj.length === 1 && adj[0].line === 5, 'AC3.1: check-request UI dùng: hai task liền nhau, chỉ task đầu bị W24 ở dòng heading của nó');
    // Plan của part: cùng luật, file báo là parts/<nn>-<part-slug>/plan.md.
    const partPlan = ['# Plan part', '**Goal:** x', '**Spec:** ../../design.md', '**Phủ AC:** AC1.1', ...task(1, 'FE-UI', null), ''].join('\n');
    const pw = w24Of({ 'parts/01-a/plan.md': partPlan });
    ok(pw.length === 1 && pw[0].file === 'parts/01-a/plan.md', 'AC3.2: check-request UI dùng: plan part có FE-UI thiếu dòng → đúng 1 W24 mang file parts/01-a/plan.md');
  }

  // 7b. check-request.mjs: W28 (request merged thiếu evol.jsonl) và thư mục chỉ có evol.jsonl, AC2.8, AC3.5.
  {
    const { os } = ctx;
    const { spawnSync } = await import('node:child_process');
    const script = path.join(CORE_DIR, 'skills', 'artifact-templates', 'scripts', 'check-request.mjs');
    const cr = await import(pathToFileURL(script).href);
    const design = (status) => ['# T', `- Trạng thái: ${status}`, '## 3. Tiêu chí chấp nhận', '- [ ] **AC1.1** — Given a When b Then c', ''].join('\n');
    const w28 = (texts, opts) => cr.checkRequest(texts, opts).filter((w) => w.code === 'W28');
    const hit = w28({ 'design.md': design('merged abc1234') }, { requestName: '2026-12-08-x', hasEvol: false });
    ok(hit.length === 1 && hit[0].file === 'design.md' && hit[0].line === 2, 'AC3.5: merged + request từ EVOL_SINCE + thiếu evol.jsonl → đúng một W28 tại dòng Trạng thái');
    const quiet = [
      ['có evol.jsonl', { 'design.md': design('merged abc1234') }, { requestName: '2026-12-08-x', hasEvol: true }],
      ['request cũ hơn EVOL_SINCE', { 'design.md': design('merged abc1234') }, { requestName: '2026-12-07-x', hasEvol: false }],
      ['Trạng thái in-progress', { 'design.md': design('in-progress — nhánh feature/x') }, { requestName: '2026-12-08-x', hasEvol: false }],
      ['không có design.md', { 'requirement.md': '# R\n' }, { requestName: '2026-12-08-x', hasEvol: false }],
      ['thiếu tuỳ chọn requestName/hasEvol', { 'design.md': design('merged abc1234') }, {}],
      ['tên request không có tiền tố ngày', { 'design.md': design('merged abc1234') }, { requestName: 'x', hasEvol: false }],
    ];
    for (const [name, texts, opts] of quiet) ok(w28(texts, opts).length === 0, `AC3.5: ${name} → không W28`);
    ok(cr.onlyEvolJsonl(['evol.jsonl']) === true && cr.onlyEvolJsonl([]) === false && cr.onlyEvolJsonl(['evol.jsonl', 'design.md']) === false
      && cr.onlyEvolJsonl(['design.md']) === false, 'AC2.8: onlyEvolJsonl đúng khi mảng tên đúng một phần tử evol.jsonl');
    ok(/^\d{4}-\d{2}-\d{2}$/.test(cr.EVOL_SINCE), 'AC3.6: EVOL_SINCE là ngày ISO');
    const hookSince = fs.readFileSync(path.join(CORE_DIR, 'hooks', 'scripts', 'evol-remind.mjs'), 'utf8').match(/EVOL_SINCE\s*=\s*'(\d{4}-\d{2}-\d{2})'/)?.[1];
    const checkSince = fs.readFileSync(script, 'utf8').match(/EVOL_SINCE\s*=\s*'(\d{4}-\d{2}-\d{2})'/)?.[1];
    ok(!!hookSince && hookSince === checkSince, `AC3.6: EVOL_SINCE của evol-remind.mjs (${hookSince}) bằng của check-request.mjs (${checkSince})`);

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-w28-'));
    try {
      const only = path.join(tmp, '2026-12-08-only');
      fs.mkdirSync(only);
      fs.writeFileSync(path.join(only, 'evol.jsonl'), '{}\n');
      const run = (dir) => spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
      const r1 = run(only);
      ok(r1.status === 0 && r1.stdout.trim() === '0 cảnh báo' && !r1.stdout.includes('W1'), 'AC2.8: thư mục chỉ có evol.jsonl → thoát 0, in "0 cảnh báo", không W1');
      fs.writeFileSync(path.join(only, 'requirement.md'), '');
      ok(run(only).stdout.includes('[W1]'), 'AC2.8: thêm requirement.md rỗng → W1 quay lại');
      const merged = path.join(tmp, '2026-12-08-m');
      fs.mkdirSync(merged);
      fs.writeFileSync(path.join(merged, 'design.md'), design('merged abc1234'));
      ok(run(merged).stdout.includes('[W28]'), 'AC3.5: CLI trên thư mục request merged thiếu evol.jsonl → W28');
      fs.writeFileSync(path.join(merged, 'evol.jsonl'), '{}\n');
      ok(!run(merged).stdout.includes('[W28]'), 'AC3.5: CLI sau khi có evol.jsonl → không W28');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }

  // 7c. check-request.mjs: openMinors (minor chưa xong của `## Minor còn mở`) và W29 (request merged còn minor chưa xử lý), AC2.1, AC3.1.
  {
    const cr = await import(pathToFileURL(path.join(CORE_DIR, 'skills', 'artifact-templates', 'scripts', 'check-request.mjs')).href);
    const text = ['# T', '- Trạng thái: merged abc1234', '## Minor còn mở',
      '- a (đã sửa abc1234)', '- b (Đã sửa abc1234)', '- c (đã sửa abc1234).', '- d có chữ đã sửa trong mô tả',
      '- e (đã sửa ở bước gộp)', '- f (đã sửa abc12)', '- h dòng gập', '  tiếp (đã sửa abc1234)', '## Khác', '- g', ''].join('\n');
    const got = cr.openMinors(text).map((m) => [m.line, m.text.slice(0, 3)]);
    ok(JSON.stringify(got) === JSON.stringify([[7, '- d'], [8, '- e'], [9, '- f']]),
      `AC2.1: openMinors trả đúng d, e, f kèm số dòng đầu mục (nhận ${JSON.stringify(got)})`);
    ok(cr.openMinors('# T\n- Trạng thái: draft\n').length === 0 && cr.openMinors('').length === 0, 'AC2.1: không có mục `## Minor còn mở` → mảng rỗng');

    const design = (status, extra) => ['# T', `- Trạng thái: ${status}`, '## 3. Tiêu chí chấp nhận', '- [ ] **AC1.1** — Given a When b Then c', ...extra, ''].join('\n');
    const warn = (extra, status, requestName) => cr.checkRequest({ 'design.md': design(status, extra) }, requestName === undefined ? {} : { requestName });
    const w29 = (extra, status, requestName) => warn(extra, status, requestName).filter((w) => w.code === 'W29');
    const mixed = ['## Minor còn mở', '- mở một', '- xong (đã sửa abc1234)', '- mở hai'];
    const hit = w29(mixed, 'merged abc1234', '2026-12-08-x');
    ok(hit.length === 2 && hit[0].file === 'design.md' && hit[0].line === 6 && hit[1].line === 8, `AC3.1: merged + từ MINOR_SINCE + hai mục mở → đúng hai W29 tại dòng của từng mục (nhận ${JSON.stringify(hit.map((w) => w.line))})`);
    const quiet = [
      ['Trạng thái in-progress', mixed, 'in-progress — nhánh feature/x', '2026-12-08-x'],
      ['request cũ hơn MINOR_SINCE', mixed, 'merged abc1234', '2026-12-07-x'],
      ['mọi mục đã sửa', ['## Minor còn mở', '- xong (đã sửa abc1234)'], 'merged abc1234', '2026-12-08-x'],
      ['không có mục Minor còn mở', [], 'merged abc1234', '2026-12-08-x'],
      ['minor chỉ ở Minor đã phân loại', ['## Minor còn mở', '- xong (đã sửa abc1234)', '## Minor đã phân loại (2026-12-08)', '- nit — task 1 — bỏ: nit'], 'merged abc1234', '2026-12-08-x', true],
      ['thiếu requestName', mixed, 'merged abc1234', undefined],
    ];
    for (const [name, extra, status, requestName, allCodes] of quiet) {
      const got = (allCodes ? warn : w29)(extra, status, requestName);
      ok(got.length === 0, `AC3.1: ${name} → không ${allCodes ? 'cảnh báo nào' : 'W29'} (nhận ${JSON.stringify(got.map((w) => w.code))})`);
    }
    ok(/^\d{4}-\d{2}-\d{2}$/.test(cr.MINOR_SINCE), 'AC3.1: MINOR_SINCE là ngày ISO');
  }

  // 8c. check-request.mjs: W25 (request còn in-progress dù nhánh nêu tên đã có trong nhánh hiện tại).
  {
    const cr = await import(pathToFileURL(path.join(CORE_DIR, 'skills', 'artifact-templates', 'scripts', 'check-request.mjs')).href);
    const { execFileSync } = await import('node:child_process');
    const quiet = (fn) => {
      const log = console.log; const err = console.error; const out = [];
      console.log = (...a) => out.push(a.join(' ')); console.error = () => {};
      try { return { code: fn(), out }; } finally { console.log = log; console.error = err; }
    };
    const STATUS = '- Trạng thái: in-progress — nhánh feature/x';
    const design = (status) => ['# T', status, '## 3. Tiêu chí chấp nhận', '- [ ] **AC1.1** — Given a When b Then c', ''].join('\n');

    // AC1.1: repo git thật, design đã commit trên master, nhánh feature/x không còn là HEAD.
    const gtmp = fs.mkdtempSync(path.join(ctx.os.tmpdir(), 'check-request-w25-'));
    try {
      const git = (...a) => execFileSync('git', a, { cwd: gtmp, stdio: 'pipe' });
      git('init', '-q');
      git('symbolic-ref', 'HEAD', 'refs/heads/master');
      git('config', 'user.name', 'T');
      git('config', 'user.email', 't@example.com');
      git('config', 'commit.gpgsign', 'false');
      const dir = path.join(gtmp, 'docs', 'requests', 'r1');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'design.md'), design(STATUS));
      git('add', '-A');
      git('commit', '-q', '-m', 'init');
      const w25 = quiet(() => cr.main([dir])).out.filter((l) => l.includes('[W25]'));
      ok(w25.length === 1 && w25[0].includes('feature/x') && w25[0].includes('master'), 'AC1.1: repo git thật, in-progress nêu nhánh đã có trong HEAD → đúng một W25 nêu nhánh và HEAD');
    } finally {
      fs.rmSync(gtmp, { recursive: true, force: true });
    }

    // AC1.2, AC1.3, AC1.4: git giả, một hành vi nhiều đầu vào.
    const tmp = fs.mkdtempSync(path.join(ctx.os.tmpdir(), 'check-request-w25-fake-'));
    try {
      const designPath = path.join(tmp, 'design.md');
      const fake = ({ head = 'master', show, headThrows = false, showThrows = false }) => (args) => {
        if (args[0] === 'rev-parse') { if (headThrows) throw new Error('git'); return `${head}\n`; }
        if (args[0] === 'show') { if (showThrows) throw new Error('git'); return show; }
        throw new Error('lệnh git lạ');
      };
      const cases = [
        { name: 'HEAD trùng nhánh nêu tên → null', status: STATUS, git: fake({ head: 'feature/x', show: design(STATUS) }), want: null },
        { name: 'PR nhánh + HEAD khác, blob HEAD cùng dòng → trả nhánh và head', status: '- Trạng thái: in-progress — PR nhánh feature/x', git: fake({ show: design('- Trạng thái: in-progress — PR nhánh feature/x') }), want: { branch: 'feature/x', head: 'master' } },
        { name: 'blob HEAD có dòng Trạng thái khác → null', status: STATUS, git: fake({ show: design('- Trạng thái: draft') }), want: null },
        { name: 'git show lỗi (file chưa commit) → null', status: STATUS, git: fake({ showThrows: true }), want: null },
        { name: 'working tree CRLF, blob LF cùng dòng → vẫn trả nhánh', status: STATUS, crlf: true, git: fake({ show: design(STATUS) }), want: { branch: 'feature/x', head: 'master' } },
        { name: 'HEAD detached → null', status: STATUS, git: fake({ head: 'HEAD', show: design(STATUS) }), want: null },
        { name: 'git lỗi ở mọi lệnh → null', status: STATUS, git: fake({ headThrows: true, showThrows: true }), want: null },
        ...['draft', 'approved', 'merged — master `abc1234`', 'abandoned', 'in-progress'].map((s) => ({
          name: `Trạng thái ${s} → null`, status: `- Trạng thái: ${s}`, git: fake({ show: design(`- Trạng thái: ${s}`) }), want: null,
        })),
      ];
      for (const c of cases) {
        const text = design(c.status);
        fs.writeFileSync(designPath, c.crlf ? text.replace(/\n/g, '\r\n') : text);
        ok(JSON.stringify(cr.inProgressMergedInto({ designPath, git: c.git })) === JSON.stringify(c.want), `AC1.2, AC1.3, AC1.4: inProgressMergedInto: ${c.name}`);
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }

    const texts = { 'design.md': design(STATUS) };
    const w25 = cr.checkRequest(texts, { mergedInto: { branch: 'feature/x', head: 'master' } }).filter((w) => w.code === 'W25');
    ok(w25.length === 1 && w25[0].file === 'design.md' && w25[0].line === 2 && w25[0].msg === 'nội dung nhánh feature/x đã có trong master: nếu đã merge vào nhánh gốc, đặt "merged <hash>" và xoá plan.md',
      'AC1.1: checkRequest có mergedInto → đúng một W25 tại dòng Trạng thái với chuỗi nguyên văn');
    ok(cr.checkRequest(texts).every((w) => w.code !== 'W25'), 'AC1.1: checkRequest không có mergedInto → không W25');
  }

  // 8d. check-request.mjs: W26 (ADR còn Proposed khi request đã merged), một hành vi nhiều đầu vào.
  {
    const cr = await import(pathToFileURL(path.join(CORE_DIR, 'skills', 'artifact-templates', 'scripts', 'check-request.mjs')).href);
    const design = (status) => ['# T', `- Trạng thái: ${status}`, '## 3. Tiêu chí chấp nhận', '- [ ] **AC1.1** — Given a When b Then c', ''].join('\n');
    const requirement = (href) => ['# R', `Xem [ADR](${href}) để biết quyết định.`, ''].join('\n');
    const adr = (line) => ['# ADR 1', '', line, ''].join('\n');
    // readDecision giả: ghi lại href đã được hỏi để kiểm link ngoài docs/decisions không bao giờ tới hàm đọc.
    const run = ({ status, href, adrText, mergedInto, noReader = false }) => {
      const asked = [];
      const opts = noReader ? {} : { readDecision: (h) => { asked.push(h); return adrText; } };
      if (mergedInto) opts.mergedInto = mergedInto;
      const w26 = cr.checkRequest({ 'design.md': design(status), 'requirement.md': requirement(href) }, opts).filter((w) => w.code === 'W26');
      return { w26, asked };
    };
    const ADR_HREF = '../../decisions/0001-x.md';
    const cases = [
      { name: 'merged + ADR "- Trạng thái: Proposed" → W26', args: { status: 'merged — master `abc1234`', href: ADR_HREF, adrText: adr('- Trạng thái: Proposed (2026-12-07)') }, want: 1 },
      { name: 'merged + ADR "Status: Proposed" → W26', args: { status: 'merged', href: ADR_HREF, adrText: adr('Status: Proposed') }, want: 1 },
      { name: 'merged + ADR Accepted → sạch', args: { status: 'merged', href: ADR_HREF, adrText: adr('- Trạng thái: Accepted (2026-12-07)') }, want: 0 },
      { name: 'draft không có mergedInto → sạch', args: { status: 'draft', href: ADR_HREF, adrText: adr('- Trạng thái: Proposed') }, want: 0 },
      { name: 'in-progress + mergedInto → W26', args: { status: 'in-progress — nhánh feature/x', href: ADR_HREF, adrText: adr('- Trạng thái: Proposed'), mergedInto: { branch: 'feature/x', head: 'master' } }, want: 1 },
      { name: 'không có readDecision → sạch', args: { status: 'merged', href: ADR_HREF, adrText: adr('- Trạng thái: Proposed'), noReader: true }, want: 0 },
      { name: 'link có #fragment vẫn đọc ADR', args: { status: 'merged', href: `${ADR_HREF}#quyet-dinh`, adrText: adr('- Trạng thái: Proposed') }, want: 1 },
      { name: 'dòng mẫu <Proposed | Accepted | …> → sạch', args: { status: 'merged', href: ADR_HREF, adrText: adr('- Trạng thái: <Proposed | Accepted | Superseded by ADR-xxxx>') }, want: 0 },
    ];
    for (const c of cases) {
      const { w26 } = run(c.args);
      ok(w26.length === c.want && (c.want === 0 || (w26[0].file === 'requirement.md' && w26[0].line === 2 && w26[0].msg === 'ADR 0001-x.md còn Proposed khi request đã merged: người chốt Status (engineering-adr)')),
        `AC1.5: W26: ${c.name}`);
    }
    // Link ra ngoài docs/decisions: không bao giờ tới readDecision, không W26.
    for (const href of ['../../../README.md', '../decisions-x/0001-x.md', 'https://example.com/decisions/0001-x.md']) {
      const { w26, asked } = run({ status: 'merged', href, adrText: adr('- Trạng thái: Proposed') });
      ok(w26.length === 0 && asked.length === 0, `AC1.5: W26: link ngoài docs/decisions không đọc, không cảnh báo (${href})`);
    }
  }

  // 8e. check-request.mjs: W27 (file làm việc nằm trong thư mục request), một hành vi nhiều đầu vào.
  {
    const cr = await import(pathToFileURL(path.join(CORE_DIR, 'skills', 'artifact-templates', 'scripts', 'check-request.mjs')).href);
    const quiet = (fn) => {
      const log = console.log; const err = console.error; const out = [];
      console.log = (...a) => out.push(a.join(' ')); console.error = () => {};
      try { return { code: fn(), out }; } finally { console.log = log; console.error = err; }
    };
    const tmp = fs.mkdtempSync(path.join(ctx.os.tmpdir(), 'check-request-w27-'));
    try {
      const mk = (name, entries) => {
        const dir = path.join(tmp, 'docs', 'requests', name);
        fs.mkdirSync(dir, { recursive: true });
        for (const e of entries) {
          if (e.endsWith('/')) fs.mkdirSync(path.join(dir, e), { recursive: true });
          else fs.writeFileSync(path.join(dir, e), '# x\n');
        }
        return dir;
      };
      const KEPT = ['brief.md', 'requirement.md', 'design.md', 'plan.md', 'report.md', 'evol.jsonl', 'tasks.md', 'parts/', 'research/'];
      const w27 = (dir) => quiet(() => cr.main([dir])).out.filter((l) => l.includes('[W27]'));
      const cases = [
        { name: '2026-12-08-x có trial-1.md → một W27 nêu tên và .aip/runs/', dir: mk('2026-12-08-x', ['trial-1.md']), want: ['trial-1.md'] },
        { name: '2026-12-01-x (trước mốc) có trial-1.md → sạch', dir: mk('2026-12-01-x', ['trial-1.md']), want: [] },
        { name: 'thư mục tên thường không tiền tố ngày → sạch', dir: mk('thu-muc-thuong', ['trial-1.md']), want: [] },
        { name: 'chỉ file được giữ (gồm tasks.md, parts/, research/) → sạch', dir: mk('2026-12-08-y', KEPT), want: [] },
        { name: 'thư mục logs/ → một W27', dir: mk('2026-12-08-z', ['design.md', 'logs/']), want: ['logs'] },
        { name: 'tệp dấu chấm .gitkeep → sạch', dir: mk('2026-12-08-k', ['.gitkeep']), want: [] },
      ];
      for (const c of cases) {
        const got = w27(c.dir);
        ok(got.length === c.want.length && c.want.every((n, i) => got[i].includes(`${n}: file làm việc nằm ngoài tài liệu quyết định; chuyển sang .aip/runs/`)),
          `AC6.1: W27: ${c.name}`);
      }
      // Không có since: không gác mốc ngày, cả request cũ cũng trả mục lạ.
      ok(JSON.stringify(cr.strayRequestFiles(path.join(tmp, 'docs', 'requests', '2026-12-01-x'))) === JSON.stringify(['trial-1.md'])
        && JSON.stringify(cr.strayRequestFiles(path.join(tmp, 'docs', 'requests', '2026-12-08-x'))) === JSON.stringify(['trial-1.md']),
        'AC6.1: strayRequestFiles không since → trả mục lạ cho cả request cũ lẫn mới');
      ok(cr.strayRequestFiles(path.join(tmp, 'docs', 'requests', '2026-12-01-x'), { since: cr.STRAY_SINCE }).length === 0
        && cr.STRAY_SINCE === '2026-12-07', 'AC6.1: strayRequestFiles có since gác mốc 2026-12-07');
      ok(cr.checkRequest({ 'design.md': '# T\n' }, { strays: ['a.md'] }).filter((w) => w.code === 'W27').length === 1
        && cr.checkRequest({ 'design.md': '# T\n' }).every((w) => w.code !== 'W27'), 'AC6.1: checkRequest strays bật W27, thiếu strays thì tắt');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }

  // 9. check-request.mjs: thư mục parts/ (W19, W20, W6/W7/W16 trên hợp plan), một hành vi nhiều đầu vào.
  {
    const cr = await import(pathToFileURL(path.join(CORE_DIR, 'skills', 'artifact-templates', 'scripts', 'check-request.mjs')).href);
    const of = (ws, code) => ws.filter((w) => w.code === code);
    const design = (status, tail = []) => ['# T', ...(status ? [`- Trạng thái: ${status}`] : []), '## 3. Tiêu chí chấp nhận',
      '- [ ] **AC1.1** — Given a When b Then c', '', ...tail, ''].join('\n');
    const table = (...rows) => ['## Bảng part', '| Part | Phụ thuộc | Song song | Trạng thái |', '|---|---|---|---|', ...rows].join('\n');
    const partPlan = (head = ['**Goal:** x', '**Spec:** ../../design.md'], kind = ['**Kind:** BE']) => ['# Plan part', ...head, '**Phủ AC:** AC1.1',
      '### Task 1: t', ...kind, '**Files:**', '- Test: `test/p.mjs`', ''].join('\n');
    const reader = (m) => (p) => (Object.hasOwn(m, p) ? m[p] : null);

    const t1 = cr.checkRequest({ 'design.md': design(null), 'parts/01-a/plan.md': partPlan(['**Spec:** x'], []) + '### Task 2: u\n**Kind:** ZZ\n' }, { readTest: reader({ 'test/p.mjs': 'AC1.1' }) });
    ok(of(t1, 'W17').length === 1 && of(t1, 'W17')[0].file === 'parts/01-a/plan.md' && of(t1, 'W17')[0].line === 4,
      'AC1.1: task thiếu Kind trong parts/01-a/plan.md → W17 nêu đúng file part');
    ok(of(t1, 'W5').length === 1 && of(t1, 'W5')[0].file === 'parts/01-a/plan.md' && of(t1, 'W18').length === 1 && of(t1, 'W18')[0].file === 'parts/01-a/plan.md',
      'AC1.1: W5 và W18 cũng nêu file part');
    const t2 = cr.checkRequest({ 'design.md': design(null), 'parts/01-a/plan.md': partPlan() }, { readTest: reader({ 'test/p.mjs': 'AC1.1' }) });
    ok(of(t2, 'W6').length === 0 && of(t2, 'W7').length === 0, 'AC1.2: AC chỉ phủ và chỉ được test của part nhắc tới → không W6/W7');
    const t2b = cr.checkRequest({ 'design.md': design(null), 'parts/01-a/plan.md': partPlan() }, { readTest: reader({ 'test/p.mjs': 'x' }) });
    ok(of(t2b, 'W7').length === 1, 'AC1.2: test của part không nhắc AC → vẫn W7');
    const t2c = cr.checkRequest({ 'design.md': design(null), 'parts/01-a/plan.md': partPlan() }, { readTest: reader({}) });
    ok(of(t2c, 'W9').length === 1 && of(t2c, 'W9')[0].file === 'parts/01-a/plan.md' && of(t2c, 'W7').length === 0,
      'AC1.2: file test của part chưa có → W9 nêu file part, không W7');

    const four = table('| 01-a | — | — | xong |', '| 02-b | 09-z | — | chưa làm |', '| 03-c | — | — | chưa làm |');
    const fourTexts = { 'design.md': design(null, [four]), 'parts/01-a/plan.md': partPlan(), 'parts/02-b/plan.md': partPlan(), 'parts/04-d/plan.md': partPlan() };
    ok(of(cr.checkRequest(fourTexts), 'W19').length === 4,
      'AC1.3: Trạng thái lạ, Phụ thuộc trỏ part không có, part thiếu plan, thư mục ngoài bảng → đúng bốn W19');
    const good = table('| 01-a | — | A | merged abc1234 |', '| 02-b | 01-a | B | đang làm |', '| 03-c | 01-a, 02-b | — | bỏ |', '| 04-d | — | — | chưa làm |');
    const goodTexts = { 'design.md': design(null, [good]) };
    for (const p of ['01-a', '02-b', '03-c', '04-d']) goodTexts[`parts/${p}/plan.md`] = partPlan();
    ok(of(cr.checkRequest(goodTexts), 'W19').length === 0, 'AC1.3: Bảng part khớp thư mục và giá trị → sạch');
    ok(of(cr.checkRequest({ 'design.md': design(null, [table('| 1-a | — | — | chưa làm |')]), 'parts/1-a/plan.md': partPlan() }), 'W19').length === 1,
      'AC1.3: tên part không khớp <nn>-<slug> → W19');
    ok(of(cr.checkRequest({ 'design.md': design(null, [table('| 01-a | — | — | chưa làm |')]), 'parts/01-a/plan.md': partPlan() }, { partDirs: ['01-a', '02-empty'] }), 'W19').length === 1,
      'AC1.3: thư mục part rỗng (không có file nào) ngoài bảng → W19');
    const dupTexts = (...rows) => ({ 'design.md': design(null, [table(...rows)]), 'parts/01-a/plan.md': partPlan(), 'parts/02-b/plan.md': partPlan() });
    ok(of(cr.checkRequest(dupTexts('| 01-a | — | — | chưa làm |', '| 01-a | — | — | chưa làm |', '| 02-b | — | — | chưa làm |')), 'W19').length === 1,
      'AC1.3: hai hàng trùng tên part → W19');
    ok(of(cr.checkRequest(dupTexts('| 01-a | 01-a | — | chưa làm |', '| 02-b | — | — | chưa làm |')), 'W19').length === 1,
      'AC1.3: part phụ thuộc chính nó → W19');
    // Q1: thiếu plan chỉ là lệch khi part còn phải chạy (chưa làm, đang làm); merged/bỏ được phép đã xoá plan (W16 đòi xoá).
    const noPlan = (status) => of(cr.checkRequest({ 'design.md': design(null, [table(`| 01-a | — | — | ${status} |`)]) }, { partDirs: ['01-a'] }), 'W19').length;
    ok(noPlan('chưa làm') === 1 && noPlan('đang làm') === 1 && noPlan('merged abc1234') === 0 && noPlan('bỏ') === 0,
      'AC1.3: thiếu parts/<part>/plan.md chỉ W19 khi Trạng thái chưa làm hoặc đang làm; merged <hash> và bỏ được phép thiếu plan');
    ok(cr.checkRequest({ 'design.md': design('merged — master `abc1234`', [table('| 01-a | — | — | merged abc1234 |')]) }, { partDirs: ['01-a'] }).length === 0,
      'AC1.6: design merged, part merged abc1234, đã xoá parts/01-a/plan.md → 0 cảnh báo');
    // Phụ thuộc là thứ tự chạy: chu trình không có thứ tự hợp lệ, còn part phụ thuộc part cùng nhóm thì không song song được.
    const depW19 = (...rows) => of(cr.checkRequest({ 'design.md': design(null, [table(...rows)]), 'parts/01-a/plan.md': partPlan(), 'parts/02-b/plan.md': partPlan(), 'parts/03-c/plan.md': partPlan() }), 'W19');
    const cyc = depW19('| 01-a | 03-c | — | chưa làm |', '| 02-b | 01-a | — | chưa làm |', '| 03-c | 02-b | — | chưa làm |');
    ok(cyc.length === 3 && cyc.every((w) => w.msg.includes('chu trình')), 'AC1.3: Phụ thuộc tạo chu trình 01-a → 03-c → 02-b → 01-a → W19 ở mỗi part trong chu trình');
    const sameGroup = depW19('| 01-a | — | A | chưa làm |', '| 02-b | 01-a | a | chưa làm |', '| 03-c | — | — | chưa làm |');
    ok(sameGroup.length === 1 && ['02-b', '01-a'].every((p) => sameGroup[0].msg.includes(p)), 'AC1.3: part phụ thuộc part cùng nhãn Song song (không phân biệt hoa thường) → W19');
    // Part bị phụ thuộc đã merged hoặc bỏ thì không còn chạy: part phụ thuộc chạy sau nó, không có song song thật.
    ok(['merged abc1234', 'bỏ'].every((s) => depW19(`| 01-a | — | A | ${s} |`, '| 02-b | 01-a | A | chưa làm |', '| 03-c | — | — | chưa làm |').length === 0),
      'AC1.3: phụ thuộc part cùng nhóm đã merged <hash> hoặc bỏ → không W19');
    ok(depW19('| 01-a | — | A | đang làm |', '| 02-b | 01-a | A | chưa làm |', '| 03-c | — | — | chưa làm |').length === 1
      && depW19('| 01-a | 02-b | A | merged abc1234 |', '| 02-b | 01-a | A | chưa làm |', '| 03-c | — | — | chưa làm |').some((w) => w.msg.includes('chu trình')),
      'AC1.3: part bị phụ thuộc còn chạy vẫn W19; chu trình vẫn báo dù một part đã merged');
    ok(depW19('| 01-a | — | A | chưa làm |', '| 02-b | 01-a | B | chưa làm |', '| 03-c | 01-a, 02-b | — | chưa làm |').length === 0,
      'AC1.3: phụ thuộc không chu trình, khác nhóm → sạch');

    const w20 = cr.checkRequest({ 'design.md': design(null), 'parts/01-a/design.md': '# P\n- **AC1.1** — x\n' });
    ok(of(w20, 'W20').length === 1 && of(w20, 'W20')[0].file === 'parts/01-a/design.md' && of(w20, 'W20')[0].line === 2,
      'AC1.4: parts/01-a/design.md chứa AC<n>.<m> → W20 nêu file đó');
    ok(of(cr.checkRequest({ 'design.md': design(null), 'parts/01-a/design.md': '# P\nKhông có tiêu chí.\n' }), 'W20').length === 0,
      'AC1.4: design của part không nhắc AC → sạch');

    // Snapshot ghi từ bản trước khi thêm hỗ trợ parts/: request không part phải ra y hệt, kể cả thông báo W16 của plan.md gốc.
    const snapDesign = ['# T', '- Trạng thái: merged — master `abc1234`', '## 3. Tiêu chí chấp nhận',
      '- [ ] **AC1.1** — Given a When b Then c', '- [ ] **AC1.2** — Given a When b Then c', '- [ ] **AC1.3** — Given a When b Then c', ''].join('\n');
    const snapPlan = ['# Plan', '**Spec:** design.md', '**Phủ AC:** AC1.1, AC1.2', '### Task 1: a', '**Files:**', '- Modify: `src/a.mjs`', '### Task 2: b',
      '**Kind:** XX', '**TDD:** sau', '**Files:**', '- Test: `test/x.mjs`', ''].join('\n');
    const snap = cr.checkRequest({ 'design.md': snapDesign, 'plan.md': snapPlan, 'tasks.md': '| T | AC1.3 |\n' }, { readTest: reader({ 'test/x.mjs': 'AC1.1' }) });
    const SNAPSHOT = '[{"file":"plan.md","line":1,"code":"W5","msg":"plan.md thiếu dòng **Goal:**"},{"file":"plan.md","line":4,"code":"W17","msg":"Task thiếu dòng **Kind:**"},{"file":"plan.md","line":7,"code":"W18","msg":"Kind \\"XX\\" không hợp lệ, cần một trong: BE | FE-UI | FE-INT | E2E | DB | CT | DOCS | TOOLING"},{"file":"plan.md","line":9,"code":"W21","msg":"TDD \\"sau\\" không hợp lệ, cần \\"có\\" hoặc \\"không — <lý do>\\""},{"file":"design.md","line":5,"code":"W7","msg":"AC1.2 chưa có test nào nhắc tới"},{"file":"design.md","line":6,"code":"W7","msg":"AC1.3 chưa có test nào nhắc tới"},{"file":"plan.md","line":1,"code":"W16","msg":"Request đã merged: xoá plan.md (checklist thực thi, không còn giá trị)"}]';
    ok(JSON.stringify(snap) === SNAPSHOT, 'AC1.5: request mẫu không part, output bằng snapshot trước thay đổi');
    ok(!snap.some((w) => ['W19', 'W20'].includes(w.code)), 'AC1.5: request không part → không W19, W20');

    const w16 = cr.checkRequest({ 'design.md': design('merged — master `abc1234`'), 'plan.md': partPlan(), 'parts/01-a/plan.md': partPlan() });
    ok(of(w16, 'W16').map((w) => w.file).join() === 'plan.md,parts/01-a/plan.md' && of(w16, 'W16')[1].msg.includes('parts/01-a/plan.md'),
      'AC1.6: design merged còn plan part → W16 nêu parts/01-a/plan.md');

    const pt = cr.parsePartTable(design(null, [['intro', table('| 01-a | — | — | chưa làm |', '| `02-b` | 01-a, 03-c | A | merged abc1234 |')].join('\n')]));
    ok(JSON.stringify(pt) === JSON.stringify({ line: 6, rows: [
      { part: '01-a', deps: [], group: null, status: 'chưa làm', line: 9 },
      { part: '02-b', deps: ['01-a', '03-c'], group: 'A', status: 'merged abc1234', line: 10 },
    ] }), 'AC1.3: parsePartTable đọc part, deps (— → []), group (— → null), trạng thái và số dòng');
    ok(cr.parsePartTable(design(null)) === null, 'AC1.3: parsePartTable không có ## Bảng part → null');
    const rowsOf = (tail) => cr.parsePartTable(design(null, tail)).rows.map((r) => r.part).join();
    ok(rowsOf([table('| 01-a | — | — | chưa làm |'), '', '| Cột | Ý nghĩa |', '|---|---|', '| x | y |']) === '01-a',
      'AC1.3: parsePartTable chỉ đọc bảng đầu tiên dưới heading, bảng ghi chú sau đó không thành part');
    ok(rowsOf([table('| 01-a | — | — | chưa làm |'), '## Bảng part', '| Part | Phụ thuộc | Song song | Trạng thái |', '|---|---|---|---|', '| 02-b | — | — | chưa làm |']) === '01-a',
      'AC1.3: parsePartTable lặp heading ## Bảng part → tiêu đề cột của heading sau không thành part');
    ok(cr.parsePartTable(design(null, [table('| 01-a | — | — | chưa làm |').replace('## Bảng part', '## Bảng partition')])) === null,
      'AC1.3: heading ## Bảng partition không phải Bảng part');

    // Đường CLI: main phải đọc parts/*/ và truyền cả thư mục rỗng; vị trí request dưới docs/requests/ ngày mới để W10 không lẫn vào.
    const tmp = fs.mkdtempSync(path.join(ctx.os.tmpdir(), 'check-request-parts-'));
    try {
      const put = (rel, data) => {
        const p = path.join(tmp, rel);
        fs.mkdirSync(path.dirname(p), { recursive: true });
        fs.writeFileSync(p, data);
      };
      fs.mkdirSync(path.join(tmp, '.git'));
      const dir = path.join(tmp, 'docs', 'requests', 'r');
      put('docs/requests/r/design.md', design(null, [table('| 01-a | — | — | chưa làm |')]));
      put('docs/requests/r/parts/01-a/plan.md', partPlan(undefined, []));
      put('docs/requests/r/parts/01-a/design.md', 'AC1.1\n');
      fs.mkdirSync(path.join(tmp, 'docs', 'requests', 'r', 'parts', '02-empty'));
      put('test/p.mjs', 'AC1.1');
      const out = [];
      const log = console.log;
      console.log = (...a) => out.push(a.join(' '));
      try { cr.main([dir]); } finally { console.log = log; }
      ok(out.some((l) => l.includes('parts/01-a/plan.md:5 [W17]')) && out.some((l) => l.includes('parts/01-a/design.md:1 [W20]'))
        && out.filter((l) => l.includes('[W19]')).length === 1 && out.some((l) => l.includes('02-empty')),
        'AC1.1: main đọc parts/*/plan.md, design.md và thư mục part rỗng (W17, W20, W19)');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
  // brief: template + enum dùng chung với route.mjs + check-request nhận request chỉ có brief.md
  {
    const route = await import(pathToFileURL(path.join(CORE_DIR, 'skills', 'brainstorming', 'scripts', 'route.mjs')).href);
    const cr = await import(pathToFileURL(path.join(CORE_DIR, 'skills', 'artifact-templates', 'scripts', 'check-request.mjs')).href);
    const row = index.find((r) => r.type === 'brief');
    ok(!!row && row.validator.includes('check-request.mjs'), 'AC1.2: mục lục có dòng brief với validator check-request.mjs');
    const tpl = tplOf('brief');
    ok(templateHeader(tpl)?.type === 'brief', 'AC1.2: brief.template.md có header type: brief');
    ok(/^## Định tuyến\s*$/m.test(tpl), 'AC1.2: brief.template.md có mục ## Định tuyến');
    const sec = (tpl.split(/^## Định tuyến\s*$/m)[1] || '').split(/^## /m)[0];
    for (const k of ['loại-việc', 'phạm-vi', 'đầu-ra-mong-đợi', 'rủi-ro', 'ứng-viên-route', 'route-đã-duyệt']) {
      ok(new RegExp(`^${k}:`, 'm').test(sec), `AC1.2: khối định tuyến của template có khoá ${k}`);
    }
    const listed = (key) => ((sec.match(new RegExp(`^${key}:\\s*(.+)$`, 'm')) || [])[1] || '').split('|').map((v) => v.trim()).filter(Boolean);
    ok(JSON.stringify(listed('loại-việc')) === JSON.stringify(route.TYPES), 'AC1.2: loại-việc của template trùng TYPES của route.mjs');
    ok(JSON.stringify(listed('phạm-vi')) === JSON.stringify(route.SCOPES), 'AC1.2: phạm-vi của template trùng SCOPES của route.mjs');
    ok(cr.checkRequest({ 'brief.md': tpl }).length === 0, 'AC1.2: request chỉ có brief.md → không cảnh báo (không W1 giả)');
    ok(cr.checkRequest({ 'brief.md': tpl, 'tasks.md': '# Tasks\n' }).some((w) => w.code === 'W1'), 'AC1.2: brief + tasks.md không có AC vẫn báo W1 (brief-only chỉ khi không có tài liệu nào khác)');
    ok(cr.checkRequest({}).some((w) => w.code === 'W1'), 'AC1.2: thư mục không có brief, requirement lẫn design vẫn báo W1');
    ok(cr.checkRequest({ 'brief.md': tpl, 'design.md': '# Thiết kế\n## Tiêu chí chấp nhận\n- [ ] **AC1.1** — Given a When b Then c\n' }).every((w) => w.code !== 'W1'), 'AC1.2: có brief và design có AC → không W1');
    const tmp = fs.mkdtempSync(path.join(ctx.os.tmpdir(), 'aip-brief-'));
    try {
      fs.writeFileSync(path.join(tmp, 'brief.md'), tpl);
      const out = [];
      const log = console.log;
      console.log = (...a) => out.push(a.join(' '));
      let rc;
      try { rc = cr.main([tmp]); } finally { console.log = log; }
      ok(rc === 0 && !out.some((l) => l.includes('[W1]')), 'AC1.2: main đọc brief.md từ đĩa, thư mục chỉ có brief không có W1');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }

  // 10. check-request.mjs: evalCalc và khối `calc:` trong AC (W22) — request 2026-11-02-aip-scope-discipline.
  {
    const cr = await import(pathToFileURL(path.join(CORE_DIR, 'skills', 'artifact-templates', 'scripts', 'check-request.mjs')).href);
    const calcCases = [
      ['99999 - floor(99999 * 15 / 100)', 85000],
      ['2 + 3 * 4', 14],
      ['(2 + 3) * 4', 20],
      ['-(-5)', 5],
      ['-2 * -3', 6],
      ['min(3, max(1, 2))', 2],
      ['ceil(10 / 3) + round(2.5) + abs(-1) + 7 % 4', 4 + 3 + 1 + 3],
      ['1 / 3', 1 / 3],
      ['1.5 * 2', 3],
    ];
    for (const [expr, want] of calcCases) {
      let got;
      try { got = cr.evalCalc?.(expr); } catch { got = NaN; }
      ok(Math.abs(got - want) < 1e-9, `AC2.2: evalCalc("${expr}") = ${want}`);
    }
    for (const expr of ['process.exit()', '2 +', 'foo(1)', '(1', '1 2', '']) {
      let threw = false;
      try { cr.evalCalc(expr); } catch { threw = true; }
      ok(threw, `AC2.2: evalCalc("${expr}") ném lỗi`);
    }
    const design = (ac) => ['# T', '## Tiêu chí chấp nhận', `- [ ] **AC1.1** — Given giỏ 99999 When giảm 15% Then tổng 85000 ${ac}`, ''].join('\n');
    const w22 = (ac) => cr.checkRequest({ 'design.md': design(ac) }).filter((w) => w.code === 'W22');
    const wrong = w22('`calc: 99999 - floor(99999 * 15 / 100) = 84999`');
    ok(wrong.length === 1 && wrong[0].file === 'design.md' && wrong[0].line === 3 && /84999/.test(wrong[0].msg) && /85000/.test(wrong[0].msg),
      'AC2.1: calc ghi 84999 → một W22 nêu dòng 3, giá trị ghi 84999 và giá trị tính 85000');
    ok(w22('`calc: 99999 - floor(99999 * 15 / 100) = 85000`').length === 0, 'AC2.2: calc đúng → không W22');
    ok(w22('`calc: 10 / 4 = 2.5`').length === 0, 'AC2.2: calc kết quả thập phân đúng → không W22');
    ok(w22('`calc: 1000 * 2 = 2,000`').length === 0, 'calc kết quả có dấu phẩy hàng nghìn → bỏ dấu phẩy khi so');
    ok(w22('có khối `calc:`, mẫu `calc: <biểu thức> = <kết quả>`, `calc: <biểu thức>` hay `calc: … = <số>`').length === 0, 'câu văn nhắc khối calc rỗng hoặc mẫu placeholder → không W22');
    for (const bad of ['`calc: 5 < 3 = 2`', '`calc: 1 … 2 = 3`', '`calc: 3 * 5 = 1,5`', '`calc: 2 * <n> = 4`', '`calc: 5 < 3 > 1 = 1`', '`calc: <n> = 4`', '`calc: 2 + 2 = <5>`', '`calc: 2 + 2 =`', '`calc: = 4`', '`calc: =`']) {
      ok(w22(bad).some((w) => /biểu thức không hợp lệ/.test(w.msg)), `AC2.2: ${bad} → W22 "biểu thức không hợp lệ"`);
    }
    ok(w22('`calc: a = b = 3`').some((w) => /biểu thức không hợp lệ/.test(w.msg)), 'calc nhiều dấu = → tách ở = cuối, vế trái không hợp lệ');
    ok(w22('`calc: process.exit() = 0`').some((w) => /biểu thức không hợp lệ/.test(w.msg)), 'AC2.2: calc ký tự lạ → W22 "biểu thức không hợp lệ"');
    ok(w22('`calc: 1 + 1 = hai`').some((w) => /biểu thức không hợp lệ/.test(w.msg)), 'calc kết quả không phải số → W22 "biểu thức không hợp lệ"');
    ok(w22('').length === 0, 'AC không có calc → không W22');
    const req = cr.checkRequest({ 'requirement.md': design('`calc: 2 + 2 = 5`') }).filter((w) => w.code === 'W22');
    ok(req.length === 1 && req[0].file === 'requirement.md', 'W22 quét cả requirement.md');
    const part = cr.checkRequest({ 'design.md': design(''), 'parts/01-a/design.md': '# P\n`calc: 2 + 2 = 5`\n' }).filter((w) => w.code === 'W22');
    ok(part.length === 1 && part[0].file === 'parts/01-a/design.md' && part[0].line === 2, 'W22 quét cả parts/*/design.md');
  }
}
