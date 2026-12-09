#!/usr/bin/env node
// Test cho structure-tool.mjs (shared asset plugins/backend/templates/structure): kiểm structure.json, xuất Markdown,
// ghi khối giữa marker, kiểm scan.md và mapping.md, render trang HTML, thao tác cây. Fixture là chuỗi/thư mục tạm.
// Chạy: node test/structure-tool.test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(ROOT, 'plugins', 'backend', 'templates', 'structure', 'structure-tool.mjs');
let pass = 0;
const fails = [];
const ok = (c, m) => { if (c) pass++; else fails.push(m); };

let t;
try {
  t = await import(pathToFileURL(SCRIPT).href);
} catch (e) {
  console.error(`FAIL: không nạp được ${SCRIPT}: ${e.message}`);
  process.exit(1);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'structure-tool-'));
const cli = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
const wr = (name, text) => { const p = path.join(tmp, name); fs.writeFileSync(p, text); return p; };

const good = () => ({
  version: 1,
  stack: 'java',
  arch: 'onion-ddd',
  basePackage: 'com.acme.billing',
  tree: [
    { name: 'domain', role: 'Mô hình nghiệp vụ', children: [{ name: 'model', role: 'Aggregate' }] },
    { name: 'application', role: 'Use case' },
    { name: 'infrastructure', role: 'Adapter' },
  ],
});
const withNode = (name) => { const s = good(); s.tree[1].children = [{ name, role: 'x' }]; return s; };

try {
  // AC4.4 check-structure chấp nhận JSON hợp lệ
  ok(t.checkStructure(good()).errors.length === 0, 'AC4.4 check-structure chấp nhận JSON hợp lệ');
  ok(cli('check-structure', wr('good.json', JSON.stringify(good()))).status === 0, 'AC4.4 lệnh check-structure exit 0 với JSON hợp lệ');

  // AC4.4 check-structure từ chối tên node nguy hiểm (tham số hoá)
  for (const bad of ['..', '.', 'a/b', 'a\\b', 'a b', 'tên', '']) {
    ok(t.checkStructure(withNode(bad)).errors.length > 0, `AC4.4 check-structure từ chối tên node ${JSON.stringify(bad)}`);
  }
  let deep = { name: 'n0', role: 'x' };
  const root = deep;
  for (let i = 1; i <= 8; i++) { const c = { name: `n${i}`, role: 'x' }; deep.children = [c]; deep = c; }
  const deepStruct = good(); deepStruct.tree = [root]; // độ sâu 9
  ok(t.checkStructure(deepStruct).errors.length > 0, 'AC4.4 check-structure từ chối độ sâu 9');
  const wide = good(); wide.tree = [{ name: 'domain', role: 'x', children: Array.from({ length: 501 }, (_, i) => ({ name: `p${i}`, role: 'x' })) }];
  ok(t.checkStructure(wide).errors.length > 0, 'AC4.4 check-structure từ chối quá 500 node');
  const badEnum = good(); badEnum.arch = 'spaghetti';
  ok(t.checkStructure(badEnum).errors.length > 0, 'AC4.4 check-structure từ chối arch ngoài tập');
  const badPkg = good(); badPkg.basePackage = 'Com..Acme';
  ok(t.checkStructure(badPkg).errors.length > 0, 'AC4.4 check-structure từ chối basePackage sai khuôn');
  ok(cli('check-structure', wr('bad.json', JSON.stringify(withNode('..')))).status === 1, 'AC4.4 lệnh check-structure exit 1 với tên node nguy hiểm');
  ok(cli('check-structure').status === 2, 'AC4.4 check-structure thiếu đối số exit 2');

  // Cảnh báo (không chặn) khi thiếu tầng gốc chuẩn của arch
  const noDomain = good(); noDomain.tree = noDomain.tree.filter((n) => n.name !== 'domain');
  const w = t.checkStructure(noDomain);
  ok(w.errors.length === 0 && w.warnings.some((x) => x.includes('domain')), 'check-structure cảnh báo (không chặn) khi thiếu tầng gốc chuẩn của arch');

  // AC4.4 chạy qua symlink/junction (cách cài mặc định) vẫn kiểm thật, không exit 0 im lặng
  const link = path.join(tmp, 'linked');
  let linked = true;
  try { fs.symlinkSync(path.dirname(SCRIPT), link, 'junction'); } catch { linked = false; }
  if (linked) {
    const viaLink = spawnSync(process.execPath, [path.join(link, 'structure-tool.mjs'), 'check-structure', wr('bad2.json', '{"version":1}')], { encoding: 'utf8' });
    ok(viaLink.status === 1, 'AC4.4 check-structure chạy qua junction/symlink vẫn exit 1 với JSON sai');
  }

  // AC4.3 toMarkdown chứa đường dẫn mọi node
  const md = t.toMarkdown(good());
  for (const p of ['domain/', 'domain/model/', 'application/', 'infrastructure/']) ok(md.includes(p), `AC4.3 toMarkdown chứa đường dẫn ${p}`);
  ok(md.includes('Aggregate'), 'AC4.3 toMarkdown chứa ghi chú vai trò');
  const mdCli = cli('markdown', wr('good2.json', JSON.stringify(good())));
  ok(mdCli.status === 0 && mdCli.stdout === md, 'AC4.3 lệnh markdown in đúng toMarkdown');

  // AC3.3 write-block idempotent
  const fx = path.join(tmp, 'CLAUDE.md');
  fs.writeFileSync(fx, '# Dự án\n\nNội dung cũ.\n');
  t.writeBlock(fx, 'structure', 'dòng một\ndòng hai');
  const once = fs.readFileSync(fx, 'utf8');
  t.writeBlock(fx, 'structure', 'dòng một\ndòng hai');
  ok(fs.readFileSync(fx, 'utf8') === once, 'AC3.3 write-block idempotent (chạy hai lần, file không đổi)');
  ok(once.startsWith('# Dự án\n\nNội dung cũ.\n') && once.includes('<!-- aip:structure begin -->') && once.includes('<!-- aip:structure end -->'), 'AC3.3 write-block thêm khối cuối file, giữ nguyên nội dung ngoài marker');
  t.writeBlock(fx, 'structure', 'đổi');
  const changed = fs.readFileSync(fx, 'utf8');
  ok(changed.includes('đổi') && !changed.includes('dòng hai') && changed.startsWith('# Dự án\n\nNội dung cũ.\n'), 'AC3.3 write-block thay nội dung trong marker, ngoài marker giữ nguyên');
  const fresh = path.join(tmp, 'sub', 'source-structure.md');
  t.writeBlock(fresh, 'structure', 'mới');
  ok(fs.existsSync(fresh) && fs.readFileSync(fresh, 'utf8').includes('mới'), 'AC3.3 write-block tạo file chưa tồn tại');
  const broken = wr('broken.md', 'a\n<!-- aip:structure begin -->\nb\n');
  ok(!fs.readFileSync(broken, 'utf8').includes('end') && (() => { try { t.writeBlock(broken, 'structure', 'x'); return false; } catch { return true; } })(), 'AC3.3 write-block từ chối marker hỏng (thiếu end)');
  const src = wr('block.txt', 'từ file');
  const target = path.join(tmp, 'cli-target.md');
  ok(cli('write-block', target, '--block', 'structure', '--from', src).status === 0 && fs.readFileSync(target, 'utf8').includes('từ file'), 'AC3.3 lệnh write-block exit 0 và ghi khối');
  ok(cli('write-block', target, '--block', 'structure', '--from', wr('long.txt', '1\n2\n3\n4\n5\n6\n7\n8\n9\n'), '--max-lines', '8').status === 1, 'AC3.3 write-block --max-lines từ chối khối vượt giới hạn');

  const noValue = path.join(tmp, 'no-value.md');
  ok(cli('write-block', noValue, '--block', 'structure', '--from', wr('long2.txt', '1\n2\n3\n4\n5\n6\n7\n8\n9\n'), '--max-lines').status === 2 && !fs.existsSync(noValue), 'AC3.3 write-block --max-lines thiếu giá trị exit 2, không ghi file');
  ok((() => { try { t.writeBlock(path.join(tmp, 'marker.md'), 'structure', 'x\n<!-- aip:structure end -->'); return false; } catch { return true; } })() && !fs.existsSync(path.join(tmp, 'marker.md')), 'write-block từ chối nội dung chứa marker aip, không ghi file');
  ok(['constructor', '__proto__', 'toString'].every((k) => !cli('check-structure', wr('proto.json', JSON.stringify({ ...good(), arch: k }))).stderr.includes('TypeError')), 'check-structure: arch là khoá prototype báo lỗi bình thường, không văng TypeError');

  // AC1.2 check-scan
  const proj = path.join(tmp, 'proj');
  fs.mkdirSync(path.join(proj, 'src', 'billing'), { recursive: true });
  fs.writeFileSync(path.join(proj, 'src', 'billing', 'routes.py'), '');
  const H2 = ['Tóm tắt', 'Module và package', 'Tầng và chiều phụ thuộc', 'Framework và thư viện chính', 'Điểm vào', 'Test', 'Điểm không chắc'];
  const scan = ({ mode = 'mode: existing', h2 = H2, extra = '' } = {}) => [mode, '', ...h2.flatMap((h) => [`## ${h}`, `nội dung ${extra}`, ''])].join('\n');
  const scanFile = (text) => wr('scan.md', text);
  ok(t.checkScan(scan({ extra: '`src/billing/routes.py` và `routes.py`' }), proj).errors.length === 0, 'AC1.2 check-scan chấp nhận scan hợp lệ (tên file trần không bị kiểm)');
  ok(cli('check-scan', scanFile(scan({ extra: '`src/billing/`' })), '--root', proj).status === 0, 'AC1.2 lệnh check-scan exit 0 với scan hợp lệ');
  ok(cli('check-scan', scanFile(scan({ extra: '`src/billing/routes.py:12` và `src/billing/routes.py:12-15`' })), '--root', proj).status === 0, 'AC1.2 check-scan chấp nhận hậu tố :dòng sau đường dẫn có thật (khuôn yêu cầu file:dòng)');
  ok(cli('check-scan', scanFile(scan({ extra: '`src/ghost/Nothing.java:12`' })), '--root', proj).status === 1, 'AC1.2 check-scan vẫn báo đường dẫn giả khi có hậu tố :dòng');
  ok(cli('check-scan', scanFile(scan({ mode: 'mode: greenfield' })), '--root', proj).status === 0, 'AC1.2 check-scan chấp nhận mode: greenfield');
  ok(cli('check-scan', scanFile(scan({ h2: H2.filter((h) => h !== 'Test') })), '--root', proj).status === 1, 'AC1.2 check-scan thiếu H2 exit 1');
  ok(cli('check-scan', scanFile(scan({ h2: [...H2.slice(1), H2[0]] })), '--root', proj).status === 1, 'AC1.2 check-scan sai thứ tự H2 exit 1');
  ok(cli('check-scan', scanFile(scan({ mode: 'mode: maybe' })), '--root', proj).status === 1, 'AC1.2 check-scan mode ngoài existing|greenfield exit 1');
  const ghost = cli('check-scan', scanFile(scan({ extra: '`src/ghost/Nothing.java`' })), '--root', proj);
  ok(ghost.status === 1 && ghost.stderr.includes('src/ghost/Nothing.java'), 'AC1.2 check-scan đường dẫn giả exit 1 và nêu đường dẫn');
  ok(cli('check-scan', scanFile(scan({ extra: '`../outside/x.py`' })), '--root', proj).status === 1, 'AC1.2 check-scan đường dẫn trỏ ra ngoài root exit 1');
  ok(cli('check-scan', scanFile(`${scan()}\n${'x\n'.repeat(150)}`), '--root', proj).status === 1, 'AC1.2 check-scan vượt 150 dòng exit 1');
  ok(cli('check-scan', scanFile(scan()), '--root', proj).status === 0 && cli('check-scan', scanFile(scan())).status === 2, 'AC1.2 check-scan thiếu --root exit 2');

  // AC2.2 check-mapping
  const HEAD = '| Cũ | Mới | Hành động (a/b/c) | Lô | Test khoá | Trạng thái |';
  const SEP = '|---|---|---|---|---|---|';
  const row = (i, lot = 1, action = 'a') => `| \`src/old/P${i}\` | \`src/billing/P${i}\` | ${action} | ${lot} | \`P${i}Test\` | chưa |`;
  const mapping = (rows, head = HEAD) => ['# Bảng ánh xạ', '', head, SEP, ...rows, ''].join('\n');
  const mapFile = (text) => wr('mapping.md', text);
  ok(t.checkMapping(mapping([row(1), row(2, 2, 'b'), row(3, 2, 'c')])).errors.length === 0, 'AC2.2 check-mapping chấp nhận bảng hợp lệ');
  ok(cli('check-mapping', mapFile(mapping([row(1)]))).status === 0, 'AC2.2 lệnh check-mapping exit 0 với bảng hợp lệ');
  ok(cli('check-mapping', mapFile(mapping(Array.from({ length: 15 }, (_, i) => row(i))))).status === 0, 'AC2.2 check-mapping chấp nhận lô đúng 15 hàng');
  ok(cli('check-mapping', mapFile(mapping([row(1)], '| Cũ | Mới | Hành động (a/b/c) | Lô | Trạng thái |'))).status === 1, 'AC2.2 check-mapping thiếu cột exit 1');
  ok(cli('check-mapping', mapFile(mapping([row(1, 1, 'd')]))).status === 1, 'AC2.2 check-mapping hành động ngoài a|b|c exit 1');
  ok(cli('check-mapping', mapFile(mapping(Array.from({ length: 16 }, (_, i) => row(i))))).status === 1, 'AC2.2 check-mapping lô 16 hàng exit 1');
  ok(cli('check-mapping', mapFile(mapping([...Array.from({ length: 15 }, (_, i) => row(i, 1)), ...Array.from({ length: 15 }, (_, i) => row(100 + i, 2))]))).status === 0, 'AC2.2 check-mapping tính hạn mức theo từng lô, không theo tổng');
  const twoBlocks = (a, b) => `${mapping(a)}\n## Lô kế\n\n${HEAD}\n${SEP}\n${b.join('\n')}\n`;
  ok(cli('check-mapping', mapFile(twoBlocks(Array.from({ length: 10 }, (_, i) => row(i)), Array.from({ length: 10 }, (_, i) => row(50 + i))))).status === 1, 'AC2.2 check-mapping gộp lô qua nhiều bảng: 20 hàng cùng lô exit 1');
  ok(cli('check-mapping', mapFile(twoBlocks([row(1)], [row(2, 2, 'x')]))).status === 1, 'AC2.2 check-mapping kiểm hành động ở bảng thứ hai');
  ok(cli('check-mapping', mapFile(twoBlocks([row(1, 1)], [row(2, 2)]))).status === 0, 'AC2.2 check-mapping chấp nhận hai bảng hợp lệ khác lô');
  ok(cli('check-mapping', mapFile('không có bảng nào')).status === 1, 'AC2.2 check-mapping không có bảng exit 1');
  ok(cli('check-mapping').status === 2, 'AC2.2 check-mapping thiếu đối số exit 2');

  // AC4.1 render trang HTML tự chứa
  const risky = good();
  risky.tree[0].role = 'ghi chú có </script><script>alert(1)</script> và <b>thẻ</b> & "nháy"';
  const outHtml = path.join(tmp, 'p', '.aip', 'structure', 'editor.html');
  const rendered = cli('render', wr('risky.json', JSON.stringify(risky)), '--out', outHtml);
  ok(rendered.status === 0 && fs.existsSync(outHtml), 'AC4.1 lệnh render exit 0 và ghi file');
  const html = fs.existsSync(outHtml) ? fs.readFileSync(outHtml, 'utf8') : '';
  ok(!/(src|href)\s*=\s*["']?https?:\/\//i.test(html), 'AC4.1 render không có http(s):// trong src/href');
  for (const banned of ['<link', '@import', 'fetch(', 'XMLHttpRequest']) ok(!html.includes(banned), `AC4.1 render tự chứa: không có ${banned}`);
  ok(/<meta http-equiv="Content-Security-Policy"[^>]*default-src 'none'/.test(html), 'AC4.1 render có CSP default-src none');
  const dataTag = html.match(/<script type="application\/json" id="aip-structure">([\s\S]*?)<\/script>/);
  ok(!!dataTag && !dataTag[1].includes('<'), 'AC4.1 render thoát < trong thẻ dữ liệu JSON');
  ok(!!dataTag && JSON.stringify(JSON.parse(dataTag[1])) === JSON.stringify(risky), 'AC4.1 render giữ nguyên dữ liệu khi ghi chú chứa </script>');
  ok((html.match(/<\/script>/g) || []).length === 2, 'AC4.1 render: ghi chú chứa </script> không tạo thẻ script thừa (đúng 2 thẻ: dữ liệu và mã)');
  ok(!html.includes('innerHTML'), 'AC4.1 render: mã trang không dùng innerHTML (tên node qua textContent)');
  ok(fs.readFileSync(path.join(tmp, 'p', '.aip', '.gitignore'), 'utf8').trim() === '*', 'AC4.1 render tạo .aip/.gitignore nội dung *');
  fs.writeFileSync(path.join(tmp, 'p', '.aip', '.gitignore'), 'giữ\n');
  ok(cli('render', wr('good3.json', JSON.stringify(good())), '--out', outHtml).status === 0 && fs.readFileSync(path.join(tmp, 'p', '.aip', '.gitignore'), 'utf8') === 'giữ\n', 'AC4.1 render không ghi đè .aip/.gitignore đã có');
  ok(cli('render', wr('bad3.json', JSON.stringify(withNode('..'))), '--out', path.join(tmp, 'never.html')).status === 1 && !fs.existsSync(path.join(tmp, 'never.html')), 'AC4.1 render từ chối structure.json sai và không ghi file');
  ok(cli('render', wr('good4.json', JSON.stringify(good()))).status === 2, 'AC4.1 render thiếu --out exit 2');

  // AC4.2 hàm thuần của trang, nạp bằng node:vm từ chính HTML do render sinh
  const pageOut = path.join(tmp, 'page.html');
  cli('render', wr('page.json', JSON.stringify(good())), '--out', pageOut);
  const pageHtml = fs.readFileSync(pageOut, 'utf8');
  const fnSrc = (pageHtml.match(/\/\* aip:page-functions begin \*\/([\s\S]*?)\/\* aip:page-functions end \*\//) || [])[1] || '';
  const P = vm.runInNewContext(`${fnSrc}\n;({ addNode, renameNode, removeNode, setRole, toJson, fromJson, toMarkdown, checkStructure })`);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const pathsOf = (s) => { const out = []; const w = (ns, pre) => ns.forEach((n) => { out.push(pre + n.name); if (n.children) w(n.children, `${pre}${n.name}/`); }); w(s.tree, ''); return out; };
  ok(typeof P.addNode === 'function' && typeof P.fromJson === 'function', 'AC4.2 trang nhúng đủ hàm thao tác cây');
  const before = JSON.stringify(good());
  const added = P.addNode(good(), ['domain', 'model'], 'order');
  ok(pathsOf(added).includes('domain/model/order'), 'AC4.2 addNode thêm con đúng đường dẫn');
  ok(pathsOf(P.addNode(good(), [], 'common')).includes('common'), 'AC4.2 addNode với đường dẫn cha rỗng thêm vào gốc');
  const input = good(); P.addNode(input, ['domain'], 'x');
  ok(JSON.stringify(input) === before, 'AC4.2 các hàm thao tác không sửa cấu trúc đầu vào');
  let threw = false; try { P.addNode(good(), ['ghost'], 'x'); } catch { threw = true; }
  ok(threw, 'AC4.2 addNode báo lỗi khi đường dẫn cha không tồn tại');
  const renamed = P.renameNode(good(), ['domain'], 'core');
  ok(pathsOf(renamed).includes('core/model') && !pathsOf(renamed).includes('domain'), 'AC4.2 renameNode giữ cây con');
  ok(P.checkStructure(P.renameNode(good(), ['application'], 'domain')).errors.some((e) => e.includes('trùng')), 'AC4.2 đổi tên trùng anh em bị checkStructure của trang báo');
  const removed = P.removeNode(good(), ['domain']);
  ok(!pathsOf(removed).some((p) => p.startsWith('domain')) && pathsOf(removed).includes('application'), 'AC4.2 removeNode xoá kèm cây con');
  ok(P.setRole(good(), ['application'], 'Mới').tree[1].role === 'Mới' && !('role' in P.setRole(good(), ['application'], '').tree[1]), 'AC4.2 setRole đặt và xoá ghi chú vai trò');
  ok(same(P.fromJson(P.toJson(good())), good()), 'AC4.2 fromJson(toJson(x)) bằng x');
  let badJson = false; try { P.fromJson('{không phải json'); } catch { badJson = true; }
  ok(badJson, 'AC4.2 fromJson báo lỗi với JSON hỏng');
  ok(P.toMarkdown(good()) === cli('markdown', wr('md.json', JSON.stringify(good()))).stdout, 'AC4.2 toMarkdown của trang bằng lệnh markdown');
  ok(pathsOf(good()).every((p) => P.toMarkdown(good()).includes(`\`${p}/\``)), 'AC4.2 toMarkdown chứa đường dẫn của mọi node');
  const unwired = [...pageHtml.matchAll(/<button id="(btn-[a-z-]+)"/g)].map((m) => m[1]).filter((id) => !pageHtml.includes(`getElementById('${id}')`));
  ok(unwired.length === 0, `AC4.2 mọi nút của trang đều có xử lý (thiếu: ${unwired.join(', ')})`);

  // AC2.3 check-structure kiểm khoá optional holds (node) và limits (gốc)
  const withHolds = (holds) => { const s = good(); s.tree[1].holds = holds; return s; };
  const withLimits = (limits) => ({ ...good(), limits });
  ok(t.checkStructure(withHolds(['mapper', 'entity'])).errors.length === 0 && t.checkStructure(good()).errors.length === 0, 'AC2.3 check-structure chấp nhận holds hợp lệ và vắng mặt holds');
  ok(cli('check-structure', wr('holds-ok.json', JSON.stringify(withHolds(['dto'])))).status === 0, 'AC2.3 lệnh check-structure exit 0 với holds hợp lệ');
  ok(t.HOLDS_KINDS.every((k) => t.checkStructure(withHolds([k])).errors.length === 0) && t.HOLDS_KINDS.length === 5, 'AC2.3 HOLDS_KINDS khớp tập loại mà checkStructure (bản nhúng trang) chấp nhận');
  for (const bad of ['mapper', [1], ['service'], [['mapper']], {}, null]) {
    const r = cli('check-structure', wr('holds-bad.json', JSON.stringify(withHolds(bad))));
    ok(t.checkStructure(withHolds(bad)).errors.length > 0 && r.status === 1 && r.stderr.includes('application/'), `AC2.3 check-structure từ chối holds ${JSON.stringify(bad)} và nêu node`);
  }
  ok(t.checkStructure(withLimits({ maxFilesPerPackage: 5 })).errors.length === 0 && t.checkStructure(withLimits({})).errors.length === 0, 'AC2.3 check-structure chấp nhận limits hợp lệ');
  for (const bad of [0, -1, '2', 1.5, null]) ok(t.checkStructure(withLimits({ maxFilesPerPackage: bad })).errors.length > 0, `AC2.3 check-structure từ chối limits.maxFilesPerPackage ${JSON.stringify(bad)}`);
  for (const bad of [[], 'x', null]) ok(t.checkStructure(withLimits(bad)).errors.length > 0, `AC2.3 check-structure từ chối limits không phải object ${JSON.stringify(bad)}`);

  // AC2.2 hai khoá holds và limits sống sót qua trang editor
  const rich = good(); rich.limits = { maxFilesPerPackage: 20 }; rich.tree[0].children[0].holds = ['entity'];
  const richTag = t.renderEditor(rich).match(/<script type="application\/json" id="aip-structure">([\s\S]*?)<\/script>/);
  ok(!!richTag && same(JSON.parse(richTag[1]), rich), 'AC2.2 renderEditor giữ holds và limits trong dữ liệu trang');
  ok(same(P.fromJson(P.toJson(rich)), rich), 'AC2.2 fromJson(toJson(x)) giữ holds và limits');
  const richAdded = P.addNode(rich, ['application'], 'port');
  ok(same(richAdded.limits, rich.limits) && same(richAdded.tree[0].children[0].holds, ['entity']), 'AC2.2 addNode giữ holds và limits');
  const richRenamed = P.renameNode(rich, ['domain', 'model'], 'aggregate');
  ok(same(richRenamed.limits, rich.limits) && same(richRenamed.tree[0].children[0].holds, ['entity']), 'AC2.2 renameNode giữ holds và limits');

  // AC2.1 check-placement: PL1 (package chưa khai) và tìm thư mục nguồn; mỗi ca dựng một project tạm
  let projSeq = 0;
  const mkProj = (files) => {
    const dir = path.join(tmp, `pl${projSeq++}`);
    for (const f of files) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), ''); }
    fs.mkdirSync(dir, { recursive: true });
    return dir;
  };
  const JB = 'src/main/java/com/acme/billing';
  const place = (structure, files, extra = []) => {
    const dir = mkProj(files);
    return { dir, ...cli('check-placement', wr(`pl-${projSeq}.json`, JSON.stringify(structure)), '--root', dir, ...extra) };
  };
  const pyStructure = () => ({ ...good(), stack: 'python', basePackage: 'billing' });
  const modStructure = () => ({ ...good(), tree: [{ name: 'billing-core', kind: 'module', children: good().tree }] });
  // [mô tả, structure, file trong project, cờ thêm, exit mong đợi, chuỗi phải có trong stderr]
  const PL1 = [
    ['AC2.1a file ở package đã khai', good(), [`${JB}/domain/model/Invoice.java`], [], 0, ''],
    ['AC2.1b file ở thư mục chưa khai', good(), [`${JB}/domain/order/Order.java`], [], 1, 'domain/order/Order.java'],
    ['AC2.1b thư mục chưa khai ở tầng gốc', good(), [`${JB}/web/InvoiceController.java`], [], 1, 'web/InvoiceController.java'],
    ['AC2.1i file ở gốc package, package-info.java', good(), [`${JB}/Application.java`, `${JB}/domain/package-info.java`], [], 0, ''],
    ['AC2.1i target, build, generated-sources, node_modules, .git, src/test không bị quét', good(),
      ['target/generated-sources/annotations/com/acme/billing/bogus/A.java', 'build/classes/com/acme/billing/bogus/B.java', `node_modules/x/${JB}/bogus/N.java`, `.git/${JB}/bogus/G.java`, 'src/test/java/com/acme/billing/bogus/CTest.java', `${JB}/domain/model/Invoice.java`], [], 0, ''],
    ['AC2.1 --src chỉ thư mục package gốc, file hợp lệ', good(), [`${JB}/domain/model/Invoice.java`], ['--src', JB], 0, ''],
    ['AC2.1b --src chỉ thư mục package gốc, file ở thư mục chưa khai', good(), [`${JB}/web/C.java`], ['--src', JB], 1, 'web/C.java'],
    ['AC2.1 nhiều module Maven song song, kind module', modStructure(), [`billing-core/${JB}/domain/model/Invoice.java`, `billing-core/${JB}/application/UseCase.java`], [], 0, ''],
    ['AC2.1b nhiều module: thư mục chưa khai trong module', modStructure(), [`billing-core/${JB}/web/C.java`], [], 1, 'billing-core/src/main/java/com/acme/billing/web/C.java'],
    ['AC2.1i thư mục ẩn (bản sao worktree) không bị dò thư mục nguồn', good(), [`.claude/worktrees/x/${JB}/undeclared/Foo.java`, `.claude/worktrees/x/billing-core/${JB}/undeclared/Bar.java`, `${JB}/domain/model/Invoice.java`], [], 0, ''],
    ['AC2.1 thư mục target/build trong package gốc không bị quét', good(), [`${JB}/domain/target/B.java`, `${JB}/domain/build/C.java`, `${JB}/domain/model/Invoice.java`], [], 0, ''],
    ['AC2.1 --src trong module Maven vẫn khớp node kind module', modStructure(), [`billing-core/${JB}/domain/model/Invoice.java`], ['--src', `billing-core/${JB}`], 0, ''],
    ['AC2.1b --src trong module Maven: thư mục chưa khai vẫn bị báo', modStructure(), [`billing-core/${JB}/web/C.java`], ['--src', `billing-core/${JB}`], 1, 'web/C.java'],
    ['AC2.1 project một module ở gốc, cây bọc trong node module', modStructure(), [`${JB}/domain/model/Invoice.java`], [], 0, ''],
    ['AC2.1b cây có node module: tầng khai ở gốc không cứu thư mục chưa khai trong module', { ...good(), tree: [{ name: 'domain' }, { name: 'm1', kind: 'module', children: [{ name: 'web' }] }] }, [`m1/${JB}/domain/A.java`], [], 1, 'm1/src/main/java/com/acme/billing/domain/A.java'],
    ['AC2.1i Python tests/ không bị quét', pyStructure(), ['src/billing/tests/test_a.py', 'src/billing/domain/test/test_b.py', 'src/billing/domain/model/x.py'], [], 0, ''],
    ['AC2.1 Python basePackage nhiều đoạn dùng đường dẫn đầy đủ', { ...pyStructure(), basePackage: 'acme.billing' }, ['src/acme/billing/domain/model/x.py'], [], 0, ''],
    ['AC2.1 Python <root>/<basePackage>', pyStructure(), ['billing/domain/model/x.py'], [], 0, ''],
    ['AC2.1 Python <root>/src/<basePackage>', pyStructure(), ['src/billing/domain/model/x.py'], [], 0, ''],
    ['AC2.1b Python thư mục chưa khai', pyStructure(), ['src/billing/web/x.py'], [], 1, 'src/billing/web/x.py'],
    ['AC2.1i Python __init__.py, __main__.py, __pycache__', pyStructure(), ['src/billing/__init__.py', 'src/billing/__main__.py', 'src/billing/domain/__init__.py', 'src/billing/domain/__pycache__/x.py', 'src/billing/domain/model/x.py'], [], 0, ''],
  ];
  for (const [name, st, files, extra, code, needle] of PL1) {
    const r = place(st, files, extra);
    ok(r.status === code && r.stderr.includes(needle), `${name} (exit ${r.status}, mong đợi ${code})`);
  }
  // AC2.1 PL2 (holds) và PL3 (limits)
  const patchNode = (st, nodePath, extra) => {
    const s = JSON.parse(JSON.stringify(st));
    let nodes = s.tree; let n;
    for (const name of nodePath) { n = nodes.find((x) => x.name === name); nodes = n.children; }
    Object.assign(n, extra);
    return s;
  };
  const JM = `${JB}/domain/model`;
  const PL2 = [
    ['AC2.1c InvoiceMapper.java dưới node holds entity', patchNode(good(), ['domain', 'model'], { holds: ['entity'] }), [`${JM}/InvoiceMapper.java`], 1, `${JM}/InvoiceMapper.java`],
    ['AC2.1c InvoiceMapperImpl.java cũng là mapper', patchNode(good(), ['domain', 'model'], { holds: ['entity'] }), [`${JM}/InvoiceMapperImpl.java`], 1, 'mapper'],
    ['AC2.1d cùng file dưới node không có holds', good(), [`${JM}/InvoiceMapper.java`], 0, ''],
    ['AC2.1 file đúng loại trong holds', patchNode(good(), ['domain', 'model'], { holds: ['entity', 'mapper'] }), [`${JM}/InvoiceMapper.java`, `${JM}/InvoiceEntity.java`], 0, ''],
    ['AC2.1 hậu tố ngoài bảng không kiểm', patchNode(good(), ['domain', 'model'], { holds: ['entity'] }), [`${JM}/InvoiceService.java`, `${JM}/Invoice.java`], 0, ''],
    ['AC2.1 OrderController.java dưới holds entity ánh xạ loại controller', patchNode(good(), ['domain', 'model'], { holds: ['entity'] }), [`${JM}/OrderController.java`], 1, 'controller'],
    ['AC2.1 Repository dưới holds entity', patchNode(good(), ['domain', 'model'], { holds: ['entity'] }), [`${JM}/OrderRepository.java`], 1, 'repository'],
    ['AC2.1 Request dưới holds entity', patchNode(good(), ['domain', 'model'], { holds: ['entity'] }), [`${JM}/OrderRequest.java`], 1, 'dto'],
    ['AC2.1 Response dưới holds entity', patchNode(good(), ['domain', 'model'], { holds: ['entity'] }), [`${JM}/OrderResponse.java`], 1, 'dto'],
    ['AC2.1 Dto dưới holds entity', patchNode(good(), ['domain', 'model'], { holds: ['entity'] }), [`${JM}/OrderDto.java`], 1, 'dto'],
    ['AC2.1 holds rỗng: mọi file có hậu tố trong bảng bị báo', patchNode(good(), ['domain', 'model'], { holds: [] }), [`${JM}/InvoiceEntity.java`], 1, 'entity'],
    ['AC2.1h Python router.py dưới holds mapper', patchNode(pyStructure(), ['domain', 'model'], { holds: ['mapper'] }), ['src/billing/domain/model/router.py'], 1, 'router.py'],
    ['AC2.1h Python router.py dưới holds controller, mapper', patchNode(pyStructure(), ['domain', 'model'], { holds: ['controller', 'mapper'] }), ['src/billing/domain/model/router.py', 'src/billing/domain/model/mapper.py'], 0, ''],
    ['AC2.1 PL2 dùng node sâu nhất khớp thư mục (cha có holds, con không)', patchNode(good(), ['domain'], { holds: ['entity'] }), [`${JM}/InvoiceMapper.java`], 0, ''],
  ];
  for (const [name, st, files, code, needle] of PL2) {
    const r = place(st, files);
    ok(r.status === code && r.stderr.includes(needle), `${name} (exit ${r.status}, mong đợi ${code})`);
  }
  const lim = (n) => ({ ...good(), limits: { maxFilesPerPackage: n } });
  const threeFiles = [`${JM}/A.java`, `${JM}/B.java`, `${JM}/C.java`];
  const over = place(lim(2), threeFiles);
  ok(over.status === 0 && over.stderr.includes('CẢNH BÁO') && over.stderr.includes('calc: 3 - 2 = 1') && over.stderr.includes('domain/model'), 'AC2.1f limits 2 với 3 file: exit 0 kèm CẢNH BÁO nêu số file vượt');
  ok(!place(lim(3), threeFiles).stderr.includes('CẢNH BÁO') && !place(good(), threeFiles).stderr.includes('CẢNH BÁO'), 'AC2.1f đủ giới hạn hoặc không khai limits: không cảnh báo');
  ok(!place(lim(2), [`${JM}/A.java`, `${JM}/B.java`, `${JM}/package-info.java`, `${JM}/sub/C.java`]).stderr.includes('CẢNH BÁO'), 'AC2.1f package-info và file ở thư mục con không tính vào số file của package');

  // AC2.1e, AC3.2 --since và PL4: kho git tạm
  const git = (dir, ...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd: dir, encoding: 'utf8' });
  const put = (dir, f, text = '') => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), text); };
  const SJ = 'project-knowledge/structure.json';
  const withRoles = (s) => { const c = JSON.parse(JSON.stringify(s)); const w = (ns) => ns.forEach((n) => { n.role ??= 'vai trò'; if (n.children) w(n.children); }); w(c.tree); return c; };
  const mkRepo = (files, structure) => {
    const dir = path.join(tmp, `repo${projSeq++}`);
    fs.mkdirSync(dir, { recursive: true });
    git(dir, 'init', '-q');
    for (const f of files) put(dir, f);
    if (structure) put(dir, SJ, JSON.stringify(structure));
    git(dir, 'add', '-A');
    git(dir, 'commit', '-q', '-m', 'base');
    return { dir, base: git(dir, 'rev-parse', 'HEAD').stdout.trim() };
  };
  const since = (dir, base, structure, ...extra) => { put(dir, SJ, JSON.stringify(structure)); return cli('check-placement', path.join(dir, SJ), '--root', dir, '--since', base, ...extra); };
  const OLD = `${JB}/web/Old.java`;
  const sinceBase = withRoles(good());
  { // file cũ vi phạm giữ nguyên, file mới hợp lệ → 0; không --since → kiểm cả cây → 1
    const { dir, base } = mkRepo([OLD, `${JB}/domain/model/Invoice.java`], sinceBase);
    put(dir, `${JB}/domain/model/New.java`);
    ok(since(dir, base, sinceBase).status === 0, 'AC2.1e --since: file cũ vi phạm giữ nguyên, file mới hợp lệ → exit 0');
    ok(cli('check-placement', path.join(dir, SJ), '--root', dir).status === 1, 'AC2.1e không --since: kiểm cả cây, file cũ vi phạm → exit 1');
    put(dir, OLD, 'đã sửa');
    ok(since(dir, base, sinceBase).status === 0, 'AC2.1e --since: file cũ vi phạm bị sửa (không thêm, không đổi tên) vẫn không bị kiểm');
  }
  { // file mới vi phạm: đã commit, đã add chưa commit, chưa track
    for (const [mode, name] of [['commit', 'đã commit'], ['add', 'đã add chưa commit'], ['untracked', 'chưa track']]) {
      const { dir, base } = mkRepo([OLD], sinceBase);
      put(dir, `${JB}/web/New.java`);
      if (mode !== 'untracked') git(dir, 'add', '-A');
      if (mode === 'commit') git(dir, 'commit', '-q', '-m', 'new');
      const r = since(dir, base, sinceBase);
      ok(r.status === 1 && r.stderr.includes('web/New.java') && !r.stderr.includes('web/Old.java'), `AC2.1e --since: file mới vi phạm ${name} → exit 1, chỉ nêu file mới`);
    }
    const { dir, base } = mkRepo([`${JB}/domain/model/Invoice.java`], sinceBase);
    fs.mkdirSync(path.join(dir, JB, 'web'), { recursive: true });
    git(dir, 'mv', `${JB}/domain/model/Invoice.java`, `${JB}/web/Invoice.java`);
    ok(since(dir, base, sinceBase).status === 1, 'AC2.1e --since: file đổi tên sang thư mục chưa khai → exit 1');
  }
  { // PL4: node mới thiếu role
    const noRole = (n) => ({ ...sinceBase, tree: [...sinceBase.tree, { name: 'order', ...(n ? { role: n } : {}) }] });
    const files = [`${JB}/domain/model/Invoice.java`];
    const run = (st, mk = () => mkRepo(files, sinceBase), newFile = `${JB}/order/Order.java`) => { const { dir, base } = mk(); put(dir, newFile); return since(dir, base, st); };
    const withRole = run(noRole('Đơn hàng'));
    ok(withRole.status === 0 && !withRole.stderr.includes('CẢNH BÁO'), 'AC3.2 node mới có role → exit 0, không cảnh báo PL4');
    const missing = run(noRole(''));
    ok(missing.status === 0 && missing.stderr.includes('CẢNH BÁO') && missing.stderr.includes('order'), 'AC3.2 node mới thiếu role → exit 0 kèm CẢNH BÁO nêu node');
    const oldBare = withRoles(good()); delete oldBare.tree[2].role;
    const keep = run(oldBare, () => mkRepo(files, oldBare), `${JB}/infrastructure/Adapter.java`);
    ok(keep.status === 0 && !keep.stderr.includes('CẢNH BÁO'), 'AC3.2 node cũ thiếu role → không cảnh báo');
    const noOld = run(noRole(''), () => mkRepo(files, null));
    ok(noOld.status === 0 && !noOld.stderr.includes('CẢNH BÁO'), 'AC3.2 bản tại ref không có structure.json → bỏ PL4');
    const { dir } = mkRepo(files, sinceBase); put(dir, `${JB}/order/Order.java`); put(dir, SJ, JSON.stringify(noRole('')));
    const plain = cli('check-placement', path.join(dir, SJ), '--root', dir);
    ok(plain.status === 0 && !plain.stderr.includes('CẢNH BÁO'), 'AC3.2 không --since → không chạy PL4');
  }
  { // PL3 dưới --since chỉ cảnh báo package có file mới
    const st = { ...sinceBase, limits: { maxFilesPerPackage: 1 } };
    const { dir, base } = mkRepo([`${JB}/domain/model/A.java`, `${JB}/domain/model/B.java`, `${JB}/application/X.java`, `${JB}/application/Y.java`], st);
    put(dir, `${JB}/infrastructure/Z.java`);
    ok(!since(dir, base, st).stderr.includes('CẢNH BÁO'), 'AC2.1f --since: package quá giới hạn nhưng không có file mới → không cảnh báo');
    put(dir, `${JB}/application/W.java`);
    ok(since(dir, base, st).stderr.includes('application'), 'AC2.1f --since: package quá giới hạn có file mới → cảnh báo');
  }
  { // ref trùng tên file ở gốc repo: có `--` thì git không báo mơ hồ
    const { dir } = mkRepo([`${JB}/domain/model/A.java`], sinceBase);
    put(dir, 'HEAD');
    put(dir, `${JB}/web/New.java`);
    const r = since(dir, 'HEAD', sinceBase);
    ok(r.status === 1 && r.stderr.includes('web/New.java'), 'AC2.1e --since: ref trùng tên file ở gốc repo vẫn chạy bình thường');
  }
  { // structure.json tại ref sai hình dạng: bỏ PL4, không sập
    const bads = [{ ...sinceBase, tree: [{ name: 'domain', children: 'bad' }] }, { ...sinceBase, tree: [{ role: 'x' }] }, { ...sinceBase, tree: [null] }];
    for (const old of bads) {
      const { dir, base } = mkRepo([`${JB}/domain/model/A.java`], old);
      put(dir, `${JB}/order/Order.java`);
      const r = since(dir, base, { ...sinceBase, tree: [...sinceBase.tree, { name: 'order' }] });
      ok(r.status === 0 && !r.stderr.includes('CẢNH BÁO') && !r.stderr.includes('TypeError'), `AC3.2 structure.json tại ref sai hình dạng ${JSON.stringify(old.tree)} → bỏ PL4, exit 0`);
    }
  }
  { // thông báo lỗi git nêu error.code hoặc signal khi stderr rỗng
    const msg = (r) => (typeof t.gitFailure === 'function' ? t.gitFailure(r) : '');
    ok(msg({ error: { code: 'ENOBUFS' }, stderr: '' }).includes('ENOBUFS') && msg({ signal: 'SIGKILL', stderr: '' }).includes('SIGKILL') && msg({ stderr: ' boom \n' }) === 'boom', 'AC2.1 gitFailure nêu error.code, signal hoặc stderr');
  }
  { // lỗi git: exit 2, không nuốt lỗi
    const { dir } = mkRepo([`${JB}/domain/model/A.java`], sinceBase);
    const bad = since(dir, 'khong-co-ref-nay', sinceBase);
    ok(bad.status === 2 && bad.stderr.length > 0, 'AC2.1 --since với ref sai → exit 2 kèm lý do');
    const plain = path.join(tmp, `plain${projSeq++}`); put(plain, `${JB}/domain/model/A.java`); put(plain, SJ, JSON.stringify(sinceBase));
    ok(cli('check-placement', path.join(plain, SJ), '--root', plain, '--since', 'HEAD').status === 2, 'AC2.1 --since ngoài kho git → exit 2');
    ok(cli('check-placement', path.join(dir, SJ), '--root', dir, '--since').status === 2, 'AC2.1 --since thiếu giá trị → exit 2');
  }

  // AC2.1g thiếu đối số và không tìm thấy thư mục nguồn
  ok(cli('check-placement').status === 2, 'AC2.1g check-placement thiếu <structure.json> exit 2');
  ok(cli('check-placement', wr('pl-noroot.json', JSON.stringify(good()))).status === 2, 'AC2.1g check-placement thiếu --root exit 2');
  const noSrc = place(good(), ['README.md']);
  ok(noSrc.status === 2 && noSrc.stderr.includes('--src'), 'AC2.1g không tìm thấy thư mục nguồn exit 2 và gợi ý --src');
  ok(place(good(), [`${JB}/domain/Invoice.java`], ['--src', 'khong-co']).status === 2, 'AC2.1g --src trỏ thư mục không có exit 2');
  ok(place(good(), [`${JB}/domain/model/Invoice.java`], ['--src']).status === 2, 'AC2.1g --src thiếu giá trị exit 2');
  ok(cli('check-placement', wr('pl-bad.json', JSON.stringify({ version: 1 })), '--root', tmp).status === 1, 'AC2.1 check-placement từ chối structure.json sai');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

if (fails.length) {
  console.error(`FAIL (${fails.length}/${pass + fails.length}):`);
  for (const f of fails) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`PASS: ${pass} kiểm tra`);
