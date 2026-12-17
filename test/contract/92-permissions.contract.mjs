// Contract permissions: chính sách quyền chuẩn của core và bộ dựng khối `permissions` cho Claude.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { POLICY_PATH, loadPolicy, checkPolicy, isValidRule, buildClaudePermissions } from '../../cli/lib/permissions.mjs';

export default async function run({ ok }) {
  const GROUPS = { secrets: 'deny', git_push: 'ask', network: 'ask', production_deploy: 'ask', allow: 'allow' };
  const good = () => ({
    version: 2,
    groups: Object.fromEntries(Object.entries(GROUPS).map(([n, action]) => [n, { action, rules: [action === 'allow' ? 'Bash(ls *)' : 'WebFetch'] }])),
    additionalDirectories: [],
    blockWritesOutsideWorkingDirectories: true,
    blockReadsOutsideWorkingDirectories: true,
    sandbox: { enabled: false, autoAllowBashIfSandboxed: false, filesystem: {}, network: {} },
  });
  const ALLOW_RULES = ['Bash(ls *)', 'Bash(cat *)', 'Bash(pwd *)', 'Bash(head *)', 'Bash(tail *)', 'Bash(grep *)', 'Bash(wc *)', 'Bash(git status *)'];
  const NATIVE_KEYS = ['additionalDirectories', 'blockWritesOutsideWorkingDirectories', 'blockReadsOutsideWorkingDirectories', 'sandbox'];

  // AC1.1: chính sách thật của repo
  {
    const policy = loadPolicy(POLICY_PATH);
    const errs = checkPolicy(policy);
    ok(errs.length === 0, `AC1.1: policy.json hợp lệ${errs.length ? ' — ' + errs.join('; ') : ''}`);
    const secrets = policy.groups.secrets.rules;
    ok(secrets.every((r) => !r.includes('*') && !/example|sample|template/i.test(r)), 'AC1.1: quy tắc secrets không dùng ký tự đại diện, không chặn .env.example/.sample/.template (hook H3 cho phép đọc)');
    ok(secrets.includes('Read(.env)'), 'AC1.1: secrets chặn .env ở mọi độ sâu (tên trần theo cú pháp gitignore)');
    ok(Object.entries(GROUPS).every(([n, a]) => policy.groups[n]?.action === a), 'AC1.1: đủ năm nhóm với action đúng');
    ok(policy.version === 2, 'AC2.4: policy.json version 2');
    ok(JSON.stringify(policy.groups.allow?.rules) === JSON.stringify(ALLOW_RULES), 'AC2.1: nhóm allow đúng 8 lệnh đọc, theo thứ tự (không echo, find, git diff)');
    ok(NATIVE_KEYS.every((k) => !Object.hasOwn(policy, k)), 'AC2.2: policy mặc định không khai bốn khoá native (additionalDirectories, block*OutsideWorkingDirectories, sandbox)');
    ok(!['defaultMode', 'denyInsteadOfPrompting', 'disableBypassPermissionsMode'].some((k) => Object.hasOwn(policy, k)), 'AC2.2: policy không có defaultMode/denyInsteadOfPrompting/disableBypassPermissionsMode');
    ok(Object.keys(buildClaudePermissions(policy).permissions).join() === 'deny,ask,allow', 'AC2.4: buildClaudePermissions(policy mặc định) chỉ có deny, ask, allow');
  }

  // AC1.1: isValidRule — một hành vi, nhiều đầu vào
  const ruleCases = [
    ['Read(./.env)', true], ['Read(.env)', true], ['Read(.env.local)', true], ['Read(./.env.*)', true], ['Bash(git push *)', true], ['WebFetch', true], ['mcp__x__*', true], ['mcp__my_server__*', true],
    ['', false], ['Bash(git push*)', false], ['Read()', false], ['mcp__x', false], ['Read(./.env)\nBash(ls *)', false], ['WebFetch(domain:x)', true], ['WebFetch(domain:*.example.com)', true], ['WebFetch(domain:)', false], ['Bash( *)', false],
    [' Read(./.env)', false], ['Read(./.env) ', false], ['mcp__a-b__*', true], ['Read(./a\x7fb)', false], ['Bash(git\x7f push *)', false],
  ];
  for (const [rule, expected] of ruleCases) ok(isValidRule(rule) === expected, `AC3.1: isValidRule(${JSON.stringify(rule)}) = ${expected}`);
  ok(isValidRule(undefined) === false && isValidRule(7) === false, 'AC1.1: isValidRule không phải chuỗi → false');

  // AC1.1: checkPolicy báo lỗi
  const mutate = (fn) => { const p = good(); fn(p); return p; };
  const policyCases = [
    ['nhóm lạ', mutate((p) => { p.groups.extra = { action: 'ask', rules: ['WebFetch'] }; })],
    ['action lạ', mutate((p) => { p.groups.network.action = 'allow'; })],
    ['action lạ deny ở nhóm allow', mutate((p) => { p.groups.allow.action = 'deny'; })],
    ['action sai nhóm secrets', mutate((p) => { p.groups.secrets.action = 'ask'; })],
    ['thiếu nhóm', mutate((p) => { delete p.groups.git_push; })],
    ['rules rỗng', mutate((p) => { p.groups.network.rules = []; })],
    ['quy tắc sai cú pháp', mutate((p) => { p.groups.network.rules = ['Bash(curl*)']; })],
    ['không phải object', null],
    ['nhóm kế thừa từ Object', mutate((p) => { Object.defineProperty(p.groups, 'constructor', { value: { action: 'ask', rules: ['WebFetch'] }, enumerable: true }); })],
    ['version sai', mutate((p) => { p.version = 1; })],
    ['allow rỗng', mutate((p) => { p.groups.allow.rules = []; })],
    ['allow chứa Bash(*)', mutate((p) => { p.groups.allow.rules = ['Bash(*)']; })],
    ['allow chứa Bash trần', mutate((p) => { p.groups.allow.rules = ['WebFetch']; })],
    ['allow chứa lệnh ngoài tập đọc', mutate((p) => { p.groups.allow.rules = ['Bash(rm *)']; })],
    ['allow chứa echo (khớp tiền tố cả dạng ghi)', mutate((p) => { p.groups.allow.rules = ['Bash(echo *)']; })],
    ['allow chứa find (find -delete)', mutate((p) => { p.groups.allow.rules = ['Bash(find *)']; })],
    ['allow chứa git diff (--output)', mutate((p) => { p.groups.allow.rules = ['Bash(git diff *)']; })],
    ['additionalDirectories không phải mảng chuỗi', mutate((p) => { p.additionalDirectories = [1]; })],
    ['blockWritesOutsideWorkingDirectories không boolean', mutate((p) => { p.blockWritesOutsideWorkingDirectories = 'yes'; })],
    ['blockReadsOutsideWorkingDirectories không boolean', mutate((p) => { p.blockReadsOutsideWorkingDirectories = 1; })],
    ['sandbox.enabled không boolean', mutate((p) => { p.sandbox = { enabled: 'no' }; })],
    ['khoá cấp gốc lạ', mutate((p) => { p.defaultMode = 'acceptEdits'; })],
  ];
  for (const [name, p] of policyCases) ok(checkPolicy(p).length >= 1, `AC2.3: checkPolicy báo lỗi — ${name}`);
  ok(checkPolicy(good()).length === 0, 'AC1.1: checkPolicy chính sách hợp lệ → không lỗi');

  // AC1.1: loadPolicy bỏ BOM đầu file
  {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-pol-'));
    try {
      const file = path.join(dir, 'policy.json');
      fs.writeFileSync(file, '﻿' + JSON.stringify(good()));
      ok(checkPolicy(loadPolicy(file)).length === 0, 'AC1.1: loadPolicy đọc được file có BOM');
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }

  // AC1.1: buildClaudePermissions
  {
    const p = good();
    p.groups.secrets.rules = ['Read(./.env)', 'Read(./.env.*)'];
    p.groups.git_push.rules = ['Bash(git push *)', 'WebFetch'];
    p.groups.network.rules = ['WebFetch', 'Bash(curl *)'];
    p.groups.production_deploy.rules = ['Bash(kubectl apply *)'];
    p.groups.allow.rules = ['Bash(ls *)', 'Bash(cat *)'];
    const out = buildClaudePermissions(p);
    ok(JSON.stringify(out) === JSON.stringify({ permissions: {
      deny: ['Read(./.env)', 'Read(./.env.*)'],
      ask: ['Bash(git push *)', 'WebFetch', 'Bash(curl *)', 'Bash(kubectl apply *)'],
      allow: ['Bash(ls *)', 'Bash(cat *)'],
      additionalDirectories: [],
      blockWritesOutsideWorkingDirectories: true,
      blockReadsOutsideWorkingDirectories: true,
      sandbox: { enabled: false, autoAllowBashIfSandboxed: false, filesystem: {}, network: {} },
    } }), 'AC2.4: buildClaudePermissions gom deny/ask/allow đúng thứ tự, không trùng, kèm khoá native');
    const bare = good();
    delete bare.additionalDirectories; delete bare.blockWritesOutsideWorkingDirectories; delete bare.blockReadsOutsideWorkingDirectories; delete bare.sandbox;
    const keys = Object.keys(buildClaudePermissions(bare).permissions);
    ok(keys.join() === 'deny,ask,allow', 'AC2.4: khoá native chỉ xuất khi policy khai');
    ok(!Object.hasOwn(buildClaudePermissions(p).permissions, 'defaultMode'), 'AC2.4: buildClaudePermissions không bao giờ xuất defaultMode');
    const bad = good();
    bad.groups.network.action = 'block';
    let msg = '';
    try { buildClaudePermissions(bad); } catch (e) { msg = `${e.constructor.name}: ${e.message}`; }
    ok(/^Error: .*block/.test(msg), 'AC1.1: buildClaudePermissions action lạ → Error rõ ràng');
  }
  // AC1.4: omitWhen và cờ allowEnvFiles
  {
    const withOmit = (v) => mutate((p) => { p.groups.secrets.omitWhen = v; });
    ok(checkPolicy(withOmit('allowEnvFiles')).length === 0, 'AC1.4: checkPolicy chấp nhận omitWhen "allowEnvFiles"');
    for (const v of ['other', true, 1, null, '']) ok(checkPolicy(withOmit(v)).length >= 1, `AC1.4: checkPolicy từ chối omitWhen ${JSON.stringify(v)}`);
    ok(checkPolicy(loadPolicy(POLICY_PATH)).length === 0 && loadPolicy(POLICY_PATH).groups.secrets.omitWhen === 'allowEnvFiles', 'AC1.4: policy.json gắn omitWhen cho nhóm secrets');
    const p = withOmit('allowEnvFiles');
    p.groups.secrets.rules = ['Read(.env)'];
    p.groups.network.rules = ['WebFetch'];
    const on = buildClaudePermissions(p, { allowEnvFiles: true });
    ok(Array.isArray(on.permissions.deny) && on.permissions.deny.length === 0 && on.permissions.ask.includes('WebFetch'), 'AC1.4: buildClaudePermissions {allowEnvFiles:true} bỏ nhóm secrets, deny là mảng rỗng');
    ok(Object.hasOwn(on.permissions, 'deny') && on.permissions.allow.includes('Bash(ls *)'), 'AC2.4: deny: [] vẫn là khoá khi allowEnvFiles, allow còn nguyên');
    for (const opts of [undefined, {}, { allowEnvFiles: false }]) {
      ok(buildClaudePermissions(p, opts).permissions.deny.includes('Read(.env)'), `AC1.4: buildClaudePermissions giữ secrets với ${JSON.stringify(opts)}`);
    }
  }
}
