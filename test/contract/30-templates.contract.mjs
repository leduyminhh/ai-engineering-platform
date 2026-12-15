// Contract templates: drift guard AGENTS.md và khung init dùng chung giữa CLI lẫn skill *-init.
import { importsAgentsMd } from '../../cli/lib/managed-block.mjs';
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT, PLUGINS_DIR, core, plugins, BUILD, claudeDir, claudeSkillDir, listFilesRec } = ctx;

  // ─────────────────────────────────────────────────────────────────────────────
  // 5. DRIFT GUARD: AGENTS.md (repo) == AGENTS.template.md (nguồn template)
  {
    const a = path.join(REPO_ROOT, 'AGENTS.md');
    const t = path.join(REPO_ROOT, 'core', 'agents', 'AGENTS.template.md');
    ok(fs.existsSync(t), 'AGENTS.template.md tồn tại');
    ok(fs.existsSync(a), 'AGENTS.md (repo) tồn tại');
    if (fs.existsSync(a) && fs.existsSync(t)) {
      const norm = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
      ok(norm(a) === norm(t), 'AGENTS.md == AGENTS.template.md (không drift; baseline-slim AC1.3)');
      const body = norm(a);
      ok(body.includes('Comments are documentation, not narration')
        && body.includes('Quality gate')
        && body.includes('Assume the reader is an experienced engineer')
        && /explain \*why\*/.test(body),
        'AGENTS.md: comment policy (why-only + quality gate + senior reader)');
    }
  }

  // Template được chiếu vào CLAUDE.md/AGENTS.md của project đích; docs Claude Code khuyến nghị dưới 200 dòng vì file dài giảm mức tuân thủ.
  {
    const MAX = 165;
    const countLines = (s) => (s.replace(/\r\n/g, '\n').match(/\n/g) ?? []).length;
    const withinLimit = (s) => countLines(s) <= MAX;
    ok(!withinLimit('x\n'.repeat(MAX + 1)) && withinLimit('x\r\n'.repeat(MAX)), `claude-md-template AC1.1: kiểm giới hạn đỏ với ${MAX + 1} dòng, xanh với ${MAX} dòng`);
    const tpl = fs.readFileSync(path.join(REPO_ROOT, 'core', 'agents', 'AGENTS.template.md'), 'utf8');
    ok(withinLimit(tpl), `baseline-slim AC1.1: AGENTS.template.md ≤ ${MAX} dòng (đo được ${countLines(tpl)})`);
    ok(tpl.split('<!-- AI-ENGINEERING:BEGIN AGENTS_BASELINE -->').length === 2 && tpl.split('<!-- AI-ENGINEERING:END AGENTS_BASELINE -->').length === 2,
      'baseline-slim AC1.4: đúng một cặp marker managed block');

    const moved = { 'artifact-templates': 'docs-conventions.md', 'using-aip': 'agents-in-ci.md', 'git-worktree': 'parallel-agents.md', 'plan-execution': 'model-routing.md' };
    const ptrs = [...tpl.matchAll(/skill `([a-z-]+)`, `references\/([a-z-]+\.md)`/g)].map((m) => [m[1], m[2]]);
    ok(Object.entries(moved).every(([s, f]) => ptrs.filter(([ps, pf]) => ps === s && pf === f).length === 1),
      'baseline-slim AC2.5: baseline có đúng một dòng trỏ cho mỗi mục đã chuyển');
    const builds = {
      claude: (s, f) => [path.join(BUILD, 'claude', 'plugins', 'core', 'skills', s, 'references', f)],
      codex: (s, f) => [path.join(BUILD, 'codex', 'core', 'skills', s, 'references', f)],
      cursor: (s, f) => [path.join(BUILD, 'cursor', 'core', '.cursor', 'skills', s, 'references', f)],
      antigravity: (s, f) => fs.readdirSync(path.join(BUILD, 'antigravity')).map((p) => path.join(BUILD, 'antigravity', p, 'docs', 'workflow', s, 'references', f)),
    };
    // Dòng trỏ thay cho cả mục nên phải giữ từ khoá an toàn: agent không nạp reference vẫn thấy chúng.
    const lineWith = (s) => tpl.split('\n').find((l) => l.includes(s)) ?? '';
    ok(['dontAsk', '--allowedTools', '--max-budget-usd'].every((w) => lineWith('references/agents-in-ci.md').includes(w))
      && lineWith('references/parallel-agents.md').includes('rm -rf') && lineWith('- Parallelize only').includes('between parts'),
      'baseline-slim AC2.5: dòng trỏ CI/Parallel và bullet song song giữ từ khoá an toàn');
    for (const [s, f] of ptrs) {
      ok(fs.existsSync(path.join(REPO_ROOT, 'core', 'skills', s, 'references', f)), `baseline-slim AC2.5: dòng trỏ ${s}/references/${f} có file nguồn`);
      for (const [prov, at] of Object.entries(builds)) {
        if (!fs.existsSync(path.join(BUILD, prov))) continue;
        ok(at(s, f).some((p) => fs.existsSync(p)), `baseline-slim AC2.5: ${prov} build có ${s}/references/${f}`);
      }
    }
  }

  // 7. SOURCE: templates.md của *-init (nếu có) phải có link tới AGENTS.md
  for (const p of plugins) {
    for (const s of p.stages) {
      if (!s.id.endsWith('-init')) continue;
      const tpl = path.join(PLUGINS_DIR, p.id, 'skills', s.id, 'references', 'templates.md');
      if (!fs.existsSync(tpl)) continue;
      const tplText = fs.readFileSync(tpl, 'utf8');
      if (!tplText.includes('## CLAUDE.md')) continue; // khung chung đã chuyển sang templates/init
      ok(tplText.includes('[AGENTS.md](AGENTS.md)'),
        `${s.id}: references/templates.md (còn mô tả CLAUDE.md) có link [AGENTS.md](AGENTS.md)`);
    }
  }

  // 5c. SOURCE: templates/init/ — khung chung dùng cho aip init + skill *-init
  {
    const T = path.join(REPO_ROOT, 'templates', 'init');
    ok(fs.existsSync(T), 'templates/init/ tồn tại');
    const must = [
      'CLAUDE.md', 'README.md',
      'docs/contracts/.gitkeep',
      'docs/decisions/0001-vi-du-quyet-dinh.md',
      'docs/decisions/0002-code-convention.md', 'src/shared/.gitkeep', 'tests/.gitkeep',
    ];
    for (const rel of must) ok(fs.existsSync(path.join(T, rel)), `templates/init/${rel} tồn tại`);
    for (const rel of ['CONTRIBUTING.md', 'TODO.md']) ok(!fs.existsSync(path.join(T, rel)), `templates/init/${rel} không được sinh khi init`);
    const claude = fs.existsSync(path.join(T, 'CLAUDE.md')) ? fs.readFileSync(path.join(T, 'CLAUDE.md'), 'utf8') : '';
    ok(importsAgentsMd(claude), 'templates/init/CLAUDE.md: import @AGENTS.md (link Markdown không được Claude Code nạp)');
  }

  // 5e. claude-md-template: ngưỡng và cấu trúc của hai CLAUDE.md template (định dạng, không ghim câu văn)
  {
    const CLAUDE_TEMPLATES = ['templates/init/CLAUDE.md', 'templates/init-minimal/CLAUDE.md'];
    const norm = (s) => s.replace(/\r\n/g, '\n');
    const countLines = (s) => (norm(s).match(/\n/g) ?? []).length;
    const sectionOf = (text, heading) => {
      const t = norm(text);
      const at = t.indexOf(`\n${heading}\n`);
      if (at < 0) return '';
      const rest = t.slice(at + 1);
      const next = rest.indexOf('\n## ', heading.length);
      return next < 0 ? rest : rest.slice(0, next);
    };
    ok(sectionOf('# T\n\n## A\nx\n## B\ny\n', '## A') === '## A\nx' && sectionOf('# T\n', '## A') === '', 'claude-md-template: sectionOf tách đúng một mục');

    const agents = norm(fs.readFileSync(path.join(REPO_ROOT, 'core', 'agents', 'AGENTS.template.md'), 'utf8'));
    ok(!agents.includes('CLAUDE.local.md'), 'claude-md-template AC5.2: AGENTS.template.md không nhắc CLAUDE.local.md');
    // Rule 8 phải nêu cách thay cho `cd X && …`: báo cáo project-rules-audit cho thấy agent hay `cd` rồi nối `&&` vì baseline không chỉ cách khác.
    const rule8 = agents.slice(agents.indexOf('\n8. ') + 1).split('\n\n')[0];
    ok(rule8.includes('`git -C <dir>') && rule8.includes('absolute path') && rule8.includes('`cd X && …`') && !/\blong\b/i.test(rule8),
      'baseline-wording AC1.1: rule 8 cấm `&&`, nêu `git -C <dir>` hoặc đường dẫn tuyệt đối thay `cd X && …`, không có chữ long');
    for (const rel of CLAUDE_TEMPLATES) {
      const text = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
      ok(countLines(text) <= 35, `claude-md-template AC1.2: ${rel} ≤ 35 dòng (đo được ${countLines(text)})`);
      // Rule gắn thời điểm hành động được theo tốt hơn rule "đọc trước mọi việc" (báo cáo project-rules-audit mục 3.5), nên mục Skill không còn pointer principles.
      const skillSec = sectionOf(text, '## Skill');
      const gw = skillSec.split('\n').find((l) => l.includes('`git-workflow`')) ?? '';
      ok(gw.includes('core:git-workflow') && ['commit', 'push', 'branch', 'PR', 'merge', 'release', 'hotfix'].every((w) => gw.includes(w)) && !/principles/.test(skillSec),
        `baseline-wording AC2.1: ${rel} mục Skill có dòng git-workflow gắn thời điểm hành động, không còn pointer principles`);
      ok(!/main\/master|\.env|co-authored-by/i.test(text), `claude-md-template AC2.3: ${rel} không lặp luật cứng của baseline`);
      // Rule 1 của baseline trỏ "paths CLAUDE.md marks as protected" nên template phải có chỗ ghi; bản đồ code và lệnh chạy một test là điều agent khó tự suy nhất.
      ok(['## Lệnh', '## Bản đồ code', '## Không sửa'].every((h) => sectionOf(text, h)) && sectionOf(text, '## Lệnh').includes('Một test'),
        `claude-md-template-slots AC1: ${rel} có mục Lệnh (kèm "Một test"), Bản đồ code, Không sửa`);
      const upkeep = sectionOf(text, '## Bảo trì');
      ok(['hook', 'CLAUDE.local.md', '.gitignore', '→', 'xoá', '<…>', '35'].every((w) => upkeep.includes(w)) && upkeep.split('\n').filter((l) => l.startsWith('- ')).length <= 3,
        `claude-md-template-slots AC2: ${rel} mục "Bảo trì" ≤ 3 bullet gồm hook, CLAUDE.local.md + .gitignore, thêm/xoá luật, placeholder, trần 35 dòng`);
    }

    // Dòng nhấn mạnh: từ viết hoa nguyên dạng hoặc cụm in đậm chứa từ cấm/bắt buộc (biên chữ Unicode vì \b của JS không hiểu chữ Việt).
    const edge = (w, flags) => new RegExp(`(?<![\\p{L}\\p{N}])${w}(?![\\p{L}\\p{N}])`, flags);
    const CAPS = ['IMPORTANT', 'MUST', 'NEVER', 'ALWAYS', 'CRITICAL', 'REQUIRED', 'QUAN TRỌNG', 'BẮT BUỘC', 'PHẢI', 'KHÔNG', 'HÃY', 'LUÔN', 'CẤM', 'RÀNG BUỘC', 'TUYỆT ĐỐI'].map((w) => edge(w, 'u'));
    const BOLD_WORDS = ['never', "don't", 'do not', 'must', 'always', 'không', 'phải', 'luôn', 'cấm', 'đừng'].map((w) => edge(w, 'iu'));
    const stripCode = (l) => l.replace(/`[^`]*`/g, '');
    const emphasisLines = (text) => norm(text).split('\n').flatMap((raw, i) => {
      const line = stripCode(raw);
      const bold = [...line.matchAll(/\*\*(.+?)\*\*/g)].some((m) => BOLD_WORDS.some((r) => r.test(m[1])));
      return CAPS.some((r) => r.test(line)) || bold ? [i + 1] : [];
    });
    const unbalancedBold = (text) => norm(text).split('\n').flatMap((l, i) => (stripCode(l).split('**').length % 2 === 0 ? [i + 1] : []));
    const emphasisSample = ['a **Never do x** b', 'MUST do y', 'z **Do not** w', 'Phải làm **LUÔN**', 'hãy KHÔNG làm thế'].join('\n');
    ok(emphasisLines(emphasisSample).join() === '1,2,3,4,5', 'claude-md-template AC3.1: emphasisLines đếm đủ 5 dòng nhấn mạnh, gồm chữ hoa tiếng Việt giữa câu (ca âm của ngưỡng ≤ 3)');
    ok(emphasisLines('Không làm thế\nta không làm thế\n**Write:** x\n### Safety — never act without confirmation\nthường `NEVER` x\nHÃYGO KHÔNGGÌ').length === 0,
      'claude-md-template AC3.1: không tính chữ thường, nhãn in đậm trung tính, tiêu đề, backtick, từ dính chữ khác');
    ok(unbalancedBold('**a\nb**').join() === '1,2' && unbalancedBold('**a** b').length === 0, 'claude-md-template AC3.1: unbalancedBold bắt cụm in đậm mở ở dòng này đóng ở dòng sau');

    // Bullet = dòng `- ` cùng các dòng nối thụt 2 space, tính tới hết mục `###`.
    const sectionBullets = (text, headingPrefix) => {
      const t = norm(text);
      const at = t.indexOf(`\n${headingPrefix}`);
      if (at < 0) return [];
      const rest = t.slice(at + 1);
      const end = rest.indexOf('\n### ', 1);
      const bullets = [];
      for (const l of (end < 0 ? rest : rest.slice(0, end)).split('\n').slice(1)) {
        if (l.startsWith('- ')) bullets.push(l);
        else if (l.startsWith('  ') && bullets.length) bullets[bullets.length - 1] += `\n${l}`;
      }
      return bullets;
    };
    ok(sectionBullets('x\n### S — a\n- one\n  cont\n> q\n- two\n### T\n- three\n', '### S').join('|') === '- one\n  cont|- two', 'claude-md-template: sectionBullets gộp dòng nối và dừng ở mục ###');

    const safety = sectionBullets(agents, '### Safety');
    const hookBullets = [['master', 'H1'], ['.env', 'H3'], ['Co-Authored-By', 'guard-bash']];
    for (const [needle, code] of hookBullets) {
      const hits = safety.filter((b) => b.includes(needle));
      ok(hits.length === 1 && hits[0].split('\n').length <= 2 && hits[0].includes('`core` plugin') && hits[0].includes(code),
        `claude-md-template AC2.1: bullet Safety chứa ${needle} dài ≤ 2 dòng, có \`core\` plugin và mã ${code}`);
    }
    const firstWords = (b) => b.replace(/^- (\*\*)?/, '');
    const bans = safety.filter((b) => /^(No |Don't|Do not|Never)/.test(firstWords(b)));
    ok(bans.length >= 4 && bans.every((b) => b.includes(' → ')),
      `claude-md-template AC2.2: mọi bullet Safety cấm (${bans.length}) nêu cách thay sau " → "`);

    // Ngoại lệ mergeLocal chỉ miễn commit merge cục bộ sau khi người duyệt diff cả nhánh, không miễn luật dừng trước mỗi commit.
    const diffBullet = safety.find((b) => b.includes('diff review')) ?? '';
    ok(/autonomy\.mergeLocal[^]*approving the whole-branch diff then covers the local merge commit/.test(diffBullet.replace(/\s+/g, ' ')),
      'claude-md-template AC3.2: bullet duyệt diff nêu mergeLocal chỉ miễn commit merge cục bộ sau khi duyệt diff cả nhánh');

    // Cách thay của bullet push không được bảo push: bullet duyệt diff đòi người duyệt trước khi merge hoặc push.
    const pushBullet = safety.find((b) => b.includes('master')) ?? '';
    ok(pushBullet.includes(' → ') && !/\bpush\b/i.test(pushBullet.split(' → ')[1] ?? 'push'),
      'claude-md-template AC2.2: cách thay của bullet push nhánh bảo vệ không bảo agent push');

    for (const rel of CLAUDE_TEMPLATES) {
      const text = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
      const total = emphasisLines(agents).length + emphasisLines(text).length;
      ok(total <= 3, `claude-md-template AC3.1: tổ hợp AGENTS.template.md + ${rel} có ≤ 3 dòng nhấn mạnh (đo được ${total})`);
    }
    ok(unbalancedBold(agents).length === 0, `claude-md-template AC3.1: cụm in đậm của AGENTS.template.md mở và đóng trên cùng dòng (dòng ${unbalancedBold(agents).join(',')})`);
    const keys = ['reset --hard', 'diff review', 'evidence'];
    const lines = norm(agents).split('\n');
    const emph = emphasisLines(agents).map((n) => lines[n - 1]);
    ok(emph.length === 3 && emph.every((l) => keys.filter((k) => l.includes(k)).length === 1) && keys.every((k) => emph.some((l) => l.includes(k))),
      `claude-md-template AC3.2: đúng 3 dòng nhấn mạnh, mỗi dòng một khoá ${keys.join(' / ')} (đo được ${emph.length})`);

    // Ngân sách gộp: CLAUDE.md import cả AGENTS.md nên mỗi phiên nạp tổ hợp hai file, không phải từng file.
    const countChars = (s) => [...norm(s)].length;
    ok(countChars('é😀a\r\n') === 4, 'claude-md-template AC1.3: countChars đếm code point, không đếm byte và coi CRLF là một ký tự');
    const MAX_AGENTS_CHARS = 11500;
    ok(countChars(agents) <= MAX_AGENTS_CHARS, `claude-md-template AC1.3: AGENTS.template.md ≤ ${MAX_AGENTS_CHARS} ký tự (next-step-every-turn AC1.2 nâng trần từ 11.000; đo được ${countChars(agents)})`);
    for (const rel of CLAUDE_TEMPLATES) {
      const text = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
      ok(countLines(agents) + countLines(text) <= 200, `claude-md-template AC1.2: tổ hợp AGENTS.template.md + ${rel} ≤ 200 dòng (đo được ${countLines(agents) + countLines(text)})`);
      ok(countChars(agents) + countChars(text) <= 13500, `claude-md-template AC1.3: tổ hợp AGENTS.template.md + ${rel} ≤ 13.500 ký tự (claude-md-template-slots nâng từ 13.000; đo được ${countChars(agents) + countChars(text)})`);
    }

    // Cuối mỗi việc phải nêu bước tiếp theo: rule 9 là nơi duy nhất của token đầu ra `Tiếp theo:` trong baseline.
    const rule9 = /\n9\. [^\n]*(?:\n {3}[^\n]*)*/.exec(agents)?.[0] ?? '';
    ok(agents.split('`Tiếp theo:').length === 2 && rule9.includes('`Tiếp theo:') && rule9.includes('skill `plan-execution`, `references/ask-user.md`'),
      'next-step-every-turn AC1.1: `Tiếp theo:` xuất hiện đúng một lần trong baseline, ở rule 9 kèm dòng trỏ ask-user.md');

    // Cụm mơ hồ: luật không kiểm được; viết lại thành ví dụ hoặc ngưỡng cụ thể.
    const VAGUE = ['best practice', 'as appropriate', 'where appropriate', 'when appropriate', 'khi phù hợp', 'theo chuẩn chung', 'nếu cần thiết',
      'real complexity', 'significantly longer', 'protected paths or external references', 'technical, and neutral'];
    for (const rel of ['core/agents/AGENTS.template.md', ...CLAUDE_TEMPLATES]) {
      const text = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8').toLowerCase().replace(/\s+/g, ' ');
      const hits = VAGUE.filter((p) => text.includes(p));
      ok(hits.length === 0, `claude-md-template AC4.1: ${rel} không chứa cụm mơ hồ (${hits.join(', ')})`);
    }
  }

  // 5d. DRIFT GUARD: AGENTS.md Safety chuyển chốt duyệt diff sang trước khi tích hợp; bản cũ còn sót ở tầng
  // core (template init, principles, digest nhúng mọi skill) và skill plugin từng làm agent vẫn dừng ở mỗi commit.
  {
    // Bản cũ có nhiều biến thể: in đậm, xuống dòng giữa câu, "trước commit" thiếu "khi", "DỪNG … duyệt diff".
    const OLD_RULE = /duyệt[*\s]+diff(?:[*\s]+contract)?[*\s>]*\s+trước(?:\s+khi)?[\s>]+commit|dừng[^.\n]{0,40}duyệt[*\s]+diff/i;
    for (const rel of ['templates/init/CLAUDE.md', 'core/principles/principles.md', 'adapters/_shared/lib.mjs']) {
      const text = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
      ok(!OLD_RULE.test(text), `${rel}: không còn rule cũ "duyệt diff trước khi commit"`);
    }
    // Skill giữ chốt dừng riêng có chủ đích cho thao tác rủi ro; skill ngoài danh sách phải theo rule chung.
    const KEEP_STOP = new Set([
      'backend/skills/backend-migrate-architecture', 'frontend/skills/frontend-migrate-architecture',
      'backend/skills/backend-migrate-vault-consul', 'backend/skills/backend-testing', 'frontend/skills/frontend-testing',
    ]);
    const stale = listFilesRec(PLUGINS_DIR)
      .filter((rel) => rel.endsWith('.md') && !KEEP_STOP.has(rel.split('/').slice(0, 3).join('/')))
      .filter((rel) => OLD_RULE.test(fs.readFileSync(path.join(PLUGINS_DIR, rel), 'utf8')));
    ok(stale.length === 0, `plugins: không còn rule cũ "duyệt diff trước commit" (${stale.join(', ')})`);
  }

  // 6. INIT skills ship AGENTS.template.md (CLI lẫn skill drop ra ./AGENTS.md)
  for (const p of plugins) {
    for (const s of p.stages) {
      if (!s.id.endsWith('-init')) continue;
      const checks = [
        ['claude', path.join(claudeSkillDir(p.id, s.id), 'AGENTS.template.md')],
        ['codex', path.join(BUILD, 'codex', p.id, 'skills', s.id, 'AGENTS.template.md')],
        ['antigravity', path.join(BUILD, 'antigravity', p.id, 'docs', 'workflow', s.id, 'AGENTS.template.md')],
        ['cursor', path.join(BUILD, 'cursor', p.id, '.cursor', 'skills', s.id, 'AGENTS.template.md')],
      ];
      for (const [tool, f] of checks) {
        if (!fs.existsSync(path.join(BUILD, tool))) continue;
        ok(fs.existsSync(f), `build ${tool} ${s.id}: ship AGENTS.template.md`);
      }
    }
  }

  // 6b. BUILD: *-init ship cả cây templates/ (khung chung) cho mọi tool
  if (fs.existsSync(BUILD)) {
    for (const p of plugins) {
      for (const s of p.stages) {
        if (!s.id.endsWith('-init')) continue;
        const targets = [
          ['claude', path.join(claudeSkillDir(p.id, s.id), 'templates', 'CLAUDE.md')],
          ['codex', path.join(BUILD, 'codex', p.id, 'skills', s.id, 'templates', 'CLAUDE.md')],
          ['antigravity', path.join(BUILD, 'antigravity', p.id, 'docs', 'workflow', s.id, 'templates', 'CLAUDE.md')],
          ['cursor', path.join(BUILD, 'cursor', p.id, '.cursor', 'skills', s.id, 'templates', 'CLAUDE.md')],
        ];
        for (const [tool, f] of targets) {
          if (!fs.existsSync(path.join(BUILD, tool))) continue;
          ok(fs.existsSync(f), `build ${tool} ${s.id}: ship templates/CLAUDE.md`);
        }
      }
    }
  }

  // 6c. BUILD: khung docs/requests/_TEMPLATE, docs/decisions/_TEMPLATE.md và project-knowledge/ lấy từ core (không còn trong templates/init), đã bỏ khối header, ở cả 4 tool.
  ok(!fs.existsSync(path.join(REPO_ROOT, 'templates', 'init', 'docs', 'requests', '_TEMPLATE')), 'templates/init/docs/requests/_TEMPLATE/ đã bị xóa');
  if (fs.existsSync(BUILD)) {
    const rels = ['requirement.md', 'design.md', 'plan.md'].map((f) => `docs/requests/_TEMPLATE/${f}`);
    rels.push('docs/decisions/_TEMPLATE.md', 'project-knowledge/project-overview.md', 'project-knowledge/tech-stack.yml');
    for (const p of plugins) {
      for (const s of p.stages) {
        if (!s.id.endsWith('-init')) continue;
        const roots = [
          ['claude', claudeSkillDir(p.id, s.id)],
          ['codex', path.join(BUILD, 'codex', p.id, 'skills', s.id)],
          ['antigravity', path.join(BUILD, 'antigravity', p.id, 'docs', 'workflow', s.id)],
          ['cursor', path.join(BUILD, 'cursor', p.id, '.cursor', 'skills', s.id)],
        ];
        for (const [tool, root] of roots) {
          if (!fs.existsSync(path.join(BUILD, tool))) continue;
          for (const rel of rels) {
            const f = path.join(root, 'templates', rel);
            ok(fs.existsSync(f), `build ${tool} ${s.id}: ship templates/${rel}`);
            if (fs.existsSync(f)) ok(!fs.readFileSync(f, 'utf8').includes('<!-- artifact-template'), `build ${tool} ${s.id}: templates/${rel} không còn khối header`);
          }
        }
      }
    }
  }
}
