import { test } from "node:test";
import assert from "node:assert/strict";
import { buildClaudePermissions, loadPolicy, syncSettings } from "../cli/lib/permissions.mjs";

const POLICY = loadPolicy();
const FULL = (allowEnvFiles = false) => buildClaudePermissions(POLICY, { allowEnvFiles }).permissions;
const sync = (obj, allowEnvFiles = false) => syncSettings(typeof obj === "string" ? obj : JSON.stringify(obj, null, 2) + "\n", POLICY, { allowEnvFiles });
const perms = (r) => JSON.parse(r.text).permissions;

test("AC1.1: rule người dùng khác cú pháp giữ nguyên thứ tự, rule aip nối sau theo thứ tự nhóm; khoá khác của file còn nguyên", () => {
  const r = sync({ env: { A: "1" }, permissions: { deny: ["Read(secret.txt)", "Read(.env)"], ask: ["Bash(rm -rf tmp *)"], extra: 1 } });
  const out = JSON.parse(r.text);
  assert.deepEqual(out.env, { A: "1" });
  assert.equal(out.permissions.extra, 1);
  assert.deepEqual(out.permissions.deny, ["Read(secret.txt)", ...FULL().deny]);
  assert.deepEqual(out.permissions.ask, ["Bash(rm -rf tmp *)", ...FULL().ask]);
  assert.deepEqual(out.permissions.allow, FULL().allow);
  assert.deepEqual(r.diff.deny.unchanged, ["Read(secret.txt)", "Read(.env)"]);
  assert.deepEqual(r.diff.deny.added, FULL().deny.filter((x) => x !== "Read(.env)"));
  assert.deepEqual(r.diff.ask.added, FULL().ask);
  assert.deepEqual(r.diff.allow.added, FULL().allow);
  assert.deepEqual(r.diff.deny.removed, []);
});

test("AC1.1: rule thuộc policy hiện tại nhưng nằm sai mảng bị gỡ khỏi mảng đó; rule không còn trong policy được giữ như rule người dùng", () => {
  const r = sync({ permissions: { allow: ["WebFetch", "Bash(old-aip-rule *)"], deny: [], ask: [] } });
  const p = perms(r);
  assert.ok(!p.allow.includes("WebFetch"));
  assert.ok(p.ask.includes("WebFetch"));
  assert.ok(p.allow.includes("Bash(old-aip-rule *)"));
  assert.deepEqual(r.diff.allow.removed, ["WebFetch"]);
  assert.ok(r.diff.ask.added.includes("WebFetch"));
});

test("AC1.2: so theo tập hợp, bản aip sinh đảo thứ tự được sắp lại theo thứ tự nhóm và bỏ trùng", () => {
  const f = FULL();
  const r = sync({ permissions: { deny: [...f.deny].reverse(), ask: [...f.ask, f.ask[0]], allow: [...f.allow].reverse() } });
  const p = perms(r);
  assert.deepEqual(p.deny, f.deny);
  assert.deepEqual(p.ask, f.ask);
  assert.deepEqual(p.allow, f.allow);
  assert.deepEqual(r.diff.ask.added, []);
  assert.deepEqual(r.diff.ask.removed, []);
});

test("AC1.3: khoá policy lệch giá trị file → giữ giá trị file, cảnh báo kèm cả hai giá trị; khoá khớp thì không cảnh báo", () => {
  const f = FULL();
  const r = sync({ permissions: { ...f, additionalDirectories: ["/x"], sandbox: { enabled: true } } });
  const p = perms(r);
  assert.deepEqual(p.additionalDirectories, ["/x"]);
  assert.deepEqual(p.sandbox, { enabled: true });
  assert.deepEqual(r.warnings, [
    { key: "additionalDirectories", user: ["/x"], policy: POLICY.additionalDirectories },
    { key: "sandbox", user: { enabled: true }, policy: POLICY.sandbox },
  ]);
  assert.deepEqual(r.diff.keys.warned, ["additionalDirectories", "sandbox"]);
  const same = sync({ permissions: f });
  assert.deepEqual(same.warnings, []);
});

test("AC1.3: thiếu khoá policy → thêm giá trị policy; khoá không thuộc policy (defaultMode) giữ nguyên, không cảnh báo", () => {
  const r = sync({ permissions: { defaultMode: "acceptEdits", deny: [], ask: [], allow: [] } });
  const p = perms(r);
  assert.equal(p.defaultMode, "acceptEdits");
  assert.equal(p.blockWritesOutsideWorkingDirectories, true);
  assert.equal(p.blockReadsOutsideWorkingDirectories, true);
  assert.deepEqual(p.sandbox, POLICY.sandbox);
  assert.deepEqual(r.warnings, []);
  assert.deepEqual(r.diff.keys.added.sort(), ["additionalDirectories", "blockReadsOutsideWorkingDirectories", "blockWritesOutsideWorkingDirectories", "sandbox"]);
});

test("AC1.1: idempotent — file đã đúng trả text y hệt, lần hai không đổi", () => {
  const first = sync({ permissions: { deny: ["Read(secret.txt)"] } });
  const second = syncSettings(first.text, POLICY, { allowEnvFiles: false });
  assert.equal(second.text, first.text);
  for (const k of ["allow", "deny", "ask"]) {
    assert.deepEqual(second.diff[k].added, []);
    assert.deepEqual(second.diff[k].removed, []);
  }
  assert.deepEqual(second.diff.keys, { added: [], warned: [] });
  // file đúng nhưng định dạng khác (thụt lề 4) vẫn giữ nguyên byte
  const odd = JSON.stringify(JSON.parse(first.text), null, 4);
  assert.equal(syncSettings(odd, POLICY, { allowEnvFiles: false }).text, odd);
});

test("AC1.6: JSON hỏng hoặc không phải đối tượng → ném E_SETTINGS_INVALID", () => {
  for (const bad of ["không phải json {{{", "[]", '"x"', "null", "7"]) {
    assert.throws(() => syncSettings(bad, POLICY, { allowEnvFiles: false }), (e) => e.code === "E_SETTINGS_INVALID", bad);
  }
});

test("AC1.1: allowEnvFiles true → deny là mảng rỗng nhưng vẫn là khoá của file", () => {
  const r = sync({ permissions: {} }, true);
  const p = perms(r);
  assert.deepEqual(p.deny, []);
  assert.ok(Object.hasOwn(p, "deny"));
  assert.deepEqual(p.allow, FULL(true).allow);
});

test("AC1.1: file không có khoá permissions hoặc permissions không phải đối tượng → dựng mới; BOM đầu file được bỏ", () => {
  for (const text of ['{"env":{"A":"1"}}\n', '{"permissions":"x"}\n', "﻿{}\n"]) {
    const r = syncSettings(text, POLICY, { allowEnvFiles: false });
    assert.equal(r.text.charCodeAt(0), "{".charCodeAt(0));
    assert.deepEqual(perms(r), FULL());
  }
});

test("AC1.4: sync trên {} cho đúng nội dung buildClaudePermissions (cùng thứ tự khoá), kết thúc bằng xuống dòng", () => {
  const r = syncSettings("{}\n", POLICY, { allowEnvFiles: false });
  assert.equal(r.text, JSON.stringify(buildClaudePermissions(POLICY, { allowEnvFiles: false }), null, 2) + "\n");
});

test("AC1.2: bộ rule aip đã đúng và đúng thứ tự thì không đảo vị trí rule người dùng, text giữ nguyên byte", () => {
  const f = FULL();
  const text = JSON.stringify({ permissions: { deny: [...f.deny, "Read(secret.txt)"], ask: ["Bash(rm -rf tmp *)", ...f.ask], allow: f.allow, additionalDirectories: [], blockWritesOutsideWorkingDirectories: true, blockReadsOutsideWorkingDirectories: true, sandbox: POLICY.sandbox } }, null, 2) + "\n";
  const r = syncSettings(text, POLICY, { allowEnvFiles: false });
  assert.equal(r.text, text);
  assert.deepEqual(r.diff.deny.unchanged, [...f.deny, "Read(secret.txt)"]);
});

test("AC1.6: permissions.allow/deny/ask không phải mảng → ném E_SETTINGS_INVALID thay vì làm mất giá trị", () => {
  assert.throws(() => sync({ permissions: { allow: "Bash(ls *)" } }), (e) => e.code === "E_SETTINGS_INVALID");
});
