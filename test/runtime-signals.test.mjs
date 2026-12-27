#!/usr/bin/env node
// Test cho secret-scrub.mjs và runtime-signals.mjs của skill plan-execution (request 2026-12-08-runtime-signal-capture).
// Fixture là chuỗi và thư mục tạm tổng hợp; không đọc ~/.claude thật, không chép transcript thật.
// Chạy: node test/runtime-signals.test.mjs
import crypto from 'node:crypto';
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
  ['UUID chữ thường', 'khoá 7f3e2a10-5b6c-4d8e-9f01-23456789abcd trong cấu hình'],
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
  ['UUID', 'phiên 7f3e2a10-5b6c-4d8e-9f01-23456789abcd'],
  ['số phiên bản', 'core 1.2.3.4'],
  ['tên skill có tiền tố sk', 'gọi skill-creator rồi pkg-lock-update'],
  ['tên request dài', 'docs/requests/2026-12-08-runtime-signal-capture'],
];
for (const [name, sample] of harmless) ok(findSecret(sample) === null, `AC5.2: findSecret (STRICT) không chặn ${name}`);
ok(findSecret('10.0.0.12', BROAD) === 'ipv4', 'findSecret nhận bộ mẫu truyền vào (BROAD bắt IPv4)');
// Hồi quy (tự rà soát): giá trị trong nháy có khoảng trắng phải bị lọc cả, không chỉ từ đầu
for (const sample of ['password = "ZZfake horse battery"', "secret: 'ZZfake horse battery'"]) {
  ok(!/horse|battery/.test(scrub(sample)), `scrub lọc trọn giá trị trong nháy: ${sample.split(/[=:]/)[0].trim()}`);
}
ok(STRICT.every((p) => BROAD.includes(p)), 'BROAD gồm mọi mẫu của STRICT');
ok(scrub('') === '' && scrub(null) === '', 'scrub chuỗi rỗng hoặc null trả chuỗi rỗng');

// Dạng bí mật hay gặp trong lệnh shell và URL; ghép lúc chạy để chuỗi giả không nằm liền trong repo.
{
  const basic = Buffer.from('lan:ZZfakeBasicPw1').toString('base64');
  const forms = [
    ['--password X', `mysql --${['pass', 'word'].join('')} ZZfakeCliPw1 db`, ['ZZfakeCliPw1']],
    ['AWS_SECRET_ACCESS_KEY=', `export ${['AWS_SECRET', '_ACCESS_KEY'].join('')}=ZZfakeAwsValue0123`, ['ZZfakeAwsValue0123']],
    ['Authorization: Basic', `${['Author', 'ization'].join('')}: Basic ${basic}`, [basic]],
    ['redis://:mật@host', `redis://:${'ZZfakeRedisPw1'}@cache-host:6379`, ['ZZfakeRedisPw1']],
    ['nháy chưa đóng', `${['sec', 'ret'].join('')}: "ZZfake horse battery`, ['horse', 'battery']],
  ];
  for (const [label, sample, gone] of forms) {
    const out = scrub(sample);
    ok(gone.every((s) => !out.includes(s)), `scrub che ${label}: "${out}"`);
  }
}

// ledger.mjs --incidents và trích đoạn transcript gọi scrub trên dòng không có trần độ dài. Ngưỡng rộng: regex bậc hai mất vài giây.
{
  const long = `${'a-'.repeat(50000)} password=ZZfakeTailPw1`;
  const t0 = performance.now();
  const out = scrub(long);
  const ms = performance.now() - t0;
  ok(ms < 500, `scrub 100k ký tự "a-" lặp phải dưới 500 ms, mất ${ms.toFixed(0)} ms`);
  ok(!out.includes('ZZfakeTailPw1'), 'scrub vẫn che bí mật nằm cuối dòng rất dài');
}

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
  // Hồi quy: auto-compact chèn dòng user tóm tắt chứa lại câu sửa cũ
  {
    const summary = userBlock('sai rồi, làm lại đi', { isCompactSummary: true });
    const alone = extractSignals([summary]);
    const afterInt = extractSignals([userBlock(INT), summary]);
    ok(alone.length === 0 && afterInt.length === 1 && afterInt[0].nextPrompt === null, 'AC2.1: dòng tóm tắt compact không sinh tín hiệu, không thành nextPrompt');
  }
  const keepNone = extractSignals([userBlock(INT), assistant([{ type: 'text', text: 'xin lỗi' }])], { keep: () => false });
  ok(keepNone.length === 0, 'keep(entry) false thì không có tín hiệu');
  // Hồi quy (tự rà soát): nextPrompt không lấy câu của dòng bị keep loại (vd nhánh của request khác)
  {
    const keepOwn = (e) => e.gitBranch === 'feature/x';
    const sigs = extractSignals([userBlock(INT), userBlock('CÂU CỦA REQUEST KHÁC', { gitBranch: 'feature/other' })], { keep: keepOwn });
    ok(sigs.length === 1 && sigs[0].nextPrompt === null, `nextPrompt bỏ dòng keep loại (có ${JSON.stringify(sigs[0]?.nextPrompt)})`);
  }

  // ---- ghép phiên, trần, lệnh scan (Task 3) ----
  const { projectDirName, requestBranches, scan, main } = rsMod;
  const REQ = '2026-12-08-runtime-signal-capture';
  const MAIN_ROOT = 'E:\\Mine\\AI\\ai-engineering-platform';
  const CODE = 'E--Mine-AI-ai-engineering-platform';
  const tmpDirs = [];
  const tmp = (p) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), p)); tmpDirs.push(d); return d; };
  const at = (branch, extra = {}) => ({ gitBranch: branch, ...extra });
  // sessions: [thư mục project, sessionId, dòng phiên chính, dòng subagent?]
  const claudeTree = (sessions) => {
    const dir = tmp('rs-claude-');
    for (const [proj, sid, lines, sub] of sessions) {
      const p = path.join(dir, 'projects', proj);
      fs.mkdirSync(p, { recursive: true });
      const dump = (rows) => `${rows.map((r) => JSON.stringify({ ...r, sessionId: sid })).join('\n')}\n`;
      fs.writeFileSync(path.join(p, `${sid}.jsonl`), dump(lines));
      if (sub) {
        fs.mkdirSync(path.join(p, sid, 'subagents'), { recursive: true });
        fs.writeFileSync(path.join(p, sid, 'subagents', 'agent-a1.jsonl'), dump(sub));
      }
    }
    return dir;
  };
  const run = (claudeDir, request = REQ, mainRoot = MAIN_ROOT) => scan({ requestDir: path.join('docs', 'requests', request), claudeDir, mainRoot });
  const mention = `xem docs/requests/${REQ}/design.md`;

  try {
    // AC2.1: ba nhánh ứng viên được ghép; nhánh request khác và nhánh trùng tiền tố thì không
    {
      const branches = ['feature/runtime-signal-capture', 'fix/runtime-signal-capture', 'worktree-runtime-signal-capture-p01', 'feature/other-request', 'feature/runtime-signal-capture-v2'];
      const res = run(claudeTree(branches.map((b, i) => [CODE, `b${i}`, [userBlock(INT, at(b))]])));
      ok(res.sessions === 3 && res.signals.length === 3, `AC2.1: ghép đúng 3 phiên của 3 nhánh ứng viên (có ${res.sessions}/${res.signals.length})`);
      ok(!res.signals.some((s) => ['b3', 'b4'].includes(s.sessionId)), 'AC2.1: feature/other-request và feature/runtime-signal-capture-v2 không được ghép');
      const mixed = run(claudeTree([[CODE, 'm1', [userBlock(INT, at('master')), userBlock(INT, at('master')), userBlock(INT, at('feature/runtime-signal-capture')), userBlock(INT, at('feature/runtime-signal-capture'))]]]));
      ok(mixed.signals.length === 2, `AC2.1: ghép theo nhánh từng dòng, 4 - 2 = 2 tín hiệu (có ${mixed.signals.length})`);
      ok(requestBranches(REQ).join() === 'feature/runtime-signal-capture,fix/runtime-signal-capture,worktree-runtime-signal-capture-p<nn>', 'requestBranches trả ba nhánh ứng viên');
    }
    // AC2.2: nhánh không thuộc request nào + nhắc đường dẫn → ghép; nhánh request khác + nhắc đường dẫn → không
    {
      const res = run(claudeTree([
        [CODE, 'p1', [userBlock(mention, at('master')), userBlock(INT, at('master'))]],
        [CODE, 'p2', [userBlock(mention, at('feature/other-request')), userBlock(INT, at('feature/other-request'))]],
      ]));
      ok(res.sessions === 1 && res.signals.length === 1 && res.signals[0].sessionId === 'p1', `AC2.2: chỉ phiên master nhắc đường dẫn được ghép (có ${res.sessions})`);
    }
    // AC2.3: lọc ngày chỉ cho ghép theo đường dẫn
    {
      const old = { timestamp: '2026-12-07T23:59:59Z' };
      const res = run(claudeTree([
        [CODE, 'd1', [userBlock(mention, at('master')), userBlock(INT, at('master'))]],
        [CODE, 'd2', [userBlock(mention, at('master')), userBlock(INT, at('master'))]],
        [CODE, 'd3', [userBlock(mention, at('master', old)), userBlock(INT, at('master', old))]],
      ]));
      ok(res.sessions === 2, `AC2.3: phiên ghép theo đường dẫn trước ngày bị loại, 3 - 1 = 2 (có ${res.sessions})`);
      const byBranch = run(claudeTree([[CODE, 'd4', [userBlock(INT, at('feature/runtime-signal-capture', old))]]]));
      ok(byBranch.signals.length === 1, 'AC2.3: dòng ghép theo nhánh trước ngày vẫn được lấy');
    }
    // AC2.4: chỉ đọc thư mục của gốc repo chính và worktree của nó (kể cả đã dọn); subagent đọc ở <phiên>/subagents
    {
      ok(projectDirName('E:\\Mine\\AI\\ai-engineering-platform') === CODE, 'AC2.4: mã hoá gốc repo chính');
      ok(projectDirName('E:\\Mine\\AI\\ai-engineering-platform\\.claude\\worktrees\\brave-x') === `${CODE}--claude-worktrees-brave-x`, 'AC2.4: mã hoá thư mục worktree');
      const b = at('feature/runtime-signal-capture');
      const res = run(claudeTree([
        [CODE, 'w1', [userBlock(INT, b)]],
        [`${CODE}--claude-worktrees-gone`, 'w2', [userBlock(INT, b)]],
        ['C--other-repo', 'w3', [userBlock(INT, b)]],
        [`${CODE}-v2`, 'w4', [userBlock(INT, b)]],
        [CODE, 'w5', [assistant([{ type: 'text', text: 'đã xong' }], b)], [assistant([{ type: 'text', text: 'my mistake, sửa lại' }], { ...b, isSidechain: true })]],
      ]));
      ok(res.sessions === 3, `AC2.4: chỉ đọc <mã gốc> và <mã gốc>--claude-worktrees-*, có subagent (có ${res.sessions})`);
      ok(res.signals.some((s) => s.kind === 'self-admit' && s.sidechain === true), 'AC2.4: tín hiệu subagent đọc từ <phiên>/subagents');
    }
    // Hồi quy: project là thư mục con của repo git → transcript nằm ở thư mục mã hoá theo đường dẫn con, không phải gốc git
    {
      const repo = tmp('rs-git-');
      const sub = path.join(repo, 'project-con');
      const deep = path.join(sub, 'mod');
      const b = at('feature/runtime-signal-capture');
      const sessions = [
        [projectDirName(sub), 's1', [userBlock(INT, b)]],
        [`${projectDirName(sub)}--claude-worktrees-w1`, 's2', [userBlock(INT, b)]],
        [projectDirName(repo), 's3', [userBlock(INT, b)]],
        [`${projectDirName(sub)}-v2`, 's4', [userBlock(INT, b)]],
        [`${projectDirName(repo)}-other-parent`, 's5', [userBlock(INT, b)]],
      ];
      const inRepo = (project) => scan({ requestDir: path.join(project, 'docs', 'requests', REQ), claudeDir: claudeTree(sessions), mainRoot: repo });
      const res = inRepo(sub);
      ok(res.sessions === 3 && res.signals.length === 3, `project con của repo git: đọc thư mục của project, worktree của nó và gốc git (có ${res.sessions}/${res.signals.length})`);
      ok(!res.signals.some((s) => ['s4', 's5'].includes(s.sessionId)), 'project con: thư mục trùng tiền tố nhưng khác project không bị đọc');
      const nested = inRepo(deep);
      ok(nested.sessions === 3, `project cháu: thư mục tổ tiên tới gốc git cũng được thử, không đọc thư mục con của nó (có ${nested.sessions})`);
      const atRoot = inRepo(repo);
      ok(atRoot.sessions === 1 && atRoot.signals[0].sessionId === 's3', `project ở gốc git: chỉ đọc thư mục gốc, kết quả không đổi (có ${atRoot.sessions})`);
    }
    // AC2.5 + AC6.3: 0 phiên vẫn chạy xong; thư mục fix- ghép cả slug bỏ fix-
    {
      const empty = tmp('rs-empty-');
      const none = run(empty);
      ok(none.sessions === 0 && none.signals.length === 0 && /không tìm thấy transcript/.test(none.note ?? ''), 'AC2.5: thiếu projects/ → sessions 0, note không tìm thấy transcript');
      const nomatch = run(claudeTree([[CODE, 'n1', [userBlock(INT, at('feature/other-request'))]]]));
      ok(nomatch.sessions === 0 && nomatch.signals.length === 0 && /không tìm thấy transcript/.test(nomatch.note ?? ''), 'AC2.5: có phiên nhưng không khớp → sessions 0');
      ok(['fix/x', 'feature/x'].every((b) => requestBranches('2026-12-08-fix-x').includes(b)), 'AC6.3: requestBranches của thư mục fix- gồm fix/x và feature/x');
      const fixRes = run(claudeTree([[CODE, 'f1', [userBlock(INT, at('fix/x'))]], [CODE, 'f2', [userBlock(INT, at('feature/x'))]]]), '2026-12-08-fix-x');
      ok(fixRes.sessions === 2, `AC6.3: thư mục 2026-12-08-fix-x ghép fix/x và feature/x (có ${fixRes.sessions})`);
    }
    // Nhánh ngoài mẫu feature/fix/worktree (refactor/, claude/…): ghép qua --branch hoặc dòng `in-progress — nhánh <b>` của design.md
    {
      const old = { timestamp: '2026-12-07T23:59:59Z' };
      const pick = (sessions, branches, requestDir = path.join('docs', 'requests', REQ)) => scan({ requestDir, claudeDir: claudeTree(sessions), mainRoot: MAIN_ROOT, branches });
      const own = [[CODE, 'r1', [userBlock(INT, at('refactor/ten-request-p04'))]], [CODE, 'r2', [userBlock(INT, at('claude/ten-ngau-nhien-p05'))]]];
      ok(pick(own, []).sessions === 0, 'nhánh refactor/ và claude/ không có --branch và không nhắc đường dẫn → không ghép');
      const both = pick(own, ['refactor/ten-request-p04', 'claude/ten-ngau-nhien-p05']);
      ok(both.sessions === 2 && both.signals.length === 2, `--branch: refactor/ và claude/ ghép dù phiên không nhắc đường dẫn (có ${both.sessions}/${both.signals.length})`);
      ok(pick([[CODE, 'r3', [userBlock(INT, at('refactor/ten-request-p04', old))]]], ['refactor/ten-request-p04']).signals.length === 1, '--branch: dòng ghép theo nhánh không bị lọc ngày');
      // không ghép nhầm: tên đúng chữ, không glob, không tiền tố; nhánh khác nhắc đường dẫn request khác thì bỏ
      const other = [
        [CODE, 'x1', [userBlock(INT, at('refactor/ten-request-p04-b'))]],
        [CODE, 'x2', [userBlock(INT, at('refactor/other'))]],
        [CODE, 'x3', [userBlock('xem docs/requests/2026-12-08-another-request/design.md', at('refactor/other')), userBlock(INT, at('refactor/other'))]],
      ];
      ok(pick(other, ['refactor/ten-request-p04']).sessions === 0, '--branch khớp đúng chữ: tiền tố và nhánh khác không bị ghép');
      ok(pick(other, ['refactor/*']).sessions === 0, '--branch không phải glob');
      ok(pick(other, ['refactor/ten-request-p04-b']).signals.length === 1, '--branch chỉ lấy dòng của nhánh được nêu');
      // nhánh bảo vệ truyền qua --branch vẫn chịu điều kiện nhắc đường dẫn và lọc ngày
      const prot = [
        [CODE, 'pd1', [userBlock(INT, at('develop')), userBlock(INT, at('master')), userBlock(INT, at('main'))]],
        [CODE, 'pd2', [userBlock(mention, at('develop')), userBlock(INT, at('develop'))]],
        [CODE, 'pd3', [userBlock(mention, at('develop', old)), userBlock(INT, at('develop', old))]],
      ];
      const hit = pick(prot, ['develop', 'master', 'main', 'HEAD']);
      ok(hit.sessions === 1 && hit.signals.length === 1 && hit.signals[0].sessionId === 'pd2', `--branch develop không hút phiên: chỉ phiên nhắc đường dẫn, đúng ngày (có ${hit.sessions}/${hit.signals.length})`);
      // design.md: dòng trạng thái in-progress mang tên nhánh; hợp với --branch
      const reqDir = path.join(tmp('rs-req-'), REQ);
      fs.mkdirSync(reqDir, { recursive: true });
      const design = (status) => fs.writeFileSync(path.join(reqDir, 'design.md'), `# Design\n- Ngày: 2026-12-08\n- Trạng thái: ${status}\n\n## Mục\ntext\n`);
      design('in-progress — nhánh refactor/ten-request-p04');
      ok(pick(own, [], reqDir).sessions === 1, 'design.md `in-progress — nhánh <b>` cho nhánh ghép không cần --branch');
      ok(pick(own, ['claude/ten-ngau-nhien-p05'], reqDir).sessions === 2, 'nhánh từ design.md và --branch được hợp lại');
      design('in-progress — PR nhánh `refactor/ten-request-p04`.');
      ok(pick(own, [], reqDir).sessions === 1, 'design.md: dạng `PR nhánh` có backtick và dấu chấm cuối vẫn lấy đúng tên');
      design('merged abc1234');
      ok(pick(own, [], reqDir).sessions === 0, 'design.md đã merged không có tên nhánh → không ghép');
      design('in-progress — nhánh develop');
      ok(pick(prot, [], reqDir).sessions === 1, 'nhánh bảo vệ từ design.md cũng chỉ ghép khi nhắc đường dẫn');
      // CLI: --branch lặp được, thiếu giá trị → exit 2
      let printed = '';
      const cliOut = { mainRoot: MAIN_ROOT, cwdRoot: MAIN_ROOT, stdout: (s) => { printed += s; }, stderr: () => {} };
      const cd = claudeTree(own);
      const rd = path.join('docs', 'requests', REQ);
      ok(main(['scan', rd, '--claude-dir', cd, '--branch', 'refactor/ten-request-p04', '--branch', 'claude/ten-ngau-nhien-p05'], cliOut) === 0 && JSON.parse(printed).sessions === 2, 'CLI: --branch lặp được');
      ok(main(['scan', rd, '--branch'], cliOut) === 2, 'CLI: --branch thiếu giá trị → exit 2');
    }
    // AC3.2: trần 50 theo thứ tự user-rejected > interrupt > self-admit > correction
    {
      const b = at('feature/runtime-signal-capture');
      const lines = [];
      for (let i = 0; i < 40; i++) lines.push(userBlock(`sai rồi, làm lại lần ${i}`, b));
      for (let i = 0; i < 40; i++) { const c = toolCall('Edit', `cap${i}`, b); lines.push(c, rejection(c, `cap${i}`, 'user-rejected', b)); }
      for (let i = 0; i < 20; i++) lines.push(userBlock(INT, b));
      for (let i = 0; i < 20; i++) lines.push(assistant([{ type: 'text', text: `xin lỗi lần ${i}` }], b));
      const res = run(claudeTree([[CODE, 'c1', lines]]));
      const count = (k) => res.signals.filter((s) => s.kind === k).length;
      ok(res.signals.length === 50 && count('user-rejected') === 40 && count('interrupt') === 10 && count('correction') === 0, `AC3.2: 50 = 40 user-rejected + 10 interrupt (có ${res.signals.length}: ${count('user-rejected')}/${count('interrupt')}/${count('correction')})`);
      ok(res.droppedCount === 70 && res.truncated === true, `AC3.2: droppedCount 70, truncated true (có ${res.droppedCount}, ${res.truncated})`);
      const kept = res.signals.filter((s) => s.kind === 'interrupt').map((s) => s.timestamp);
      ok(kept.every((t, i) => i === 0 || kept[i - 1] <= t), 'AC3.2: trong cùng nhóm giữ thứ tự thời gian');
      const full = run(claudeTree([[CODE, 'c2', [userBlock(INT, b)]]]));
      ok(full.droppedCount === 0 && full.truncated === false && full.note === null && full.skippedLines === 0, 'không cắt thì droppedCount 0, truncated false, note null');
    }
    // AC3.4: --out nằm dưới gốc repo (kể cả qua .. hoặc symlink) → exit 2, không tạo file; ngoài repo → ghi JSON, transcript không đổi
    {
      const repoMain = tmp('rs-main-');
      const repoCwd = tmp('rs-cwd-');
      const outside = tmp('rs-out-');
      const claudeDir = claudeTree([[projectDirName(repoMain), 'o1', [userBlock(INT, at('feature/runtime-signal-capture'))]]]);
      const hashTree = (d) => {
        const h = crypto.createHash('sha256');
        const walk = (p) => { for (const e of fs.readdirSync(p, { withFileTypes: true }).sort((a, z) => a.name.localeCompare(z.name))) { const f = path.join(p, e.name); if (e.isDirectory()) walk(f); else h.update(f).update(fs.readFileSync(f)); } };
        walk(d);
        return h.digest('hex');
      };
      const before = hashTree(claudeDir);
      const quiet = { mainRoot: repoMain, cwdRoot: repoCwd, stdout: () => {}, stderr: () => {} };
      const cli = (out) => main(['scan', path.join('docs', 'requests', REQ), '--claude-dir', claudeDir, '--out', out], quiet);
      const inside = [path.join(repoCwd, 'rs.json'), path.join(repoMain, 'rs.json'), path.join(outside, '..', path.basename(repoMain), 'rs.json')];
      let link = null;
      try { link = path.join(outside, 'lnk'); fs.symlinkSync(repoMain, link, 'junction'); inside.push(path.join(link, 'rs.json')); } catch { link = null; }
      for (const out of inside) ok(cli(out) === 2 && !fs.existsSync(out), `AC3.4: --out ${path.basename(path.dirname(out))}/rs.json trong repo → exit 2, không tạo file`);
      ok(link !== null, 'AC3.4: tạo được junction/symlink để thử --out qua link');
      // Symlink file treo: realpath không giải được nên phải từ chối thay vì đi theo vào repo (Windows cần quyền tạo symlink file).
      const dangling = path.join(outside, 'treo.json');
      let danglingMade = false;
      try { fs.symlinkSync(path.join(repoMain, 'treo.json'), dangling, 'file'); danglingMade = true; } catch { /* không có quyền tạo symlink file */ }
      if (danglingMade) ok(cli(dangling) === 2 && !fs.existsSync(path.join(repoMain, 'treo.json')), 'AC3.4: --out là symlink treo trỏ vào repo → exit 2, không tạo file trong repo');
      ok(cli(outside) === 2, '--out là thư mục → exit 2, không ném lỗi');
      const good = path.join(outside, 'rs.json');
      ok(cli(good) === 0, 'AC3.4: --out ngoài repo → exit 0');
      let parsed = null;
      try { parsed = JSON.parse(fs.readFileSync(good, 'utf8')); } catch { /* kiểm ở dưới */ }
      ok(parsed?.request === REQ && parsed?.sessions === 1 && Array.isArray(parsed?.signals), 'AC3.4: file --out là JSON đúng dạng');
      ok(hashTree(claudeDir) === before, 'AC3.4: thư mục transcript không đổi byte nào');
      if (link) fs.rmSync(link, { force: true });
      let printed = '';
      ok(main(['scan', path.join('docs', 'requests', REQ), '--claude-dir', claudeDir], { ...quiet, stdout: (s) => { printed += s; } }) === 0 && JSON.parse(printed).sessions === 1, 'không có --out thì in JSON ra stdout');
      ok(main(['scan'], quiet) === 2 && main(['bogus', 'x'], quiet) === 2 && main(['scan', 'x', '--out'], quiet) === 2, 'sai cách dùng → exit 2');
    }
    // --out qua UNC (win32) hoặc hard link: realpath không so được với gốc repo nên phải từ chối trước khi ghi
    {
      const repoMain = tmp('rs-main-');
      const quiet = { mainRoot: repoMain, cwdRoot: repoMain, stdout: () => {}, stderr: () => {} };
      const claudeDir = claudeTree([[projectDirName(repoMain), 'u1', [userBlock(INT, at('feature/runtime-signal-capture'))]]]);
      const cli = (out) => main(['scan', path.join('docs', 'requests', REQ), '--claude-dir', claudeDir, '--out', out], quiet);
      const box = tmp('rs-link-');
      if (process.platform === 'win32') {
        const unc = `\\\\localhost\\${box[0]}$${box.slice(2)}\\x.json`;
        ok(cli(unc) === 2 && !fs.existsSync(path.join(box, 'x.json')), 'AC3.4: --out dạng UNC \\\\localhost\\C$\\… → exit 2, không tạo file');
      }
      const a = path.join(box, 'a.json');
      const b = path.join(box, 'b.json');
      fs.writeFileSync(a, 'GIU-NGUYEN');
      fs.linkSync(a, b);
      ok(cli(b) === 2 && fs.readFileSync(a, 'utf8') === 'GIU-NGUYEN', 'AC3.4: --out là hard link (nlink > 1) → exit 2, nội dung file gốc không đổi');
    }
    // secret-scrub: dạng JSON có nháy sau tên khoá, và jwt neo điểm bắt đầu
    {
      for (const [name, sample] of [['password JSON', '{"password": "ZZfakeSecretValue1"}'], ['token JSON', "{'token':'ZZfakeSecretValue2'}"]]) {
        ok(findSecret(sample) === 'key-assignment', `findSecret bắt ${name} là key-assignment`);
        ok(!scrub(sample).includes('ZZfake'), `scrub xoá giá trị trong ${name}`);
      }
      const jwt = 'eyJZZfake1.eyJZZfake2.ZZfakeSig3';
      ok(findSecret(jwt) === 'jwt' && findSecret(`gửi ${jwt} đi`) === 'jwt', 'jwt khớp ở đầu chuỗi và sau dấu cách');
    }
  } finally {
    for (const d of tmpDirs) fs.rmSync(d, { recursive: true, force: true });
  }
}

if (fails.length) {
  for (const f of fails) console.error(`FAIL: ${f}`);
  console.error(`${pass} pass, ${fails.length} fail`);
  process.exit(1);
}
console.log(`runtime-signals.test: ${pass} pass, 0 fail`);
