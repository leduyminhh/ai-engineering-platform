#!/usr/bin/env node
// Test cho secret-scrub.mjs và runtime-signals.mjs của skill plan-execution (request 2026-12-08-runtime-signal-capture).
// Fixture là chuỗi và thư mục tạm tổng hợp; không đọc ~/.claude thật, không chép transcript thật.
// Chạy: node test/runtime-signals.test.mjs
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPTS = path.join(ROOT, 'core', 'skills', 'plan-execution', 'scripts');
let pass = 0;
const fails = [];
const ok = (c, m) => { if (c) pass++; else fails.push(m); };

let scrubMod;
try {
  scrubMod = await import(pathToFileURL(path.join(SCRIPTS, 'secret-scrub.mjs')).href);
} catch (e) {
  console.error(`FAIL: không nạp được secret-scrub.mjs: ${e.message}`);
  process.exit(1);
}
const { STRICT, BROAD, scrub, findSecret } = scrubMod;

// AC3.3: mỗi mẫu bí mật bị thay bằng [đã lọc] và không còn khớp mẫu nào của BROAD sau khi lọc
const REDACTED = '[đã lọc]';
const strictSamples = [
  ['khoá riêng', '-----BEGIN RSA PRIVATE KEY-----\nMIIBOgIBAAJBAKj34GkxFhD90vcNLYLInFEX6Ppy1tPf9Cnzj4p4WGeKLs1Pt8Qu\n-----END RSA PRIVATE KEY-----', 'private-key'],
  ['khoá riêng bị cắt mất dòng END', 'dán -----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQ', 'private-key'],
  ['JWT', 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U', 'jwt'],
  ['Bearer', 'Authorization: Bearer abcdef0123456789xyz', 'bearer'],
  ['password=', 'login với password=hunter2 rồi chạy', 'key-assignment'],
  ['api_key:', 'cấu hình api_key: abc123def456', 'key-assignment'],
  ['ghp_', `token ghp_${'a1B2c3D4e5'.repeat(3)}a1B2c3 trong log`, 'token-prefix'],
  ['URL có mật khẩu', 'clone https://user:pass@host.example/repo.git', 'url-credentials'],
];
const broadOnlySamples = [
  ['IPv4', 'máy chủ 10.0.0.12 trả lỗi'],
  ['chuỗi dài lẫn chữ số', 'mã a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0 ở cuối'],
  ['UUID chữ thường', 'khoá 1a854ced-e4cd-4644-bd4a-0407c2e16442 trong cấu hình'],
];
const stillMatches = (text) => BROAD.some(({ re }) => new RegExp(re.source, re.flags.replace('g', '')).test(text));
for (const [name, sample] of [...strictSamples, ...broadOnlySamples]) {
  const out = scrub(sample);
  ok(out.includes(REDACTED), `AC3.3: scrub thay mẫu ${name} bằng ${REDACTED}`);
  ok(!stillMatches(out), `AC3.3: sau scrub không còn chuỗi khớp mẫu bí mật (${name})`);
}
for (const [name, sample, pattern] of strictSamples) {
  ok(findSecret(sample) === pattern, `AC3.3: findSecret (STRICT) trả ${pattern} cho ${name}`);
  ok(findSecret(sample) === findSecret(sample), `AC3.3: findSecret ổn định khi gọi lại (${name}, không dính lastIndex)`);
}
// Nhóm rộng chỉ dùng để lọc trích đoạn; validate (STRICT) không được chặn mã commit, UUID, số phiên bản, từ thường.
const harmless = [
  ['IPv4', '10.0.0.12'],
  ['mã commit 40 hex', 'commit 3fb27585a1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6'],
  ['UUID', 'phiên 1a854ced-e4cd-4644-bd4a-0407c2e16442'],
  ['số phiên bản', 'core 1.2.3.4'],
  ['tên skill có tiền tố sk', 'gọi skill-creator rồi pkg-lock-update'],
  ['tên request dài', 'docs/requests/2026-12-08-runtime-signal-capture'],
];
for (const [name, sample] of harmless) ok(findSecret(sample) === null, `AC5.2: findSecret (STRICT) không chặn ${name}`);
ok(findSecret('10.0.0.12', BROAD) === 'ipv4', 'findSecret nhận bộ mẫu truyền vào (BROAD bắt IPv4)');
ok(STRICT.every((p) => BROAD.includes(p)), 'BROAD gồm mọi mẫu của STRICT');
ok(scrub('') === '' && scrub(null) === '', 'scrub chuỗi rỗng hoặc null trả chuỗi rỗng');

if (fails.length) {
  for (const f of fails) console.error(`FAIL: ${f}`);
  console.error(`${pass} pass, ${fails.length} fail`);
  process.exit(1);
}
console.log(`runtime-signals.test: ${pass} pass, 0 fail`);
