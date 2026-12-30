// Pin request 2026-12-30-plugin-enrich-research, part 02-frontend: khoảng thiếu F1–F6.
// AC4.1, AC4.2 kiểm ở bước kết thúc của plan gốc.
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => {
    const file = path.join(REPO_ROOT, 'plugins', 'frontend', ...p);
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : '';
  };
  const missing = (t, list) => list.filter((s) => !t.includes(s));
  const none = (list) => list.join(', ') || 'không';
  const has = (label, text, list) => {
    const miss = missing(text, list);
    ok(miss.length === 0, `${label} (thiếu: ${none(miss)})`);
  };
  const section = (text, title) => text.split(/^## /m).find((s) => s.startsWith(title)) ?? '';

  const states = read('skills', 'frontend-data-integration', 'references', 'states-and-errors.md');
  const dims = read('skills', 'frontend-code-review', 'references', 'review-dimensions.md');
  const security = read('templates', 'architecture', 'references', 'security-and-auth.md');
  const fidelity = read('skills', 'frontend-implement', 'references', 'fidelity-checklist.md');
  const catalog = read('skills', 'frontend-refactor', 'references', 'refactor-catalog.md');

  // Task 1 (AC2.1): error boundary và lỗi tải chunk.
  has('AC2.1: states-and-errors.md nêu error boundary và lỗi tải chunk', states,
    ['error boundary', 'mức app', 'mức route', 'event handler', 'bất đồng bộ', '`lazy`', 'vite:preloadError', 'một lần',
      '](https://react.dev/', '](https://vite.dev/']);
  has('AC2.1: review-dimensions.md Trục 1 soát error boundary', section(dims, 'Trục 1'),
    ['error boundary', 'mức app', 'mức route', 'event handler', 'bất đồng bộ', 'vite:preloadError']);
  {
    // Template khai React 18+, còn boundary chỉ bắt lỗi trong startTransition từ React 19.
    const bullet = (text, title) => text.split(/^- /m).find((s) => s.startsWith(title)) ?? '';
    for (const [file, text] of [['states-and-errors.md', bullet(section(states, '4.'), '**Boundary không bắt**')],
      ['review-dimensions.md', bullet(section(dims, 'Trục 1'), '**Error boundary:**')]]) {
      has(`AC2.1: ${file} ghi phiên bản cho ngoại lệ startTransition`, text, ['startTransition', 'React 19', 'React 18', 'try/catch']);
    }
  }
  {
    const sample =[...states.matchAll(/```js\n([\s\S]*?)```/g)].map((m) => m[1]).find((c) => c.includes('vite:preloadError'));
    const reloadsAfterTwoErrors = (storage) => {
      let reloads = 0;
      let handler = () => {};
      const window = { addEventListener: (_, fn) => { handler = fn; }, location: { reload: () => { reloads += 1; } } };
      new Function('window', 'sessionStorage', 'navigator', sample ?? '')(window, storage, { onLine: true });
      handler({});
      handler({});
      return reloads;
    };
    const flags = new Map();
    const stored = reloadsAfterTwoErrors({ getItem: (k) => flags.get(k) ?? null, setItem: (k, v) => flags.set(k, v) });
    const blocked = () => { throw new Error('storage bị chặn'); };
    const noStorage = reloadsAfterTwoErrors({ getItem: blocked, setItem: blocked });
    ok(stored === 1 && noStorage === 0,
      `AC2.1: mẫu vite:preloadError reload đúng một lần, không reload khi không ghi được cờ (đếm được ${stored} và ${noStorage})`);
  }

  // Task 1 (AC2.2): biến công khai và source map.
  has('AC2.2: security-and-auth.md nêu VITE_ và source map', security,
    ['VITE_', 'secret', 'build.sourcemap', "'hidden'", '.map', '](https://vite.dev/']);
  has('AC2.2: security-and-auth.md có dấu hiệu review cho VITE_ và source map',
    security.split(/^## /m).find((s) => /^\d+\. Dấu hiệu review/.test(s)) ?? '', ['VITE_', 'build.sourcemap']);

  // Task 1 (AC2.5): a11y mức trang kèm mã và mức WCAG 2.2.
  for (const [file, text] of [['review-dimensions.md Trục 4', section(dims, 'Trục 4')], ['fidelity-checklist.md', fidelity]]) {
    has(`AC2.5: ${file} nêu a11y mức trang theo WCAG 2.2`, text,
      ['skip link', '2.4.1 (A)', '<title>', '2.4.2 (A)', '320 CSS px', '1.4.10 (AA)', '24×24 CSS px', '2.5.8 (AA)',
        'prefers-reduced-motion', '2.3.3 (AAA)']);
  }

  // Task 1 (AC2.6): waterfall, tải lười, component lồng, transition.
  for (const [file, text] of [['review-dimensions.md', dims], ['refactor-catalog.md', catalog]]) {
    has(`AC2.6: ${file} nêu hiệu năng render và tải`, text,
      ['waterfall', '`lazy`', 'component trong component', 'useTransition', 'ô nhập']);
  }

  // Task 2 (AC2.3): lint hooks và a11y, cấu hình flat, giữ cổng đồng ý.
  has('AC2.3: boundary-lint-install.md mục 5 nêu lint react-hooks và jsx-a11y',
    section(read('skills', 'frontend-init', 'references', 'boundary-lint-install.md'), '5.'),
    ["import reactHooks from 'eslint-plugin-react-hooks'", "import jsxA11y from 'eslint-plugin-jsx-a11y'",
      'reactHooks.configs.flat.recommended', 'jsxA11y.flatConfigs.recommended', 'peerDependencies', 'không tự cài', "'warn'"]);
  ok(section(read('skills', 'frontend-init', 'references', 'boundary-lint-install.md'), '5.').split('```js')[0].includes('[Unverified]'),
    'AC2.3: boundary-lint-install.md gắn [Unverified] trước mẫu cấu hình ESLint chưa chạy thật');

  // Task 2 (AC2.4): lọc, tab, trang, sắp xếp cần chia sẻ thì ở URL.
  for (const name of ['react-feature-based', 'react-fsd', 'react-micro-frontend']) {
    const text = read('templates', 'architecture', `${name}.template.md`);
    const rows = (text.split(/^### Ranh giới state$/m)[1]?.split(/^##/m)[0] ?? '').split('\n').filter((l) => l.startsWith('|'));
    ok(rows.some((r) => ['URL', 'search params', 'lọc'].every((s) => r.includes(s))),
      `AC2.4: ${name} có dòng "Ranh giới state" đặt trạng thái lọc ở URL search params`);
    if (name === 'react-feature-based') {
      const local = text.split('\n').filter((l) => l.startsWith('|') && l.includes('Client-state riêng feature'));
      ok(local.length > 0 && local.every((l) => !l.includes('bộ lọc')),
        'AC2.4: react-feature-based không còn đặt "bộ lọc" vào client-state riêng feature');
    }
  }
  const paging = section(read('skills', 'frontend-data-integration', 'references', 'server-state-advanced.md'), '4.');
  ok(paging.split(/^- /m).some((b) => b.includes('URL search params') && b.includes('`queryKey`')),
    'AC2.4: server-state-advanced.md mục 4 nêu queryKey lấy từ URL');
}
