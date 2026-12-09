#!/usr/bin/env node
// Test cho structure-tool.mjs (shared asset plugins/backend/templates/structure): kiểm structure.json, xuất Markdown,
// ghi khối giữa marker, kiểm scan.md và mapping.md, render trang HTML, thao tác cây. Fixture là chuỗi/thư mục tạm.
// Chạy: node test/structure-tool.test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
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
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

if (fails.length) {
  console.error(`FAIL (${fails.length}/${pass + fails.length}):`);
  for (const f of fails) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`PASS: ${pass} kiểm tra`);
