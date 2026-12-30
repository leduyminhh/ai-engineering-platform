// Pin request 2026-12-30-plugin-enrich-research, part 02-frontend: khoảng thiếu F1–F6.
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
}
