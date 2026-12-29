// Contract 61: bản chiếu khác Claude không mang chuỗi riêng Claude; script, file khuôn và bản claude giữ nguyên byte.
import { FORBIDDEN, neutralize, isInstructionFile } from '../../adapters/_shared/neutral.mjs';
import antigravityAdapter from '../../adapters/antigravity/adapter.mjs';

// Khai độc lập với isInstructionFile để bộ lọc nhận nhầm loại file thì test vẫn đỏ.
const PROTECTED = /\.(?:mjs|json|sh|ts)$|\.template\.md$|(?:^|\/)[^/]+-init\/templates\//;

export default async function run({ ok, ctx }) {
  const { fs, path, BUILD, listFilesRec, core, plugins, workflows, loadMarketplace, loadPublished, claudeAdapter, codexAdapter, cursorAdapter } = ctx;
  const readOut = (provider, rel) => fs.readFileSync(path.join(BUILD, provider, rel));
  const outFiles = (provider) => listFilesRec(path.join(BUILD, provider));
  const report = (hits) => `${hits.slice(0, 15).join(', ')}${hits.length > 15 ? `, … (${hits.length})` : ''}`;

  const codexFiles = outFiles('codex').filter(isInstructionFile);
  ok(codexFiles.length > 0, 'AC3.2 build/codex không có file hướng dẫn nào để quét');
  const hits = [];
  for (const rel of codexFiles) {
    const text = readOut('codex', rel).toString('utf8');
    for (const { group, re } of FORBIDDEN) {
      if (!['N1', 'N2', 'N5'].includes(group)) continue;
      const m = text.match(re);
      if (m) hits.push(`${rel} "${m[0]}"`);
    }
  }
  ok(hits.length === 0, `AC3.2 build/codex còn chuỗi riêng Claude: ${report(hits)}`);

  const lookalike = '<img src="data:image/png;base64,AA==">\nops:\n  replicas: 1\ndata: core\n';
  ok(neutralize('x/SKILL.md', lookalike) === lookalike, 'AC3.2 neutralize đổi `data:image` hoặc khoá YAML `ops:`');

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
  ok(claudeAdapter.transform === undefined, 'AC3.9 claude adapter không được khai transform');
}
