// Pin: docs/requests/2026-12-08-orchestrator-mode-followup, part 03 — check-partition đọc cột Repo của Bảng part (AC3.1):
// P1, P2, P4, P5 chỉ so part cùng nhóm Song song và cùng Repo; bảng bốn cột (không cột Repo) giữ nguyên hành vi.
export default async function run({ ok, ctx }) {
  const { fs, path, pathToFileURL, CORE_DIR } = ctx;
  const script = path.join(CORE_DIR, 'skills', 'artifact-templates', 'scripts', 'check-partition.mjs');
  if (!fs.existsSync(script)) { ok(false, 'AC3.1: thiếu check-partition.mjs'); return; }
  const { checkPartition } = await import(pathToFileURL(script).href);

  const table = (header, rows) => ['# D', '', '## Bảng part', '', `| ${header.join(' | ')} |`, `|${header.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`), ''].join('\n');
  const four = (rows) => table(['Part', 'Phụ thuộc', 'Song song', 'Trạng thái'], rows);
  // Cột Repo đặt ở vị trí lạ để bắt lỗi đọc theo vị trí cột
  const withRepo = (rows) => table(['Part', 'Repo', 'Phụ thuộc', 'Song song', 'Trạng thái', 'Chạy'], rows.map(([p, repo, group]) => [p, repo, '—', group, 'chưa làm', 'subagent']));
  const plan = (files, { consumes, produces } = {}) => ['# Plan', '', '**Goal:** g', '', '### Task 1: x', '**Files:**', ...files.map((f) => `- Modify: \`${f}\``),
    ...(consumes || produces ? ['', '**Interfaces:**', `- Consumes: ${consumes ? `\`${consumes}\`` : 'không có'}`, `- Produces: ${produces ? `\`${produces}\`` : 'không có'}`] : []), ''].join('\n');
  const codes = (design, parts) => checkPartition({ design, parts }).map((w) => w.code);
  const same = { '01-a': plan(['src/a.js']), '02-b': plan(['src/a.js']) };

  ok(codes(withRepo([['01-a', 'api', 'A'], ['02-b', 'web', 'A']]), same).length === 0, 'AC3.1: cùng nhóm, cùng đường dẫn file nhưng khác Repo → không P1');
  ok(codes(withRepo([['01-a', 'api', 'A'], ['02-b', 'api', 'A']]), same).join() === 'P1', 'AC3.1: cùng nhóm, cùng Repo, cùng file → P1');
  ok(codes(withRepo([['01-a', 'api/', 'A'], ['02-b', './api', 'A']]), same).join() === 'P1', 'AC3.1: Repo viết khác dạng (api/ và ./api) vẫn là một repo');
  ok(codes(withRepo([['01-a', '.', 'A'], ['02-b', '—', 'A']]), same).join() === 'P1', 'AC3.1: Repo — hoặc . là repo mặc định');

  // Bảng bốn cột: kết quả y hệt trước khi thêm cột Repo
  ok(codes(four([['01-a', '—', 'A', 'chưa làm'], ['02-b', '—', 'A', 'chưa làm']]), same).join() === 'P1', 'AC3.1: bảng bốn cột không có Repo, cùng nhóm cùng file → P1 như cũ');

  // P4 và P5/P2 tính theo repo
  const ifaces = { '01-a': plan(['src/x.js'], { produces: 'X' }), '02-b': plan(['src/y.js'], { consumes: 'X' }) };
  ok(codes(withRepo([['01-a', 'api', 'A'], ['02-b', 'web', 'A']]), ifaces).join() === 'P6', 'AC2.2: cùng nhóm khác Repo: P4 im, P6 báo đúng cặp');
  ok(codes(withRepo([['01-a', 'api', 'A'], ['02-b', 'api', 'A']]), ifaces).join() === 'P4', 'AC3.1: Consumes↔Produces cùng Repo → P4');

  // P6 áp cả cặp part khác Repo
  ok(codes(withRepo([['01-a', 'api', '—'], ['02-b', 'web', '—']]), ifaces).join() === 'P6', 'AC2.1: Consumes↔Produces khác Repo, không Phụ thuộc → P6');
  const waited = { ...ifaces, '02-b': ifaces['02-b'].replace('### Task 1: x', '### Task 1: x\n**Chờ:** 01-a') };
  ok(codes(withRepo([['01-a', 'api', '—'], ['02-b', 'web', '—']]), waited).length === 0, 'AC2.1: khác Repo có **Chờ:** đúng part → không P6');
  const dep = table(['Part', 'Repo', 'Phụ thuộc', 'Song song', 'Trạng thái'], [['01-a', 'api', '—', '—', 'chưa làm'], ['02-b', 'web', '01-a', '—', 'chưa làm']]);
  ok(codes(dep, ifaces).length === 0, 'AC2.1: khác Repo có Phụ thuộc part sản xuất → không P6');
  const shared = { '01-a': plan(['README.md']) };
  ok(codes(withRepo([['01-a', 'api', 'A']]), shared).join() === 'P2', 'AC3.1: P2 file chung vẫn báo ở part có Repo');
}
