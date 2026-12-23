// Pin: docs/requests/2026-12-22-branch-finish-superpowers-followups part 02 — sáu sửa từ cụm lỗi.
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (rel) => fs.readFileSync(path.join(REPO_ROOT, ...rel.split('/')), 'utf8').replace(/\r\n/g, '\n');

  // AC2.2: mục dạng lỗi phải thử nằm trong prompt review cuối; review của bugfix dùng cùng mục.
  {
    const section = /\nDạng lỗi phải thử[\s\S]*?\n\n/.exec(read('core/skills/plan-execution/references/prompts/final-review.md'))?.[0] ?? '';
    const missing = ['đầu vào biên', 'phá huỷ', 'deleted=1', 'mốc thời gian', 'gọi ra ngoài', 'không hạ xuống `minor`'].filter((s) => !section.includes(s));
    ok(missing.length === 0, `AC2.2: mục "Dạng lỗi phải thử" đủ năm dạng và luật mức (thiếu: ${missing.join(', ') || 'không'})`);
    const bugfix = read('workflows/bugfix/WORKFLOW.md');
    const step8 = bugfix.slice(bugfix.indexOf('### Bước 8'), bugfix.indexOf('### Bước 9'));
    ok(step8.includes('Dạng lỗi phải thử') && step8.includes('final-review.md'), 'AC2.2: workflow-bugfix Bước 8 trỏ mục "Dạng lỗi phải thử" của final-review.md');
  }

  // AC2.3: Bảng part thiếu cột Repo mà mọi file Modify: của part đều vắng thì W9 nhắc điền cột.
  {
    const url = new URL('../../core/skills/artifact-templates/scripts/check-request.mjs', import.meta.url);
    const { checkRequest } = await import(url.href);
    const design = (col) => `## Tiêu chí chấp nhận\n- [ ] **AC1.1** — x\n\n## Bảng part\n| Part | Phụ thuộc | Song song | Trạng thái |${col ? ' Repo |' : ''}\n|---|---|---|---|${col ? '---|' : ''}\n| 01-web | — | — | chưa làm |${col ? ' . |' : ''}\n`;
    const plan = (verb) => `### Task 1: x\n**Kind:** BE\n**Phủ AC:** AC1.1\n**Files:**\n- ${verb}: \`src/a.js:3\`\n- ${verb}: \`src/b.js\`\n- Test: \`test/a.test.js\`\n`;
    const hinted = ({ col = false, verb = 'Modify', exists = [] } = {}) => checkRequest(
      { 'design.md': design(col), 'parts/01-web/plan.md': plan(verb) },
      { readTest: (p) => (exists.includes(p) ? '' : null) },
    ).some((w) => w.code === 'W9' && w.msg.includes('cột Repo'));
    ok(hinted(), 'AC2.3: mọi file Modify: vắng và Bảng part không có cột Repo thì nhắc điền cột');
    ok(!hinted({ exists: ['src/b.js'] }) && !hinted({ col: true }) && !hinted({ verb: 'Create' }), 'AC2.3: còn một file Modify:, đã có cột Repo, hay chỉ có Create: thì không nhắc');
    const oneLine = checkRequest(
      { 'design.md': design(false), 'parts/01-web/plan.md': '### Task 1: x\n**Files:**\n- Modify: `src/a.js`, `src/b.js`\n' },
      { readTest: (p) => (p === 'src/b.js' ? '' : null) },
    );
    ok(!oneLine.some((w) => w.msg.includes('cột Repo')), 'AC2.3: dòng Modify: nhiều đường dẫn, một file tồn tại thì không nhắc');
    const rules = ['plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md', 'plugins/engineering/skills/engineering-spec-writing/references/spec-structure.md'];
    ok(rules.every((f) => /[Pp]art ở repo khác bắt buộc[^.\n]*cột `Repo`/.test(read(f))), 'AC2.3: quy tắc viết plan và design bắt buộc cột Repo khi part ở repo khác');
  }

  // AC2.4: bugfix tự rà soát trước khi commit nên diff lấy từ cây làm việc, và bản sửa không được commit trước duyệt.
  {
    const section = read('core/skills/plan-execution/references/self-review.md').split('\n## Biến thể bugfix')[1] ?? '';
    ok(/Bước 1[^\n]*cây làm việc[^\n]*git ls-files --others --exclude-standard/.test(section), 'AC2.4: bước 1 của bugfix lấy diff cây làm việc gồm file chưa theo dõi');
    ok(/Bước 2[^\n]*không commit[^\n]*duyệt/.test(section), 'AC2.4: bước 2 của bugfix không commit trước khi người dùng duyệt');
    // Hồi quy: không commit ở bước 2 thì luật "chạy lại suite khi có commit" không bao giờ kích hoạt.
    const commit = read('workflows/bugfix/references/commit.md');
    ok(/Bước 2 có sửa file[^\n]*chạy lại[^\n]*suite/.test(section) && !/chỉ chạy lại toàn bộ suite khi commit sau hash/.test(commit), 'AC2.4: bước 2 của bugfix có sửa file thì chạy lại suite trên cây làm việc');
  }

  // AC2.5: task TOOLING không có agent domain, nên hàng "Sửa finding" phải nói session chính sửa.
  {
    const row = read('core/skills/plan-execution/SKILL.md').split('\n').find((l) => l.startsWith('| Sửa finding')) ?? '';
    ok(/`TOOLING`[^;|]*session chính/.test(row), 'AC2.5: hàng "Sửa finding" ghi finding của task TOOLING do session chính sửa');
  }
}
