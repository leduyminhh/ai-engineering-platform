#!/usr/bin/env node
// Test cho tập `arch` của structure-tool.mjs: hexagonal-cqrs, clean và alias tên cũ hexagonal-clean-cqrs.
// Tách khỏi structure-tool.test.mjs để hai nhánh sửa file test không xung đột.
// Chạy: node test/structure-arch.test.mjs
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

const t = await import(pathToFileURL(SCRIPT).href);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'structure-arch-'));
const cli = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

const make = (arch, layers) => ({
  version: 1,
  stack: 'java',
  arch,
  basePackage: 'com.acme.billing',
  tree: layers.map((name) => ({ name, role: 'x' })),
});
const CORE3 = ['domain', 'application', 'infrastructure'];
const CLEAN4 = ['entity', 'usecase', 'adapter', 'framework'];

try {
  // AC9.3 hai tên arch mới hợp lệ với tầng gốc chuẩn của chúng: không lỗi, không cảnh báo
  for (const [arch, layers] of [['hexagonal-cqrs', CORE3], ['clean', CLEAN4]]) {
    const r = t.checkStructure(make(arch, layers));
    ok(r.errors.length === 0 && r.warnings.length === 0, `AC9.3 ${arch} đủ tầng gốc: không lỗi, không cảnh báo (${JSON.stringify(r)})`);
  }

  // AC9.3 clean thiếu một tầng gốc chuẩn: chỉ cảnh báo, nêu đúng tầng thiếu
  for (const miss of CLEAN4) {
    const r = t.checkStructure(make('clean', CLEAN4.filter((l) => l !== miss)));
    ok(r.errors.length === 0 && r.warnings.some((w) => w.includes(`"${miss}"`)), `AC9.3 clean thiếu ${miss}: cảnh báo, không lỗi`);
  }

  // AC9.3 clean không đòi tầng của onion: domain/application/infrastructure không thay được entity/usecase/...
  ok(t.checkStructure(make('clean', CORE3)).warnings.length === CLEAN4.length, 'AC9.3 clean với tầng của onion thiếu cả bốn tầng chuẩn');

  // AC9.3 alias tên cũ: hợp lệ, có cảnh báo đổi tên, vẫn kiểm theo tầng của hexagonal-cqrs
  const alias = t.checkStructure(make('hexagonal-clean-cqrs', CORE3));
  ok(alias.errors.length === 0, 'AC9.3 hexagonal-clean-cqrs không lỗi');
  ok(alias.warnings.length === 1 && alias.warnings[0].includes('đã đổi tên thành hexagonal-cqrs'), `AC9.3 hexagonal-clean-cqrs có đúng một cảnh báo "đã đổi tên thành hexagonal-cqrs" (${JSON.stringify(alias.warnings)})`);
  const aliasMissing = t.checkStructure(make('hexagonal-clean-cqrs', ['domain', 'application']));
  ok(aliasMissing.warnings.some((w) => w.includes('"infrastructure"')), 'AC9.3 hexagonal-clean-cqrs thiếu tầng vẫn bị cảnh báo theo bộ tầng hexagonal-cqrs');

  // AC9.3 arch lạ vẫn là lỗi, kể cả tên gần giống
  for (const bad of ['hexagonal-clean', 'clean-cqrs', 'spaghetti', 'Clean', '', '__proto__', 'constructor', 'toString', ['hexagonal-clean-cqrs'], ['clean'], null, 5]) {
    ok(t.checkStructure(make(bad, CORE3)).errors.some((e) => e.startsWith('arch phải là')), `AC9.3 arch ${JSON.stringify(bad)} là lỗi`);
  }

  // AC9.3 lệnh check-structure: cảnh báo không làm lệnh thất bại, thông điệp đổi tên đến được người dùng
  const wr = (name, obj) => { const p = path.join(tmp, name); fs.writeFileSync(p, JSON.stringify(obj)); return p; };
  const cliAlias = cli('check-structure', wr('alias.json', make('hexagonal-clean-cqrs', CORE3)));
  ok(cliAlias.status === 0 && `${cliAlias.stdout}${cliAlias.stderr}`.includes('hexagonal-cqrs'), `AC9.3 check-structure alias exit 0 và nêu hexagonal-cqrs (exit ${cliAlias.status})`);
  ok(cli('check-structure', wr('clean.json', make('clean', CLEAN4))).status === 0, 'AC9.3 check-structure clean exit 0');
  ok(cli('check-structure', wr('bad.json', make('spaghetti', CORE3))).status === 1, 'AC9.3 check-structure arch lạ exit 1');

  // AC6.4 check-tests: chỉ đọc đường dẫn. proj dựng một project tạm từ danh sách đường dẫn file rỗng.
  let n = 0;
  const proj = (files) => {
    const dir = path.join(tmp, `proj${n++}`);
    for (const f of files) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), ''); }
    fs.mkdirSync(dir, { recursive: true });
    return dir;
  };
  const jt = 'src/test/java/com/acme/billing';
  const modTree = (arch, mods) => ({ ...make(arch, []), tree: mods.map(([name, pkg]) => ({ name, kind: 'module', children: [{ name: pkg, role: 'x' }] })) });
  const pyOf = (arch, layers) => ({ ...make(arch, layers), stack: 'python', basePackage: 'billing' });
  // Chạy check-tests trên structure + project; trả { code, lines } với lines là các dòng vi phạm.
  const ct = (s, files, ...extra) => {
    const root = proj(files);
    const r = cli('check-tests', wr(`s${n++}.json`, s), '--root', root, ...extra);
    return { code: r.status, text: `${r.stdout}${r.stderr}`, lines: r.stderr.split('\n').filter((l) => l.includes(': ')) };
  };
  const only = (r, file) => r.lines.length === 1 && r.lines[0].includes(`${file}: `);

  const hex = make('hexagonal-ddd', CORE3);
  const good = ct(hex, [`${jt}/AppTest.java`, `${jt}/domain/FooTest.java`, `${jt}/application/UseCaseTest.java`, `${jt}/infrastructure/BarIT.java`, `${jt}/infrastructure/outbound/NoNodeNoCheckNotAFile.txt`]);
  ok(good.code === 0, `AC6.4 (a) khung Java đúng exit 0 (${good.code}: ${good.text})`);
  const domIt = ct(hex, [`${jt}/domain/FooTest.java`, `${jt}/domain/FooIT.java`]);
  ok(domIt.code === 1 && only(domIt, `${jt}/domain/FooIT.java`), `AC6.4 (b) FooIT.java ở domain exit 1 và chỉ in file đó (${domIt.code}: ${domIt.text})`);
  const appIt = ct(hex, [`${jt}/application/FooIT.java`]);
  ok(appIt.code === 1 && only(appIt, `${jt}/application/FooIT.java`), 'AC6.4 (b) FooIT.java ở application exit 1');
  const odd = ct(hex, [`${jt}/domain/FooTest.java`, `${jt}/weird/XTest.java`, `${jt}/weird/deep/YTest.java`]);
  ok(odd.code === 1 && odd.lines.length === 2 && odd.text.includes(`${jt}/weird/XTest.java: `) && odd.text.includes(`${jt}/weird/deep/YTest.java: `), `AC6.4 (c) test dưới gói lạ exit 1, in từng file (${odd.code}: ${odd.text})`);
  ok(ct(hex, [`${jt}/infrastructure/outbound/ZTest.java`]).code === 1, 'AC6.4 (c) gói con chưa khai trong cây là lỗi dù cha đã khai');

  const clean = make('clean', CLEAN4);
  for (const pkg of ['usecase', 'entity']) {
    const r = ct(clean, [`${jt}/${pkg}/FooIT.java`]);
    ok(r.code === 1 && only(r, `${jt}/${pkg}/FooIT.java`), `AC6.4 (d) clean: FooIT.java ở ${pkg} exit 1 (${r.code}: ${r.text})`);
  }
  ok(ct(clean, [`${jt}/adapter/FooIT.java`, `${jt}/framework/BarIT.java`, `${jt}/usecase/BazTest.java`]).code === 0, 'AC6.4 (d) clean: *IT ở adapter/framework, *Test ở usecase exit 0');
  ok(ct(make('layered', ['controller', 'service']), [`${jt}/service/FooIT.java`]).code === 0, 'AC6.4 layered không có lõi để cấm *IT');
  ok(ct(make('layered', ['domain', 'service']), [`${jt}/domain/FooIT.java`]).code === 0, 'AC6.4 layered: node tên domain không phải lõi, *IT exit 0');

  const pyHex = pyOf('hexagonal-ddd', CORE3);
  const pyBad = ct(pyHex, ['tests/integration/billing/domain/test_x.py']);
  ok(pyBad.code === 1 && only(pyBad, 'tests/integration/billing/domain/test_x.py'), `AC6.4 (e) Python integration ở domain exit 1 (${pyBad.code}: ${pyBad.text})`);
  ok(ct(pyHex, ['tests/integration/billing/application/test_x.py']).code === 1, 'AC6.4 (e) Python integration ở application exit 1');
  ok(ct(pyHex, ['tests/integration/domain/test_x.py']).code === 1, 'AC6.4 (e) Python integration ở domain, không có đoạn basePackage, exit 1');
  const pyGood = ct(pyHex, ['tests/unit/billing/domain/test_x.py', 'tests/unit/billing/test_root.py', 'tests/integration/billing/infrastructure/test_y.py', 'tests/conftest.py', 'tests/unit/billing/domain/helpers.py']);
  ok(pyGood.code === 0, `AC6.4 (e) Python khung đúng exit 0 (${pyGood.code}: ${pyGood.text})`);
  const pyOdd = ct(pyHex, ['tests/unit/billing/weird/test_x.py']);
  ok(pyOdd.code === 1 && only(pyOdd, 'tests/unit/billing/weird/test_x.py'), `AC6.4 (e) Python test dưới gói lạ exit 1 (${pyOdd.code}: ${pyOdd.text})`);
  ok(ct(pyOf('clean', CLEAN4), ['tests/integration/billing/usecase/test_x.py']).code === 1, 'AC6.4 (e) Python clean: integration ở usecase exit 1');
  ok(ct(pyOf('clean', CLEAN4), ['tests/integration/billing/adapter/test_x.py', 'tests/unit/billing/usecase/test_x.py']).code === 0, 'AC6.4 (e) Python clean: integration ở adapter, unit ở usecase exit 0');

  const noTests = ct(hex, ['src/main/java/com/acme/billing/domain/Foo.java']);
  ok(noTests.code === 2 && noTests.text.includes('--src'), `AC6.4 (f) thiếu thư mục test exit 2 và gợi ý --src (${noTests.code}: ${noTests.text})`);
  ok(ct(pyHex, ['src/billing/domain/x.py']).code === 2, 'AC6.4 (f) Python thiếu tests/ exit 2');
  ok(cli('check-tests').status === 2, 'AC6.4 (f) thiếu đối số exit 2');
  const explicit = ct(hex, [`custom/${jt}/domain/FooIT.java`], '--src', `custom/${jt}`);
  ok(explicit.code === 1 && only(explicit, `custom/${jt}/domain/FooIT.java`), `AC6.4 --src chỉ thư mục test package gốc (${explicit.code}: ${explicit.text})`);

  const mm = (arch, mods, files) => ct(modTree(arch, mods), files);
  const hexMods = [['billing-domain', 'domain'], ['billing-application', 'application'], ['billing-infrastructure', 'infrastructure']];
  const mmBad = mm('hexagonal-ddd', hexMods, [`billing-domain/${jt}/domain/FooIT.java`, `billing-infrastructure/${jt}/infrastructure/BarIT.java`]);
  ok(mmBad.code === 1 && only(mmBad, `billing-domain/${jt}/domain/FooIT.java`), `AC6.4 (g) nhiều module hexagonal: *IT ở domain exit 1, ở infrastructure không bị báo (${mmBad.code}: ${mmBad.text})`);
  ok(mm('hexagonal-ddd', hexMods, [`billing-domain/${jt}/domain/FooTest.java`, `billing-infrastructure/${jt}/infrastructure/BarIT.java`]).code === 0, 'AC6.4 (g) nhiều module hexagonal đúng exit 0');
  const cleanMods = [['billing-entity', 'entity'], ['billing-usecase', 'usecase'], ['billing-adapter', 'adapter']];
  ok(mm('clean', cleanMods, [`billing-usecase/${jt}/usecase/XIT.java`]).code === 1, 'AC6.4 (g) nhiều module clean: *IT ở usecase exit 1');
  ok(mm('clean', cleanMods, [`billing-entity/${jt}/entity/XTest.java`, `billing-adapter/${jt}/adapter/YIT.java`]).code === 0, 'AC6.4 (g) nhiều module clean đúng exit 0');
  const mmOdd = mm('hexagonal-ddd', hexMods, [`billing-domain/${jt}/application/XTest.java`]);
  ok(mmOdd.code === 1 && only(mmOdd, `billing-domain/${jt}/application/XTest.java`), `AC6.4 (g) test ở gói khai ở module khác exit 1 (${mmOdd.code}: ${mmOdd.text})`);

  // Gói test `architecture` (ArchUnit ở module bootstrap) không có ở mã nguồn nên được miễn T2; gói test-only khác vẫn phải khai.
  const bootArch = `billing-bootstrap/${jt}/architecture`;
  const stdHex = mm('hexagonal-ddd', hexMods, [`${bootArch}/HexagonalArchitectureTest.java`, `${bootArch}/CrossCuttingArchitectureTest.java`, `billing-infrastructure/${jt}/infrastructure/XIT.java`]);
  ok(stdHex.code === 0, `AC6.4 (h) khung chuẩn hexagonal: gói architecture không khai node vẫn exit 0 (${stdHex.code}: ${stdHex.text})`);
  const stdClean = mm('clean', cleanMods, [`${bootArch}/CleanArchitectureTest.java`, `billing-adapter/${jt}/adapter/XIT.java`]);
  ok(stdClean.code === 0, `AC6.4 (h) khung chuẩn clean: gói architecture exit 0 (${stdClean.code}: ${stdClean.text})`);
  const fixture = mm('hexagonal-ddd', hexMods, [`billing-bootstrap/${jt}/fixture/XTest.java`]);
  ok(fixture.code === 1 && only(fixture, `billing-bootstrap/${jt}/fixture/XTest.java`), `AC6.4 (h) gói test-only khác (fixture) chưa khai vẫn bị T2 (${fixture.code}: ${fixture.text})`);
  ok(ct(hex, [`${jt}/architecture/FooIT.java`]).code === 0, 'AC6.4 (h) *IT trong architecture không thuộc lõi nên exit 0');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

if (fails.length) {
  console.error(`FAIL (${fails.length}/${pass + fails.length}):`);
  for (const f of fails) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`PASS: ${pass} kiểm tra`);
