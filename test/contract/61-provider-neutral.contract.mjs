// Contract 61: bản chiếu khác Claude không mang chuỗi riêng Claude; script, file khuôn và bản claude giữ nguyên byte.
import { FORBIDDEN, DROP_RULES, PHRASE_RULES, HOOK_CLAIMS, neutralize, isInstructionFile } from '../../adapters/_shared/neutral.mjs';
import antigravityAdapter from '../../adapters/antigravity/adapter.mjs';

// Khai độc lập với isInstructionFile để bộ lọc nhận nhầm loại file thì test vẫn đỏ.
const PROTECTED = /\.(?:mjs|json|sh|ts)$|\.template\.md$|(?:^|\/)[^/]+-init\/templates\//;

export default async function run({ ok, ctx }) {
  const { fs, path, BUILD, REPO_ROOT, listFilesRec, core, plugins, workflows, loadMarketplace, loadPublished, claudeAdapter, codexAdapter, cursorAdapter } = ctx;
  const readOut = (provider, rel) => fs.readFileSync(path.join(BUILD, provider, rel));
  const outFiles = (provider) => listFilesRec(path.join(BUILD, provider));
  const report = (hits) => `${hits.slice(0, 15).join(', ')}${hits.length > 15 ? `, … (${hits.length})` : ''}`;

  // Đường dẫn đích -> byte nguồn, lấy từ chính danh sách entry của adapter; entry sau ghi đè entry trước như writeFiles.
  const sourcesOf = (adapter) => {
    const map = new Map();
    const entries = adapter.build(plugins, { core, workflows, marketplace: loadMarketplace(), published: loadPublished() });
    for (const f of entries) {
      if (f.content != null) map.set(f.path, { bytes: Buffer.from(f.content, 'utf8') });
      else if (f.copyFrom) map.set(f.path, { bytes: fs.readFileSync(f.copyFrom), copied: true });
      else for (const rel of listFilesRec(f.copyDir)) map.set(`${f.path}/${rel}`, { bytes: fs.readFileSync(path.join(f.copyDir, rel)), copied: true });
    }
    return map;
  };

  // Cụm chỉ sinh ra khi thay chuỗi: lặp chữ, số phiên bản còn sót, giá trị `model:` giả, đầu câu mất chữ hoa.
  const MISREADS = [
    /model model/iu,
    /model (?:nhẹ|tiêu chuẩn|mạnh nhất|mạnh) \d+\.\d+/iu,
    /(?<![\p{L}\p{N}_])model`?[ \t]*[:=][ \t]*\\?["'`]?(?:model (?:nhẹ|tiêu chuẩn|mạnh)|haiku|sonnet|opus|fable)/iu,
    /(?<!\p{L})gọi công cụ gọi/u,
    /(?:^|[.!?] |\*\*)công cụ (?:hỏi có lựa chọn|mở phiên|nhắn tin giữa phiên|subagent|gọi skill)/mu,
  ];
  // Số ô mỗi dòng, gom theo từng bảng; `\|` là chữ trong ô.
  const tables = (text) => text.split('\n')
    .map((l) => (/^\s*\|/.test(l) ? l.split(/(?<!\\)\|/).length : 0))
    .join(',').split(/(?:^|,)0(?=,|$)/)
    .map((block) => block.split(',').filter(Boolean)).filter((block) => block.length);
  // Bản lọc được phép bỏ dòng hoặc bảng, không được đổi số ô hay thứ tự.
  const isSubsequence = (part, whole) => {
    let i = 0;
    for (const x of whole) if (x === part[i]) i++;
    return i === part.length;
  };
  const tablesKept = (out, src) => {
    let next = 0;
    return out.every((block) => {
      const found = src.findIndex((s, i) => i >= next && isSubsequence(block, s));
      next = found + 1;
      return found >= 0;
    });
  };

  for (const adapter of [codexAdapter, cursorAdapter, antigravityAdapter]) {
    const { name } = adapter;
    const files = outFiles(name).filter(isInstructionFile);
    ok(files.length > 0, `AC3.2 build/${name} không có file hướng dẫn nào để quét`);
    const sources = sourcesOf(adapter);
    const hits = [], claims = [], misreads = [], badTables = [], badFences = [];
    for (const rel of files) {
      const text = readOut(name, rel).toString('utf8');
      for (const { re } of FORBIDDEN) {
        const m = text.match(re);
        if (m) hits.push(`${rel} "${m[0]}"`);
      }
      claims.push(...HOOK_CLAIMS.filter((c) => text.includes(c)).map((c) => `${rel} "${c}"`));
      for (const re of MISREADS) {
        const m = text.match(re);
        if (m) misreads.push(`${rel} "${m[0].trim()}"`);
      }
      const source = sources.get(rel)?.bytes.toString('utf8');
      if (source === undefined || !tablesKept(tables(text), tables(source))) badTables.push(rel);
      if ((text.match(/^\s*```/gm) || []).length % 2) badFences.push(rel);
    }
    ok(hits.length === 0, `AC3.2 build/${name} còn chuỗi riêng Claude: ${report(hits)}`);
    ok(claims.length === 0, `AC3.13 build/${name} còn câu nói hook của aip: ${report(claims)}`);
    ok(misreads.length === 0, `AC3.12 build/${name} có cụm đọc sai do thay chuỗi: ${report(misreads)}`);
    ok(badTables.length === 0, `AC3.12 build/${name} bảng lệch số ô so với nguồn: ${report(badTables)}`);
    ok(badFences.length === 0, `AC3.12 build/${name} rào code lẻ: ${report(badFences)}`);
  }

  const SWAPS = [
    ['chạy bằng `haiku` trước', 'chạy bằng model nhẹ trước'],
    ['dùng sonnet cho task', 'dùng model tiêu chuẩn cho task'],
    ['nâng lên opus khi cần', 'nâng lên model mạnh khi cần'],
    ['hoặc fable khi cần', 'hoặc model mạnh nhất khi cần'],
    ['dùng model Opus 5.6', 'dùng model mạnh'],
    // Tên tầng nằm trong URL, slug hay id: thay vào là hỏng liên kết, nên giữ nguyên.
    ['https://platform.claude.com/docs/en/whats-new-claude-opus-5-6', 'https://platform.claude.com/docs/en/whats-new-claude-opus-5-6'],
    ['claude-3-5-sonnet-20241022', 'claude-3-5-sonnet-20241022'],
    ['docs/opus-guide.md', 'docs/opus-guide.md'],
    // Câu vắt hai dòng: thay mất tên tham số ở dòng trước thì câu gãy.
    ['của `plan-execution`), tham số\n`model` mặc định `sonnet`;', 'của `plan-execution`), mặc định\ndùng model tiêu chuẩn;'],
    ['truyền (model: "haiku")', 'truyền (chọn model nhẹ nếu công cụ cho chọn)'],
    ['hỏi bằng `AskUserQuestion`.', 'hỏi bằng công cụ hỏi có lựa chọn.'],
    ['gọi `start_session` sau', 'gọi công cụ mở phiên sau'],
    ['dùng `SendMessage` sau', 'dùng công cụ nhắn tin giữa phiên sau'],
    ['ghi vào `TodoWrite`.', 'ghi vào danh sách task.'],
    ['qua tool `Agent`.', 'qua công cụ subagent.'],
    ['qua tool `Skill`.', 'qua công cụ gọi skill.'],
    ['theo `core:git-workflow`.', 'theo `git-workflow`.'],
    ['skill `git-workflow` (bản cài dạng plugin: `core:git-workflow`).', 'skill `git-workflow`.'],
  ];
  const wrongSwaps = SWAPS.filter(([from, to]) => neutralize('x/SKILL.md', from) !== to)
    .map(([from]) => `"${from}" → "${neutralize('x/SKILL.md', from)}"`);
  ok(wrongSwaps.length === 0, `AC3.2 chữ thay thế sai: ${report(wrongSwaps)}`);

  // Quy tắc khớp nguyên văn nên nguồn đổi chữ là quy tắc im lặng mất tác dụng.
  const staleRules = (drops, phrases) => {
    const read = (rule) => fs.readFileSync(path.join(REPO_ROOT, rule.source), 'utf8');
    const startsAt = (lines, prefix) => lines.findIndex((l) => l.startsWith(prefix));
    const level = (line) => line.match(/^#+(?= )/)?.[0].length ?? Infinity;
    // Không khai `end` là cắt tới hết file: mục cùng cấp hoặc cao hơn thêm vào sau đó sẽ bị nuốt theo.
    const swallows = (tail, start) => {
      let fenced = false;
      return tail.some((l) => {
        if (/^\s*```/.test(l)) fenced = !fenced;
        return !fenced && /^#+ /.test(l) && level(l) <= level(start);
      });
    };
    return [
      ...drops.filter((rule) => {
        const lines = read(rule).split('\n');
        const from = startsAt(lines, rule.start);
        if (from < 0) return true;
        const tail = lines.slice(from + 1);
        return rule.end === undefined ? swallows(tail, rule.start) : startsAt(tail, rule.end) < 0;
      }),
      ...phrases.filter((rule) => !read(rule).includes(rule.from)),
    ].map((rule) => rule.name);
  };
  const stale = staleRules(DROP_RULES, PHRASE_RULES);
  ok(stale.length === 0, `AC3.11 quy tắc không còn khớp nguồn: ${report(stale)}`);
  const source = 'core/skills/using-aip/SKILL.md';
  const firstSection = fs.readFileSync(path.join(REPO_ROOT, source), 'utf8').split('\n').find((l) => l.startsWith('## '));
  const fake = staleRules(
    [{ name: 'mục giả', source, start: '## Không có mục này' }, { name: 'mục cắt lố', source, start: firstSection }],
    [{ name: 'câu giả', source, from: 'chữ không có trong nguồn', to: '' }],
  );
  ok(fake.join() === 'mục giả,mục cắt lố,câu giả', `AC3.11 hàm kiểm không nêu tên quy tắc đã mất chỗ khớp: "${fake.join()}"`);

  const lookalike = '<img src="data:image/png;base64,AA==">\nops:\n  replicas: 1\ndata: core\n';
  ok(neutralize('x/SKILL.md', lookalike) === lookalike, 'AC3.2 neutralize đổi `data:image` hoặc khoá YAML `ops:`');

  const differs = (provider, rel, bytes) => !fs.existsSync(path.join(BUILD, provider, rel)) || !readOut(provider, rel).equals(bytes);

  for (const adapter of [claudeAdapter, codexAdapter, cursorAdapter, antigravityAdapter]) {
    const kept = [...sourcesOf(adapter)].filter(([rel]) => PROTECTED.test(rel));
    ok(kept.some(([rel]) => /\.mjs$/.test(rel)) && kept.some(([rel]) => /\.template\.md$/.test(rel)),
      `AC3.10 ${adapter.name}: không thấy script hoặc file khuôn nào để so`);
    const changed = kept.filter(([rel, s]) => differs(adapter.name, rel, s.bytes)).map(([rel]) => rel);
    ok(changed.length === 0, `AC3.10 build/${adapter.name} script hoặc file khuôn khác nguồn: ${report(changed)}`);
  }

  const refs = [...sourcesOf(claudeAdapter)].filter(([rel, s]) => s.copied && rel.includes('/references/'));
  ok(refs.length > 0, 'AC3.9 không thấy file references/ nào được chép vào build/claude');
  const changedRefs = refs.filter(([rel, s]) => differs('claude', rel, s.bytes)).map(([rel]) => rel);
  ok(changedRefs.length === 0, `AC3.9 build/claude file references/ khác nguồn: ${report(changedRefs)}`);

  const claudeText = outFiles('claude').filter(isInstructionFile).map((rel) => readOut('claude', rel).toString('utf8')).join('\n');
  for (const group of ['N1', 'N2', 'N3', 'N4', 'N5']) {
    ok(FORBIDDEN.some((r) => r.group === group && r.re.test(claudeText)), `AC3.9 build/claude mất hết chuỗi nhóm ${group}`);
  }
  // Chuỗi nhận diện gõ sai thì kiểm AC3.13 ở trên xanh vô nghĩa; bản claude giữ nguyên văn nên phải thấy đủ.
  const unseen = HOOK_CLAIMS.filter((c) => !claudeText.includes(c));
  ok(HOOK_CLAIMS.length > 0 && unseen.length === 0, `AC3.13 chuỗi HOOK_CLAIMS không có trong build/claude: ${report(unseen)}`);
  ok(claudeAdapter.transform === undefined, 'AC3.9 claude adapter không được khai transform');
}
