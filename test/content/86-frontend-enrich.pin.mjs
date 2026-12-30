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
}
