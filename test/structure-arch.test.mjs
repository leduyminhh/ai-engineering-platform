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
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

if (fails.length) {
  console.error(`FAIL (${fails.length}/${pass + fails.length}):`);
  for (const f of fails) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`PASS: ${pass} kiểm tra`);
