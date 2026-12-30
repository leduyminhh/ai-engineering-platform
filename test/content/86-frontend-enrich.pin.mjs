// Pin nội dung: request P3b — làm giàu plugin frontend (frontend-content).
export default async function run({ ok, ctx }) {
  const { fs, path, PLUGINS_DIR, REPO_ROOT } = ctx;
  const frontend = path.join(PLUGINS_DIR, 'frontend');
  const readIn = (root, rel) => {
    const p = path.join(root, rel);
    return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  };
  const skillDir = (id) => path.join(frontend, 'skills', id);
  const ref = (id, name) => readIn(skillDir(id), `references/${name}`);
  const skill = (id) => readIn(skillDir(id), 'SKILL.md');
  const arch = (rel) => readIn(path.join(frontend, 'templates', 'architecture'), rel);
  const lineCount = (text) => text.replace(/\n$/, '').split('\n').length;

  // AC1.1: frontend-init cài boundary lint từ jsonc có sẵn; hỏi trước khi sửa config, không tự cài package.
  {
    const init = skill('frontend-init');
    const doc = ref('frontend-init', 'boundary-lint-install.md');
    ok(init.includes('references/boundary-lint-install.md'),
      'AC1.1 frontend-init: SKILL.md trỏ references/boundary-lint-install.md');
    ok(doc.length > 0, 'AC1.1 frontend-init: có reference boundary-lint-install.md');
    ok(doc && (lineCount(doc) <= 100 || /^## Mục lục$/m.test(doc)),
      'AC1.1 frontend-init: reference boundary-lint-install ≤ 100 dòng hoặc có mục lục');
    for (const s of ['eslint-boundaries.feature-based.jsonc', 'eslint-boundaries.fsd.jsonc',
      'Feature-Based', 'FSD', 'Micro-FE', 'eslint.config', '.eslintrc', 'package.json',
      'project-knowledge/tech-stack.yml', 'eslint-plugin-boundaries', 'frontend-ui-inventory']) {
      ok(doc.includes(s), `AC1.1 frontend-init: boundary-lint-install nêu ${s}`);
    }
    ok(/hỏi[^.\n]*đồng ý|đồng ý[^.\n]*hỏi/i.test(doc),
      'AC1.1 frontend-init: hỏi người dùng trước khi tạo/sửa cấu hình ESLint');
    ok(/không tự cài/i.test(doc), 'AC1.1 frontend-init: không tự cài package');
  }

  // AC1.2: công cụ boundary chính thống nhất là eslint-plugin-boundaries; import/no-restricted-paths là thay thế.
  {
    const jsonc = arch('references/eslint-boundaries.feature-based.jsonc');
    const ard = arch('ARD.md');
    const bt = ref('frontend-migrate-architecture', 'boundary-tooling.md');
    const fb = arch('react-feature-based.template.md');
    ok(jsonc.includes('eslint-plugin-boundaries') && jsonc.includes('boundaries/element-types')
      && jsonc.includes('boundaries/entry-point') && jsonc.includes('import/no-restricted-paths'),
      'AC1.2 jsonc Feature-Based: có eslint-plugin-boundaries (element-types/entry-point) và giữ biến thể thay thế');
    ok(!/VARIANT A \(RECOMMENDED/.test(jsonc) && /KHUYẾN NGHỊ CHÍNH/.test(jsonc),
      'AC1.2 jsonc Feature-Based: đánh dấu eslint-plugin-boundaries là khuyến nghị chính');
    ok(ard.includes('eslint-plugin-boundaries') && !ard.includes('app → pages → features'),
      'AC1.2 ARD: Feature-Based dùng eslint-plugin-boundaries, không còn app → pages → features');
    ok(ard.includes('references/security-and-auth.md'), 'AC1.2 ARD: trỏ references/security-and-auth.md');
    ok(bt.includes('eslint-plugin-boundaries') && /khuyến nghị chính|chính/i.test(bt),
      'AC1.2 boundary-tooling: đồng bộ công cụ boundary chính');
    ok(fb.includes('eslint-plugin-boundaries') && fb.includes('import/no-restricted-paths')
      && !/Ranh giới do `import\/no-restricted-paths` ép/.test(fb)
      && !/Ép bằng \*\*`import\/no-restricted-paths`\*\*/.test(fb),
      'AC1.2 template Feature-Based: eslint-plugin-boundaries là chính, import/no-restricted-paths là thay thế');
  }

  // AC2.1: form/validation phía client — schema, lỗi theo trường, a11y, submit pending.
  {
    const impl = skill('frontend-implement');
    const doc = ref('frontend-implement', 'forms-and-validation.md');
    const tiers = ref('frontend-implement', 'interaction-tiers.md');
    const strategy = ref('frontend-testing', 'test-strategy.md');
    ok(impl.includes('references/forms-and-validation.md'),
      'AC2.1 frontend-implement: SKILL.md trỏ references/forms-and-validation.md');
    ok(doc.length > 0, 'AC2.1 frontend-implement: có reference forms-and-validation.md');
    ok(doc && (lineCount(doc) <= 100 || /^## Mục lục$/m.test(doc)),
      'AC2.1 forms-and-validation: ≤ 100 dòng hoặc có mục lục');
    for (const s of ['model', 'Feature-Based', 'FSD', 'Micro-FE', 'aria-invalid', 'aria-describedby',
      'focus', 'double-submit', 'userEvent', 'msw']) {
      ok(doc.includes(s), `AC2.1 forms-and-validation: nêu ${s}`);
    }
    ok(/không tự thêm dependency|không tự cài|hỏi/i.test(doc),
      'AC2.1 forms-and-validation: không tự thêm dependency, dùng thư viện project đã có hoặc hỏi');
    ok(tiers.includes('forms-and-validation.md'), 'AC2.1 interaction-tiers: trỏ forms-and-validation.md');
    ok(/thông báo lỗi theo trường|aria-invalid/.test(strategy),
      'AC2.1 test-strategy: có gợi ý test thông báo lỗi theo trường');
  }

  // AC3.1, AC3.2: auth, route guard, XSS/CSP ở kiến trúc dùng chung + dấu hiệu review.
  {
    const doc = arch('references/security-and-auth.md');
    const rev = ref('frontend-code-review', 'review-dimensions.md');
    ok(doc.length > 0, 'AC3.1: có architecture/references/security-and-auth.md');
    ok(doc && (lineCount(doc) <= 100 || /^## Mục lục$/m.test(doc)),
      'AC3.1 security-and-auth: ≤ 100 dòng hoặc có mục lục');
    for (const s of ['Feature-Based', 'FSD', 'Micro-FE', 'host', 'httpOnly', 'localStorage', 'checking',
      'returnTo', 'open redirect', '401', '403', 'logout', 'dangerouslySetInnerHTML', 'sanitize',
      'javascript:', 'noopener noreferrer', 'CSP', 'nonce', 'unsafe-inline', 'unsafe-eval', 'Report-Only',
      'engineering-quality-gate']) {
      ok(doc.includes(s), `AC3.1/AC3.2 security-and-auth: nêu ${s}`);
    }
    for (const [id, text] of [['frontend-init', skill('frontend-init')],
      ['frontend-implement', skill('frontend-implement')], ['frontend-data-integration', skill('frontend-data-integration')]]) {
      ok(text.includes('architecture/references/security-and-auth.md'),
        `AC3.1 ${id}: SKILL.md trỏ architecture/references/security-and-auth.md`);
    }
    ok(rev.includes('dangerouslySetInnerHTML') && rev.includes('localStorage') && rev.includes('CSP')
      && (rev.includes('returnTo') || rev.includes('open redirect')) && rev.includes('403'),
      'AC3.2 review-dimensions: có dấu hiệu auth/XSS/CSP (dangerouslySetInnerHTML, localStorage, CSP, guard/403)');
    ok(rev.includes('engineering-quality-gate'),
      'AC3.2 review-dimensions: giữ ranh giới quét bảo mật sâu → engineering-quality-gate');
  }

  // AC2.2, AC5.1: lỗi trường từ server + server-state nâng cao.
  {
    const di = skill('frontend-data-integration');
    const doc = ref('frontend-data-integration', 'server-state-advanced.md');
    const states = ref('frontend-data-integration', 'states-and-errors.md');
    const rev = ref('frontend-code-review', 'review-dimensions.md');
    ok(di.includes('references/server-state-advanced.md'),
      'AC5.1 frontend-data-integration: SKILL.md trỏ references/server-state-advanced.md');
    ok(doc.length > 0, 'AC5.1 frontend-data-integration: có server-state-advanced.md');
    ok(doc && (lineCount(doc) <= 100 || /^## Mục lục$/m.test(doc)),
      'AC5.1 server-state-advanced: ≤ 100 dòng hoặc có mục lục');
    for (const s of ['queryKey', 'staleTime', 'gcTime', 'invalidateQueries', 'optimistic', 'rollback',
      'useInfiniteQuery', 'prefetchQuery', 'AbortSignal', 'logout', 'msw', 'v4', 'v5', 'Feature-Based', 'FSD', 'Micro-FE']) {
      ok(doc.includes(s), `AC5.1 server-state-advanced: nêu ${s}`);
    }
    for (const s of ['400', '422', 'mutation', 'pending', 'form', 'msw']) {
      ok(states.includes(s), `AC2.2 states-and-errors: nêu ${s}`);
    }
    ok(/thông báo lỗi theo trường|lỗi theo trường|field error/i.test(states),
      'AC2.2 states-and-errors: map lỗi trường 400/422 vào form');
    ok(rev.includes('optimistic') && rev.includes('rollback') && rev.includes('logout')
      && /query key|queryKey/.test(rev) && /invalidat/i.test(rev),
      'AC5.1 review-dimensions: có dấu hiệu server-state nâng cao');
  }

  // AC4.1: đối chiếu Figma bằng screenshot, axe và visual regression (tuỳ chọn theo stack/E-r7).
  {
    const e2e = skill('frontend-e2e-testing');
    const doc = ref('frontend-e2e-testing', 'visual-and-a11y.md');
    const wt = ref('frontend-manual-check', 'walkthrough.md');
    const fid = ref('frontend-implement', 'fidelity-checklist.md');
    const strategy = ref('frontend-testing', 'test-strategy.md');
    ok(e2e.includes('references/visual-and-a11y.md'),
      'AC4.1 frontend-e2e-testing: SKILL.md trỏ references/visual-and-a11y.md');
    ok(doc.length > 0, 'AC4.1 frontend-e2e-testing: có visual-and-a11y.md');
    ok(doc && (lineCount(doc) <= 100 || /^## Mục lục$/m.test(doc)),
      'AC4.1 visual-and-a11y: ≤ 100 dòng hoặc có mục lục');
    for (const s of ['Figma', 'screenshot', 'viewport', 'trạng thái', '[ước lượng]',
      '@axe-core/playwright', 'jest-axe', 'vitest-axe', 'serious', 'critical',
      'toHaveScreenshot', 'baseline', 'animation', 'local/test', 'E-r7', 'not_run', 'chưa kiểm']) {
      ok(doc.includes(s), `AC4.1 visual-and-a11y: nêu ${s}`);
    }
    ok(/không tự cài|không tự thêm/i.test(doc), 'AC4.1 visual-and-a11y: không tự cài dependency');
    const wtH2 = wt.split('\n').filter((l) => /^## /.test(l));
    ok(wtH2[0] === '## Mục lục', 'AC4.1 walkthrough: ## Mục lục là H2 đầu tiên');
    ok(/^## Đối chiếu Figma và axe$/m.test(wt),
      'AC4.1 walkthrough: có mục ## Đối chiếu Figma và axe');
    ok(/Figma/.test(wt) && /axe/i.test(wt) && /\[ước lượng\]/.test(wt) && /chưa kiểm/.test(wt),
      'AC4.1 walkthrough: nêu đối chiếu Figma, ghi [ước lượng] và chưa kiểm khi thiếu công cụ');
    ok(fid.includes('screenshot') && fid.includes('axe') && /visual regression|toHaveScreenshot/.test(fid)
      && fid.includes('chưa kiểm'),
      'AC4.1 fidelity-checklist: dẫn chứng screenshot/axe/visual regression hoặc chưa kiểm');
    ok(/axe/i.test(strategy) && /jest-axe|vitest-axe/.test(strategy),
      'AC4.1 test-strategy: gợi ý axe tuỳ chọn ở tầng component');
  }

  // AC6.1–AC6.3: bất biến phạm vi — không thêm skill/routing, giữ frontend-code-review, Park Storybook, không còn con trỏ cũ.
  {
    const skillsDir = path.join(frontend, 'skills');
    const skillDirs = fs.readdirSync(skillsDir, { withFileTypes: true })
      .filter((e) => e.isDirectory()).map((e) => e.name).sort();
    const expected = ['frontend-code-review', 'frontend-data-integration', 'frontend-e2e-testing',
      'frontend-fix', 'frontend-implement', 'frontend-init', 'frontend-manual-check',
      'frontend-migrate-architecture', 'frontend-performance', 'frontend-refactor',
      'frontend-testing', 'frontend-ui-inventory'].sort();
    ok(JSON.stringify(skillDirs) === JSON.stringify(expected),
      `AC6.1: frontend có đúng 12 thư mục skill, không thêm skill mới (thực tế: ${skillDirs.join(', ')})`);
    ok(skill('frontend-code-review').length === 12243,
      'AC6.1: frontend-code-review/SKILL.md giữ nguyên 12243 ký tự (không chạm trần 12.946)');
    const routingFiles = fs.readdirSync(path.join(REPO_ROOT, 'test', 'routing'), { withFileTypes: true })
      .filter((e) => e.isFile()).map((e) => e.name);
    ok(!routingFiles.some((n) => n.includes('frontend-enrich')),
      'AC6.1: không có fixture routing mới cho frontend-enrich');
    for (const rel of [
      'plugins/frontend/skills/frontend-init/references/boundary-lint-install.md',
      'plugins/frontend/skills/frontend-implement/references/forms-and-validation.md',
      'plugins/frontend/templates/architecture/references/security-and-auth.md',
      'plugins/frontend/skills/frontend-data-integration/references/server-state-advanced.md',
      'plugins/frontend/skills/frontend-e2e-testing/references/visual-and-a11y.md']) {
      ok(fs.existsSync(path.join(REPO_ROOT, rel)), `AC6.1: file nội dung mới tồn tại — ${rel}`);
    }
    const design = readIn(path.join(REPO_ROOT, 'docs', 'requests', '2026-12-30-frontend-enrich'), 'design.md');
    ok(/^#{2,4} .*Park.*Storybook|^#{2,4} .*Storybook.*Park/im.test(design),
      'AC6.2: design có mục Park Storybook');
    ok(design.includes('không thêm skill mới') && design.includes('AC4.3 không áp dụng'),
      'AC6.2: design ghi rõ không thêm skill mới và AC4.3 không áp dụng');
    const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = path.join(dir, e.name);
      return e.isDirectory() ? walk(p) : [p];
    });
    const frontendFiles = walk(frontend).filter((f) => /\.(md|jsonc|js|ts)$/.test(f));
    const stale = frontendFiles.filter((f) => fs.readFileSync(f, 'utf8').includes('workflow-output-contract'));
    ok(stale.length === 0,
      `AC6.3: không file frontend nào trỏ workflow-output-contract cũ (${stale.map((f) => path.relative(REPO_ROOT, f)).join(', ')})`);
    ok(frontendFiles.some((f) => fs.readFileSync(f, 'utf8').includes('core:principles')),
      'AC6.3: ít nhất một file frontend còn trỏ core:principles');
  }
}
