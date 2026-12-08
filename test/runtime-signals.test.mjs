#!/usr/bin/env node
// Test cho secret-scrub.mjs và runtime-signals.mjs của skill plan-execution (request 2026-12-08-runtime-signal-capture).
// Fixture là chuỗi và thư mục tạm tổng hợp; không đọc ~/.claude thật, không chép transcript thật.
// Chạy: node test/runtime-signals.test.mjs
import fs from 'node:fs';
import os from 'node:os';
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

// ---- runtime-signals.mjs: tách tín hiệu (Task 2) ----
let rsMod;
try {
  rsMod = await import(pathToFileURL(path.join(SCRIPTS, 'runtime-signals.mjs')).href);
} catch (e) {
  fails.push(`không nạp được runtime-signals.mjs: ${e.message}`);
}
if (rsMod) {
  const { readJsonl, extractSignals, clip } = rsMod;
  let seq = 0;
  const base = (extra) => {
    seq += 1;
    return { uuid: `u${seq}`, sessionId: 's1', timestamp: `2026-12-08T10:${String(Math.floor(seq / 60)).padStart(2, '0')}:${String(seq % 60).padStart(2, '0')}Z`, isSidechain: false, gitBranch: 'feature/x', ...extra };
  };
  const user = (content, extra = {}) => base({ type: 'user', message: { role: 'user', content }, ...extra });
  const userBlock = (text, extra = {}) => user([{ type: 'text', text }], extra);
  const assistant = (blocks, extra = {}) => base({ type: 'assistant', message: { role: 'assistant', content: blocks }, ...extra });
  const INPUT_MARK = 'ĐẦU_VÀO_TOOL_KHÔNG_ĐƯỢC_LỘ';
  const toolCall = (name, id, extra = {}) => assistant([{ type: 'tool_use', id, name, input: { file_path: INPUT_MARK } }], extra);
  const rejection = (src, toolUseId, kind = 'user-rejected', extra = {}) => user(
    [{ type: 'tool_result', tool_use_id: toolUseId, is_error: true, content: "The user doesn't want to proceed with this tool use." }],
    { toolDenialKind: kind, toolUseResult: 'User rejected tool use', sourceToolAssistantUUID: src.uuid, ...extra },
  );
  const INT = '[Request interrupted by user]';
  const INT_TOOL = '[Request interrupted by user for tool use]';
  const ofKind = (sigs, k) => sigs.filter((s) => s.kind === k);

  // AC1.1: ngắt + nextPrompt; câu kế tiếp không thành correction; ngắt cuối file → nextPrompt null
  {
    const sigs = extractSignals([userBlock('làm phần A'), userBlock(INT), userBlock('Đừng làm vậy, dừng lại')]);
    ok(sigs.length === 1 && sigs[0].kind === 'interrupt', `AC1.1: đúng 1 tín hiệu interrupt (có ${sigs.map((s) => s.kind)})`);
    ok(sigs[0]?.nextPrompt === 'Đừng làm vậy, dừng lại', 'AC1.1: nextPrompt là câu user kế tiếp');
    ok(ofKind(sigs, 'correction').length === 0, 'AC1.1: câu đã làm nextPrompt không thành correction');
    const tail = extractSignals([userBlock('làm phần A'), user(INT)]);
    ok(tail.length === 1 && tail[0].kind === 'interrupt' && tail[0].nextPrompt === null, 'AC1.1: ngắt cuối file (content chuỗi) có nextPrompt null');
  }
  // AC1.1 + AC1.2: dòng "for tool use" ngay sau user-rejected không phải interrupt; tool lấy từ tool_use, không lộ input
  {
    const call = toolCall('Edit', 'tu1');
    const sigs = extractSignals([call, rejection(call, 'tu1'), userBlock(INT_TOOL), userBlock('dùng cách khác đi')]);
    ok(sigs.length === 1 && sigs[0].kind === 'user-rejected', `AC1.1: "for tool use" sau user-rejected không là interrupt (có ${sigs.map((s) => s.kind)})`);
    ok(sigs[0]?.tool === 'Edit', 'AC1.2: tool lấy từ tool_use của assistant nguồn');
    ok(!JSON.stringify(sigs).includes(INPUT_MARK) && !('input' in (sigs[0] ?? {})), 'AC1.2: tín hiệu không chứa input của tool');
    ok(sigs[0]?.nextPrompt === 'dùng cách khác đi', 'AC1.2: nextPrompt bỏ qua dòng ngắt đi kèm');
    const alone = toolCall('Bash', 'tu2');
    const real = extractSignals([alone, user([{ type: 'tool_result', tool_use_id: 'tu2', content: 'ok' }]), userBlock(INT_TOOL)]);
    ok(real.length === 1 && real[0].kind === 'interrupt', 'AC1.1: "for tool use" không đứng sau user-rejected vẫn là interrupt');
  }
  // AC1.2: chỉ user-rejected; 5 giá trị toolDenialKind khác bị loại
  {
    const kindsIn = ['user-rejected', 'permission-rule', 'automode-unavailable', 'automode-blocked', 'cancelled', 'interrupted'];
    let rejected = 0;
    for (const k of kindsIn) {
      const call = toolCall('Write', `tw-${k}`);
      rejected += ofKind(extractSignals([call, rejection(call, `tw-${k}`, k)]), 'user-rejected').length;
    }
    ok(rejected === 1, `AC1.2: 6 giá trị toolDenialKind cho đúng 1 user-rejected (có ${rejected})`);
  }
  // AC1.3: 10 câu sửa VI/EN bắt đủ, 5 câu bình thường bắt 0
  {
    const corrections = [
      'sai rồi, làm lại đi', 'không phải file đó', 'tôi đã bảo là dùng cách khác', 'bạn hiểu sai yêu cầu rồi', 'không đúng, sửa lại phần này',
      "that's wrong, redo it", 'not what I asked', 'you misunderstood the task', 'No, that is not right', 'please undo that change',
    ];
    const normal = ['ok, tiếp tục', 'cảm ơn', 'đúng rồi, làm tiếp', 'chạy test giúp tôi', 'looks good, continue'];
    const lines = [...corrections, ...normal].flatMap((t) => [assistant([{ type: 'text', text: 'xong bước trước' }]), userBlock(t)]);
    const got = ofKind(extractSignals(lines), 'correction').map((s) => s.excerpt);
    ok(got.length === 10, `AC1.3: bắt đúng 10 câu sửa (có ${got.length}: ${got.join(' | ')})`);
    ok(corrections.every((c) => got.includes(c)), 'AC1.3: mọi câu sửa VI/EN đều được bắt');
    ok(normal.every((c) => !got.includes(c)), 'AC1.3: không bắt câu bình thường');
    ok(extractSignals([userBlock('<command-name>/undo</command-name> sai rồi')]).length === 0, 'correction bỏ qua text bắt đầu bằng tag hệ thống');
  }
  // AC1.4: self-admit ở phiên chính và subagent, không đọc thinking; ba loại kia chỉ đọc phiên chính
  {
    const sigs = extractSignals([
      assistant([{ type: 'text', text: 'tôi nhầm chỗ này' }]),
      assistant([{ type: 'text', text: 'my mistake, I will fix it' }], { isSidechain: true }),
      assistant([{ type: 'thinking', thinking: 'tôi nhầm chỗ này' }]),
    ]);
    const admits = ofKind(sigs, 'self-admit');
    ok(admits.length === 2, `AC1.4: 2 tín hiệu self-admit (có ${admits.length})`);
    ok(admits.some((s) => s.sidechain === false) && admits.some((s) => s.sidechain === true), 'AC1.4: một ở phiên chính, một ở subagent');
    const side = { isSidechain: true };
    const call = toolCall('Edit', 'ts1', side);
    const subOnly = extractSignals([call, rejection(call, 'ts1', 'user-rejected', side), userBlock(INT, side), userBlock('sai rồi, làm lại đi', side)]);
    ok(subOnly.length === 0, `AC1.4: ngắt/từ chối/câu sửa chỉ ở subagent → 0 (có ${subOnly.map((s) => s.kind)})`);
    const fileSide = extractSignals([userBlock(INT), assistant([{ type: 'text', text: 'I was wrong about that' }])], { sidechain: true });
    ok(fileSide.length === 1 && fileSide[0].kind === 'self-admit' && fileSide[0].sidechain === true, 'AC1.4: file subagent (sidechain: true) chỉ cho self-admit');
  }
  // AC1.5: dấu hiệu trong attachment/api-request-* và trong tool_result không tạo tín hiệu
  {
    const noise = ['attachment', 'api-request-blob', 'api-request-shape'].map((type) => base({ type, content: `doesn't want to proceed ${INT}`, message: { role: 'user', content: INT } }));
    ok(extractSignals(noise).length === 0, 'AC1.5: attachment và api-request-* → 0 tín hiệu');
    const tr = extractSignals([user([{ type: 'tool_result', tool_use_id: 'x', content: 'Request interrupted by user khi chạy' }])]);
    ok(tr.length === 0, 'AC1.5: tool_result chứa Request interrupted không tạo interrupt');
  }
  // AC1.6: dòng cụt và dòng thiếu type bị bỏ, đếm skippedLines
  {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rs-test-'));
    try {
      const file = path.join(dir, 's1.jsonl');
      const lines = [
        JSON.stringify(assistant([{ type: 'text', text: 'xin lỗi, tôi đã sai ở bước 2' }])),
        '{"type":"user","message":{"content":"cụt',
        JSON.stringify({ uuid: 'x', message: { content: INT } }),
        JSON.stringify(userBlock(INT)),
      ];
      fs.writeFileSync(file, `${lines.join('\n')}\n`);
      const { entries, skippedLines } = readJsonl(file);
      ok(skippedLines === 2, `AC1.6: skippedLines = 2 (có ${skippedLines})`);
      const sigs = extractSignals(entries);
      ok(sigs.length === 2 && ofKind(sigs, 'self-admit').length === 1 && ofKind(sigs, 'interrupt').length === 1, 'AC1.6: dòng hợp lệ vẫn cho tín hiệu');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
  // AC3.1: excerpt ≤ 300 ký tự, kết bằng …; token vắt qua ranh 300 không lọt
  {
    const long = `sai rồi ${'x'.repeat(992)}`;
    const ex = ofKind(extractSignals([userBlock(long)]), 'correction')[0]?.excerpt ?? '';
    ok(Array.from(ex).length === 300 && ex.endsWith('…'), `AC3.1: excerpt 300 ký tự kết bằng … (có ${Array.from(ex).length})`);
    const token = `ghp_${'Q7w8E9r0T1'.repeat(4)}`;
    const straddle = clip(`${'y'.repeat(289)} ${token} đuôi`);
    ok(!straddle.includes('ghp_') && !straddle.includes('Q7w8E9'), 'AC3.1: token bắt đầu ở ký tự 290 không lọt nửa nào');
    ok(clip('ngắn') === 'ngắn' && clip(null) === null, 'clip giữ chuỗi ngắn, null trả null');
    const huge = clip(`${'a1-'.repeat(30000)} ${token}`);
    ok(Array.from(huge).length <= 300 && !huge.includes('ghp_'), 'clip chuỗi rất dài vẫn ≤ 300 ký tự và không lọt token');
  }
  ok(extractSignals([userBlock(INT, { isMeta: true })]).length === 0, 'dòng isMeta bị bỏ qua');
  const keepNone = extractSignals([userBlock(INT), assistant([{ type: 'text', text: 'xin lỗi' }])], { keep: () => false });
  ok(keepNone.length === 0, 'keep(entry) false thì không có tín hiệu');
}

if (fails.length) {
  for (const f of fails) console.error(`FAIL: ${f}`);
  console.error(`${pass} pass, ${fails.length} fail`);
  process.exit(1);
}
console.log(`runtime-signals.test: ${pass} pass, 0 fail`);
