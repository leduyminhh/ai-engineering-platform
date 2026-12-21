import { test } from "node:test";
import assert from "node:assert/strict";
import { buildClaudePermissions, loadPolicy, syncSettings } from "../cli/lib/permissions.mjs";

const POLICY = loadPolicy();
// Policy mặc định không khai khoá native; policy mẫu này khai đủ bốn khoá để giữ độ phủ của code vẫn nhận chúng.
const NATIVE = {
  additionalDirectories: [],
  blockWritesOutsideWorkingDirectories: true,
  blockReadsOutsideWorkingDirectories: true,
  sandbox: { enabled: false, autoAllowBashIfSandboxed: false, filesystem: {}, network: {} },
};
const NATIVE_POLICY = { ...POLICY, ...NATIVE };
const FULL = (allowEnvFiles = false) => buildClaudePermissions(POLICY, { allowEnvFiles }).permissions;
const sync = (obj, allowEnvFiles = false, policy = POLICY) => syncSettings(typeof obj === "string" ? obj : JSON.stringify(obj, null, 2) + "\n", policy, { allowEnvFiles });
const perms = (r) => JSON.parse(r.text).permissions;

test("AC2.1: nhóm allow của policy mặc định đúng 8 lệnh đọc cụ thể, không echo/find/git diff", () => {
  assert.deepEqual(POLICY.groups.allow.rules, ["Bash(ls *)", "Bash(cat *)", "Bash(pwd *)", "Bash(head *)", "Bash(tail *)", "Bash(grep *)", "Bash(wc *)", "Bash(git status *)"]);
  assert.deepEqual(FULL().allow, POLICY.groups.allow.rules);
});

test("AC2.2/AC2.4: policy mặc định không khai bốn khoá native nên permissions sinh ra chỉ có deny, ask, allow", () => {
  for (const k of Object.keys(NATIVE)) assert.ok(!Object.hasOwn(POLICY, k), k);
  assert.deepEqual(Object.keys(buildClaudePermissions(POLICY).permissions), ["deny", "ask", "allow"]);
  assert.deepEqual(Object.keys(buildClaudePermissions(NATIVE_POLICY).permissions), ["deny", "ask", "allow", ...Object.keys(NATIVE)]);
});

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

test("AC1.3: policy mẫu có khai khoá native, khoá lệch giá trị file → giữ giá trị file, cảnh báo kèm cả hai giá trị; khoá khớp thì không cảnh báo", () => {
  const f = buildClaudePermissions(NATIVE_POLICY).permissions;
  const r = sync({ permissions: { ...f, additionalDirectories: ["/x"], sandbox: { enabled: true } } }, false, NATIVE_POLICY);
  const p = perms(r);
  assert.deepEqual(p.additionalDirectories, ["/x"]);
  assert.deepEqual(p.sandbox, { enabled: true });
  assert.deepEqual(r.warnings, [
    { key: "additionalDirectories", user: ["/x"], policy: NATIVE.additionalDirectories },
    { key: "sandbox", user: { enabled: true }, policy: NATIVE.sandbox },
  ]);
  assert.deepEqual(r.diff.keys.warned, ["additionalDirectories", "sandbox"]);
  const same = sync({ permissions: f }, false, NATIVE_POLICY);
  assert.deepEqual(same.warnings, []);
});

test("AC1.3: policy mẫu khai khoá native, file thiếu khoá → thêm giá trị policy; khoá không thuộc policy (defaultMode) giữ nguyên, không cảnh báo", () => {
  const r = sync({ permissions: { defaultMode: "acceptEdits", deny: [], ask: [], allow: [] } }, false, NATIVE_POLICY);
  const p = perms(r);
  assert.equal(p.defaultMode, "acceptEdits");
  assert.equal(p.blockWritesOutsideWorkingDirectories, true);
  assert.equal(p.blockReadsOutsideWorkingDirectories, true);
  assert.deepEqual(p.sandbox, NATIVE.sandbox);
  assert.deepEqual(r.warnings, []);
  assert.deepEqual(r.diff.keys.added.sort(), ["additionalDirectories", "blockReadsOutsideWorkingDirectories", "blockWritesOutsideWorkingDirectories", "sandbox"]);
});

test("AC1.3: policy mặc định không khai khoá native → khoá native của người dùng giữ nguyên, không thêm, không cảnh báo", () => {
  const r = sync({ permissions: { additionalDirectories: ["/x"], sandbox: { enabled: true }, blockWritesOutsideWorkingDirectories: false } });
  const p = perms(r);
  assert.deepEqual(p.additionalDirectories, ["/x"]);
  assert.deepEqual(p.sandbox, { enabled: true });
  assert.equal(p.blockWritesOutsideWorkingDirectories, false);
  assert.ok(!Object.hasOwn(p, "blockReadsOutsideWorkingDirectories"));
  assert.deepEqual(r.warnings, []);
  assert.deepEqual(r.diff.keys, { added: [], warned: [] });
  assert.deepEqual(perms(sync({ permissions: {} })), FULL());
});

// Thứ tự chặt deny > ask > allow: rule của policy nằm ở mảng chặt hơn mảng policy khai là rule người dùng siết chặt.
test("AC1.1: rule policy-ask (git push) người dùng đưa vào deny → giữ ở deny, không thêm lại vào ask, không báo gỡ", () => {
  const f = FULL();
  const askNoPush = f.ask.filter((x) => x !== "Bash(git push *)");
  const text = JSON.stringify({ permissions: { deny: [...f.deny, "Bash(git push *)"], ask: askNoPush, allow: f.allow } }, null, 2) + "\n";
  const r = syncSettings(text, POLICY, { allowEnvFiles: false });
  assert.equal(r.text, text);
  assert.ok(r.diff.deny.unchanged.includes("Bash(git push *)"));
  for (const k of ["deny", "ask", "allow"]) {
    assert.deepEqual(r.diff[k].added, [], k);
    assert.deepEqual(r.diff[k].removed, [], k);
  }
});

test("AC1.1: rule policy-allow (cat) người dùng đưa vào deny hoặc ask → giữ nguyên, không thêm vào allow; bản sao còn ở allow thì giữ ở đó", () => {
  const f = FULL();
  const noCat = f.allow.filter((x) => x !== "Bash(cat *)");
  for (const arr of ["deny", "ask"]) {
    const r = sync({ permissions: { deny: arr === "deny" ? [...f.deny, "Bash(cat *)"] : f.deny, ask: arr === "ask" ? [...f.ask, "Bash(cat *)"] : f.ask, allow: noCat } });
    const p = perms(r);
    assert.ok(p[arr].includes("Bash(cat *)"), arr);
    assert.deepEqual(p.allow, noCat, arr);
    assert.deepEqual(r.diff[arr].removed, [], arr);
    assert.deepEqual(r.diff.allow.added, [], arr);
    assert.deepEqual(r.diff.allow.removed, [], arr);
  }
  const both = sync({ permissions: { ...f, deny: [...f.deny, "Bash(cat *)"] } });
  assert.deepEqual(perms(both).allow, f.allow);
  assert.deepEqual(both.diff.allow.removed, []);
});

test("AC1.1: rule policy-ask (git push) nằm ở allow (lỏng hơn policy) → gỡ khỏi allow và thêm vào ask", () => {
  const f = FULL();
  const r = sync({ permissions: { deny: f.deny, ask: f.ask.filter((x) => x !== "Bash(git push *)"), allow: [...f.allow, "Bash(git push *)"] } });
  const p = perms(r);
  assert.ok(!p.allow.includes("Bash(git push *)"));
  assert.ok(p.ask.includes("Bash(git push *)"));
  assert.deepEqual(r.diff.allow.removed, ["Bash(git push *)"]);
  assert.deepEqual(r.diff.ask.added, ["Bash(git push *)"]);
});

test("AC1.1: rule aip không có ở mảng nào của policy cho biến thể allowEnvFiles hiện tại (Read(.env)) vẫn bị gỡ dù nằm ở deny", () => {
  const r = sync({ permissions: { deny: ["Read(.env)", "Read(mine.txt)"] } }, true);
  assert.deepEqual(perms(r).deny, ["Read(mine.txt)"]);
  assert.deepEqual(r.diff.deny.removed, ["Read(.env)"]);
});

test("AC1.2: sau khi giữ rule siết chặt, sync lần hai không đổi text, diff rỗng (idempotent); rule người dùng giữ thứ tự", () => {
  const first = sync({ permissions: { deny: ["Bash(cat *)", "Read(mine.txt)"], ask: ["Bash(rm -rf tmp *)", "Bash(ls *)"], allow: ["Bash(pwd *)"] } });
  const p = perms(first);
  assert.deepEqual(p.deny.slice(0, 2), ["Bash(cat *)", "Read(mine.txt)"]);
  assert.deepEqual(p.ask.slice(0, 2), ["Bash(rm -rf tmp *)", "Bash(ls *)"]);
  assert.ok(!p.allow.includes("Bash(cat *)") && !p.allow.includes("Bash(ls *)") && p.allow.includes("Bash(pwd *)"));
  const second = syncSettings(first.text, POLICY, { allowEnvFiles: false });
  assert.equal(second.text, first.text);
  for (const k of ["allow", "deny", "ask"]) {
    assert.deepEqual(second.diff[k].added, [], k);
    assert.deepEqual(second.diff[k].removed, [], k);
  }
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
  const text = JSON.stringify({ permissions: { deny: [...f.deny, "Read(secret.txt)"], ask: ["Bash(rm -rf tmp *)", ...f.ask], allow: f.allow } }, null, 2) + "\n";
  const r = syncSettings(text, POLICY, { allowEnvFiles: false });
  assert.equal(r.text, text);
  assert.deepEqual(r.diff.deny.unchanged, [...f.deny, "Read(secret.txt)"]);
});

test("AC1.6: permissions.allow/deny/ask không phải mảng → ném E_SETTINGS_INVALID thay vì làm mất giá trị", () => {
  assert.throws(() => sync({ permissions: { allow: "Bash(ls *)" } }), (e) => e.code === "E_SETTINGS_INVALID");
});

// ---- Lệnh aip permissions sync|status (lớp I/O) ----
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { after } from "node:test";
import { runPermissions } from "../cli/lib/permissions-cli.mjs";
import { generated, EMPTY_PERMISSIONS } from "../cli/lib/permissions.mjs";

const CLI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "cli", "index.mjs");
const dirs = [];
const tmp = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "aip-perm-"));
  dirs.push(d);
  execFileSync("git", ["init", "-q"], { cwd: d });
  return d;
};
after(() => { for (const d of dirs) fs.rmSync(d, { recursive: true, force: true }); });
const put = (p, c) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, c); };
const settingsOf = (r) => path.join(r, ".claude", "settings.json");
const gateOf = (r) => path.join(r, ".claude", "aip-gate.json");
const cmd = (sub, root, extra = {}) => {
  const out = [], err = [];
  const code = runPermissions(sub, { root, out: (l) => out.push(l), err: (l) => err.push(l), globalFile: null, ...extra });
  return { code, out: out.join("\n"), err: err.join("\n") };
};
const V1 = JSON.stringify({ permissions: { deny: ["Read(.env)", "Read(secret.txt)"], ask: ["Bash(git push *)", "WebFetch", "Bash(rm -rf tmp *)"] }, env: { A: "1" } }, null, 2) + "\n";

test("AC1.4: chưa có settings.json → tạo đúng nội dung init --full sinh, exit 0", () => {
  const root = tmp();
  const r = cmd("sync", root);
  assert.equal(r.code, 0, r.err);
  assert.equal(fs.readFileSync(settingsOf(root), "utf8"), generated(false));
});

test("AC1.5: chưa có settings.json mà mode confined/open → tạo bản rỗng, không tạo bản đầy đủ", () => {
  for (const mode of ["confined", "open"]) {
    const root = tmp();
    put(gateOf(root), JSON.stringify({ mode }));
    const r = cmd("sync", root);
    assert.equal(r.code, 0, r.err);
    assert.equal(fs.readFileSync(settingsOf(root), "utf8"), EMPTY_PERMISSIONS, mode);
  }
});

test("AC1.5: settings.json là bản rỗng và mode confined/open → giữ nguyên, nêu aip mode guarded; mode guarded thì vẫn sync", () => {
  const root = tmp();
  put(gateOf(root), JSON.stringify({ mode: "confined" }));
  put(settingsOf(root), EMPTY_PERMISSIONS);
  const r = cmd("sync", root);
  assert.equal(r.code, 0);
  assert.equal(fs.readFileSync(settingsOf(root), "utf8"), EMPTY_PERMISSIONS);
  assert.match(r.out, /aip mode guarded/);
  put(gateOf(root), JSON.stringify({}));
  assert.equal(cmd("sync", root).code, 0);
  assert.notEqual(fs.readFileSync(settingsOf(root), "utf8"), EMPTY_PERMISSIONS);
});

test("AC1.1: sync in diff từng mảng trước khi ghi, giữ rule và khoá người dùng, chạy lại in 'không có thay đổi' và không đổi file", () => {
  const root = tmp();
  put(settingsOf(root), V1);
  const r = cmd("sync", root);
  assert.equal(r.code, 0, r.err);
  for (const name of ["allow", "deny", "ask"]) assert.match(r.out, new RegExp(`^${name}`, "m"));
  assert.match(r.out, /\+ Bash\(ls \*\)/);
  assert.match(r.out, /= Read\(secret\.txt\)/);
  const after1 = JSON.parse(fs.readFileSync(settingsOf(root), "utf8"));
  assert.deepEqual(after1.env, { A: "1" });
  assert.ok(after1.permissions.deny.includes("Read(secret.txt)") && after1.permissions.ask.includes("Bash(rm -rf tmp *)"));
  const bytes = fs.readFileSync(settingsOf(root));
  const again = cmd("sync", root);
  assert.equal(again.code, 0);
  assert.match(again.out, /không có thay đổi/);
  assert.deepEqual(fs.readFileSync(settingsOf(root)), bytes);
});

test("AC1.3: policy mặc định không khai khoá native → khoá người dùng giữ nguyên, sync không cảnh báo và không thêm khoá nào", () => {
  const root = tmp();
  put(settingsOf(root), JSON.stringify({ permissions: { additionalDirectories: ["/x"] } }));
  const r = cmd("sync", root);
  assert.equal(r.code, 0, r.err);
  assert.doesNotMatch(r.out, /⚠|khoá /);
  const p = JSON.parse(fs.readFileSync(settingsOf(root), "utf8")).permissions;
  assert.deepEqual(p.additionalDirectories, ["/x"]);
  assert.ok(!Object.hasOwn(p, "sandbox") && !Object.hasOwn(p, "blockWritesOutsideWorkingDirectories"));
});

test("AC1.7: --dry-run in cùng diff nhưng không ghi file", () => {
  const root = tmp();
  put(settingsOf(root), V1);
  const r = cmd("sync", root, { dryRun: true });
  assert.equal(r.code, 0);
  assert.match(r.out, /\+ Bash\(ls \*\)/);
  assert.equal(fs.readFileSync(settingsOf(root), "utf8"), V1);
  const none = tmp();
  assert.equal(cmd("sync", none, { dryRun: true }).code, 0);
  assert.equal(fs.existsSync(settingsOf(none)), false);
});

test("AC1.6: settings.json hỏng hoặc không phải đối tượng → stderr nêu đường dẫn, exit 1, file không đổi; aip-gate.json hỏng → exit 1, không ghi", () => {
  for (const bad of ["không phải json {{{", "[]"]) {
    const root = tmp();
    put(settingsOf(root), bad);
    const r = cmd("sync", root);
    assert.equal(r.code, 1);
    assert.ok(r.err.includes(settingsOf(root)), r.err);
    assert.equal(fs.readFileSync(settingsOf(root), "utf8"), bad);
  }
  const root = tmp();
  put(gateOf(root), "{ hỏng");
  const r = cmd("sync", root);
  assert.equal(r.code, 1);
  assert.match(r.err, /aip-gate\.json/);
  assert.equal(fs.existsSync(settingsOf(root)), false);
});

const linkErr = (r) => { assert.equal(r.code, 1, r.out); assert.match(r.err, /symlink|junction/); };

// Junction trỏ thư mục nên dùng được không cần quyền; symlink file có thể bị từ chối (Windows không bật Developer Mode).
const canFileSymlink = (() => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "aip-perm-probe-"));
  try { fs.writeFileSync(path.join(d, "a"), "x"); fs.symlinkSync(path.join(d, "a"), path.join(d, "b"), "file"); return true; } catch { return false; } finally { fs.rmSync(d, { recursive: true, force: true }); }
})();

test("AC1.4: .claude là junction → sync, sync --dry-run và sync khi file đã khớp đều exit 1, stderr nêu symlink/junction, file đích không đổi", () => {
  for (const [label, content, mode] of [["file chưa khớp", V1], ["file đã khớp policy", generated(false)], ["bản rỗng ở confined", EMPTY_PERMISSIONS, "confined"], ["bản rỗng ở open", EMPTY_PERMISSIONS, "open"], ["file chưa có ở confined", null, "confined"], ["file chưa có ở guarded", null]]) {
    for (const dryRun of [false, true]) {
      const root = tmp();
      const ext = fs.mkdtempSync(path.join(os.tmpdir(), "aip-perm-ext-"));
      dirs.push(ext);
      if (content !== null) put(path.join(ext, "settings.json"), content);
      put(path.join(ext, "aip-gate.json"), JSON.stringify(mode ? { mode } : {}));
      fs.symlinkSync(ext, path.join(root, ".claude"), "junction");
      const r = cmd("sync", root, { dryRun });
      linkErr(r);
      assert.equal(r.out.includes("✓ đã ghi"), false, `${label} dryRun=${dryRun}`);
      if (content !== null) assert.equal(fs.readFileSync(path.join(ext, "settings.json"), "utf8"), content, `${label} dryRun=${dryRun}`);
      else assert.equal(fs.existsSync(path.join(ext, "settings.json")), false, `${label} dryRun=${dryRun}`);
    }
  }
});

test("AC1.4: settings.json là symlink → sync, sync --dry-run và sync khi file đã khớp đều exit 1, stderr nêu symlink/junction, file đích không đổi", { skip: canFileSymlink ? false : "môi trường không tạo được symlink file (cần quyền)" }, () => {
  for (const content of [V1, generated(false)]) {
    for (const dryRun of [false, true]) {
      const root = tmp();
      const ext = fs.mkdtempSync(path.join(os.tmpdir(), "aip-perm-ext-"));
      dirs.push(ext);
      put(path.join(ext, "real.json"), content);
      fs.mkdirSync(path.join(root, ".claude"));
      fs.symlinkSync(path.join(ext, "real.json"), settingsOf(root), "file");
      linkErr(cmd("sync", root, { dryRun }));
      assert.equal(fs.readFileSync(path.join(ext, "real.json"), "utf8"), content);
    }
  }
});

test("AC1.4: status vẫn chỉ đọc khi .claude là junction, không báo lỗi link", () => {
  const root = tmp();
  const ext = fs.mkdtempSync(path.join(os.tmpdir(), "aip-perm-ext-"));
  dirs.push(ext);
  put(path.join(ext, "settings.json"), V1);
  fs.symlinkSync(ext, path.join(root, ".claude"), "junction");
  const r = cmd("status", root);
  assert.equal(r.code, 0, r.err);
  assert.doesNotMatch(r.err, /symlink|junction/);
});

test("AC6.1: status chỉ đọc: in nguồn policy, số rule từng mảng, rule aip thiếu; policy mặc định không khai khoá native nên không báo lệch; không ghi hay tạo file", () => {
  const root = tmp();
  put(settingsOf(root), JSON.stringify({ permissions: { ask: ["WebFetch", "Bash(rm -rf tmp *)"], sandbox: { enabled: true } } }));
  const before = fs.statSync(settingsOf(root)).mtimeMs;
  const bytes = fs.readFileSync(settingsOf(root));
  const r = cmd("status", root);
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /core\/permissions\/policy\.json/);
  assert.match(r.out, /version 2/);
  assert.match(r.out, /allow: 0\/8/);
  assert.match(r.out, /thiếu: Bash\(ls \*\)/);
  assert.doesNotMatch(r.out, /sandbox/);
  assert.deepEqual(fs.readFileSync(settingsOf(root)), bytes);
  assert.equal(fs.statSync(settingsOf(root)).mtimeMs, before);
  const none = tmp();
  assert.equal(cmd("status", none).code, 0);
  assert.equal(fs.existsSync(path.join(none, ".claude")), false);
});

test("AC6.2: status khi không có file hoặc JSON hỏng vẫn exit 0 và nói rõ; lỗi đọc FS khác ENOENT → exit 1", () => {
  const none = tmp();
  assert.match(cmd("status", none).out, /không có file/);
  const bad = tmp();
  put(settingsOf(bad), "không phải json");
  const r = cmd("status", bad);
  assert.equal(r.code, 0);
  assert.match(r.out, /JSON|hỏng/);
  const dirAsFile = tmp();
  fs.mkdirSync(settingsOf(dirAsFile), { recursive: true });
  assert.equal(cmd("status", dirAsFile).code, 1);
});

test("AC6.3 + AC1.7: subcommand lạ hoặc thiếu → exit 2 kèm cách dùng; CLI từ chối -g, đối số thừa, sub lạ và không ghi gì", () => {
  const root = tmp();
  assert.equal(cmd("bogus", root).code, 2);
  assert.match(cmd(undefined, root).err, /aip permissions sync\|status \[--dry-run\]/);
  const run = (...args) => spawnSync("node", [CLI, "permissions", ...args], { cwd: root, encoding: "utf8" });
  for (const args of [["sync", "-g"], ["sync", "--global"], ["bogus"], [], ["sync", "extra"], ["status", "extra"]]) {
    const r = run(...args);
    assert.equal(r.status, 2, args.join(" "));
    assert.match(r.stderr, /aip permissions sync\|status/);
  }
  assert.equal(fs.existsSync(settingsOf(root)), false);
  assert.equal(run("sync", "--dry-run").status, 0);
  assert.equal(fs.existsSync(settingsOf(root)), false);
  assert.equal(run("sync").status, 0);
  assert.equal(fs.readFileSync(settingsOf(root), "utf8"), generated(false));
});

test("review T4 F1: --dry-run chỉ hợp lệ với aip permissions; lệnh khác từ chối bằng exit 2 và không chạy", () => {
  const root = tmp();
  for (const args of [["mode", "status", "--dry-run"], ["mode", "confined", "--dry-run"], ["init", "--dry-run"]]) {
    const r = spawnSync("node", [CLI, ...args], { cwd: root, encoding: "utf8" });
    assert.equal(r.status, 2, args.join(" "));
    assert.match(r.stderr, /--dry-run/);
  }
  assert.equal(fs.existsSync(gateOf(root)), false);
});

test("review T4 F2: status nêu rule aip thừa (mảng lỏng hơn policy hoặc biến thể allowEnvFiles) mà sync sẽ gỡ", () => {
  const root = tmp();
  put(gateOf(root), JSON.stringify({ allowEnvFiles: true }));
  put(settingsOf(root), JSON.stringify({ permissions: { deny: ["Read(.env)", "Read(mine.txt)"], allow: ["Bash(git push *)"] } }));
  const r = cmd("status", root);
  assert.match(r.out, /deny: 0\/0 — thừa: Read\(\.env\)/);
  assert.match(r.out, /allow: .*thừa: Bash\(git push \*\)/);
  assert.doesNotMatch(r.out, /Read\(mine\.txt\)/);
});

test("AC1.1 + AC6.1: rule policy bị người dùng siết sang mảng chặt hơn không bị báo thừa; status không báo thiếu rule mà sync sẽ không thêm", () => {
  const root = tmp();
  const f = buildClaudePermissions(POLICY).permissions;
  put(settingsOf(root), JSON.stringify({ permissions: { deny: [...f.deny, "Bash(git push *)", "Bash(cat *)"], ask: f.ask.filter((x) => x !== "Bash(git push *)"), allow: f.allow.filter((x) => x !== "Bash(cat *)") } }));
  const r = cmd("status", root);
  assert.equal(r.code, 0, r.err);
  assert.doesNotMatch(r.out, /thiếu|thừa/);
  assert.match(r.out, /ask: 6\/6 — đã ở mảng chặt hơn: Bash\(git push \*\)/);
  assert.match(r.out, /allow: 7\/7 — đã ở mảng chặt hơn: Bash\(cat \*\)/);
  const bytes = fs.readFileSync(settingsOf(root));
  assert.match(cmd("sync", root).out, /không có thay đổi/);
  assert.deepEqual(fs.readFileSync(settingsOf(root)), bytes);
});

test("review T4 F3/F4: bản rỗng có BOM ở confined vẫn được nhận là bản rỗng; status nói rõ bản rỗng", () => {
  const root = tmp();
  put(gateOf(root), JSON.stringify({ mode: "confined" }));
  const bom = "﻿" + EMPTY_PERMISSIONS;
  put(settingsOf(root), bom);
  const r = cmd("sync", root);
  assert.equal(r.code, 0, r.err);
  assert.equal(fs.readFileSync(settingsOf(root), "utf8"), bom);
  assert.match(r.out, /aip mode guarded/);
  assert.match(cmd("status", root).out, /bản rỗng/);
});

test("review T4 F5: allowEnvFiles bỏ rule .env chỉ khi aip-gate.json không bị git theo dõi", () => {
  const free = tmp();
  put(gateOf(free), JSON.stringify({ allowEnvFiles: true }));
  assert.equal(cmd("sync", free).code, 0);
  assert.deepEqual(JSON.parse(fs.readFileSync(settingsOf(free), "utf8")).permissions.deny, []);
  const tracked = tmp();
  put(gateOf(tracked), JSON.stringify({ allowEnvFiles: true }));
  execFileSync("git", ["add", "-f", ".claude/aip-gate.json"], { cwd: tracked });
  assert.equal(cmd("sync", tracked).code, 0);
  assert.ok(JSON.parse(fs.readFileSync(settingsOf(tracked), "utf8")).permissions.deny.includes("Read(.env)"));
});

test("review T4 AC1.2: diff mỗi mảng có dòng tổng +thêm -xoá =giữ", () => {
  const root = tmp();
  put(settingsOf(root), V1);
  const r = cmd("sync", root);
  assert.match(r.out, /^allow: \+8 -0 =0$/m);
  assert.match(r.out, /^deny: \+3 -0 =2$/m);
});

// AC8.2, AC8.3, AC8.4 kiểm bằng lệnh, không phải unit test: npm run build + node cli/lib/versions.mjs --lock + validate --build --only versions;
// npm test ở clone sạch; check-request.mjs trên thư mục request. Ghi ID ở đây để check-request truy vết AC sang test.
test("AC7.1: spec hooks-gates còn R1–R31 liên tiếp, không R nào bị xoá", () => {
  const spec = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "docs", "specs", "hooks-gates", "spec.md"), "utf8");
  const ids = [...spec.matchAll(/^- \*\*hooks-gates\/R(\d+)\*\*/gm)].map((m) => Number(m[1]));
  const sorted = [...new Set(ids)].sort((a, b) => a - b);
  assert.ok(sorted.length >= 31 && sorted.every((n, i) => n === i + 1), "R1–R31 phải còn đủ và liên tiếp");
});

test("audit F4: diff không in nguyên ký tự điều khiển của rule người dùng", () => {
  const root = tmp();
  put(settingsOf(root), JSON.stringify({ permissions: { deny: ["Bash(echo \u001b]52;c;eA==\u0007 *)"] } }));
  const r = cmd("sync", root, { dryRun: true });
  assert.equal(r.code, 0, r.err);
  assert.doesNotMatch(r.out, /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/);
  assert.match(r.out, /Bash\(echo \\x1b\]52;c;eA==\\x07 \*\)/);
});

test("AC1.1: policy khai cùng một rule ở hai nhóm thì lấy mảng chặt nhất làm mức policy, sync không thêm rule vào mảng lỏng hơn", () => {
  const policy = {
    version: 2,
    groups: {
      secrets: { action: "deny", rules: ["Read(.env)"] },
      git_push: { action: "ask", rules: ["Bash(git push *)"] },
      network: { action: "ask", rules: ["Bash(git push *)"] },
      production_deploy: { action: "ask", rules: ["Bash(kubectl apply *)"] },
      allow: { action: "allow", rules: ["Bash(ls *)"] },
    },
  };
  const r = syncSettings("{}", policy, {});
  const out = JSON.parse(r.text).permissions;
  assert.equal(out.ask.filter((x) => x === "Bash(git push *)").length, 1);
  assert.deepEqual(syncSettings(r.text, policy, {}).diff.ask.added, []);
});

// Truy vết: AC3.2 phủ bởi test/contract/92-permissions.contract.mjs; AC4.2 phủ bởi test/init.test.mjs (init --full với allowEnvFiles);
// AC8.1 phủ bởi các pin docs 23-agent-permissions và 99-permission-modes-standard (validate --only 23-agent-permissions).

// ── aip-gate theo tầng (request 2026-12-18-aip-gate-layered): khối gate hiệu lực của `aip permissions status|sync`.
import { init as initProject } from "../cli/lib/init.mjs";
const layered = () => {
  const D = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "aip-perm-gl-")));
  dirs.push(D);
  const repo = (name) => { const r = path.join(D, name); fs.mkdirSync(r); execFileSync("git", ["init", "-q"], { cwd: r }); return r; };
  return { D, G: path.join(D, "home", ".claude", "aip-gate.json"), BE: repo("be"), repo };
};
const lines = (r) => r.out.split("\n");
// Khối gate: dòng tiêu đề rồi các dòng thụt hai dấu cách ngay sau nó.
const gateBlock = (r, root) => {
  const l = lines(r);
  const i = l.indexOf(`Gate hiệu lực tại ${root}`);
  assert.ok(i >= 0, r.out);
  const out = [];
  for (let k = i + 1; k < l.length && l[k].startsWith("  "); k++) out.push(l[k].trim());
  return out;
};
const SECRET_RULES = loadPolicy().groups.secrets.rules;

test("AC4.1/AC4.2: status in khối gate hiệu lực theo tầng kèm nguồn; ngoài git không có dòng project; không có file global thì chỉ thêm một dòng", () => {
  const { D, G, BE } = layered();
  const R1 = path.join(D, "r1"), R2 = path.join(D, "r2");
  put(G, JSON.stringify({ mcpDeny: ["a"], scopes: { [D]: { allowEnvFiles: true, fullRoots: [R1] } } }));
  put(gateOf(BE), JSON.stringify({ mode: "confined", fullRoots: [R2], mcpDeny: ["b"] }));
  const r = cmd("status", BE, { globalFile: G });
  assert.equal(r.code, 0, r.err);
  const block = gateBlock(r, BE);
  assert.equal(block.length, 4, block.join("\n"));
  assert.ok(block.includes(`allowEnvFiles = true [scope ${D}]`), block.join("\n"));
  assert.ok(block.some((l) => /^mode = "confined" \[project .*aip-gate\.json\]$/.test(l)), block.join("\n"));
  assert.ok(block.includes(`fullRoots = ${JSON.stringify([R1, R2])} [scope ${D} + project]`), block.join("\n"));
  assert.ok(block.includes('mcpDeny = ["a","b"] [global + project]'), block.join("\n"));
  assert.ok(lines(r).indexOf(`Gate hiệu lực tại ${BE}`) < lines(r).findIndex((l) => l.startsWith("Nguồn policy")), "khối gate đứng trước phần policy");

  const out = cmd("status", D, { globalFile: G });
  assert.equal(out.code, 0, out.err);
  const b2 = gateBlock(out, D);
  assert.ok(b2.includes(`allowEnvFiles = true [scope ${D}]`), b2.join("\n"));
  assert.ok(!b2.some((l) => l.includes("[project")), b2.join("\n"));

  const none = path.join(D, "khong-co", "aip-gate.json");
  const r3 = cmd("status", BE, { globalFile: none });
  const old = cmd("status", BE, { globalFile: null });
  assert.equal(r3.code, 0, r3.err);
  assert.equal(lines(r3)[0], `Không có file global (${none})`);
  assert.equal(lines(r3).slice(1).join("\n"), old.out);
});

test("AC4.3 + AC1.3: status liệt kê khoá bị bỏ qua theo tầng và lý do, gồm khoá scope sai", () => {
  const { D, G, BE } = layered();
  put(G, JSON.stringify({ mode: "open", scopes: { [D]: { stopGate: "x" }, "tuong-doi/x": {} } }));
  put(gateOf(BE), JSON.stringify({ allowEnvFiles: true }));
  execFileSync("git", ["add", "-f", ".claude/aip-gate.json"], { cwd: BE });
  const r = cmd("status", BE, { globalFile: G });
  assert.equal(r.code, 0, r.err);
  const line = lines(r).find((l) => l.startsWith("Khoá bị bỏ qua:"));
  assert.ok(line, r.out);
  for (const part of ["mode [global: tầng global không nhận mode]", "allowEnvFiles [project: đang được git theo dõi]", `stopGate [scope ${D}: sai kiểu, cần boolean]`, "scopes.tuong-doi/x [global: "]) {
    assert.ok(line.includes(part), `${part}\n${line}`);
  }
});

test("AC1.4: file global hỏng → status và sync exit 1, stderr nêu file, không ghi", () => {
  const { G, BE } = layered();
  put(G, "{ hỏng");
  for (const sub of ["status", "sync"]) {
    const r = cmd(sub, BE, { globalFile: G });
    assert.equal(r.code, 1, `${sub}: ${r.out}`);
    assert.ok(r.err.includes(G), r.err);
  }
  assert.equal(fs.existsSync(path.join(BE, ".claude")), false);
});

test("AC4.5: allowEnvFiles từ scope không bỏ rule secrets khi sync/init --full; status nhắc nguồn scope", () => {
  const { D, G, BE, repo } = layered();
  put(G, JSON.stringify({ scopes: { [D]: { allowEnvFiles: true } } }));
  assert.equal(cmd("sync", BE, { globalFile: G }).code, 0);
  const BE2 = repo("be2");
  initProject({ root: BE2, full: true });
  for (const root of [BE, BE2]) {
    const deny = JSON.parse(fs.readFileSync(settingsOf(root), "utf8")).permissions.deny;
    assert.equal(SECRET_RULES.filter((x) => deny.includes(x)).length, 4, `${root}: ${deny}`);
  }
  const r = cmd("status", BE, { globalFile: G });
  assert.equal(r.code, 0, r.err);
  assert.ok(lines(r).some((l) => l.includes("allowEnvFiles") && l.includes(`scope ${D}`) && l.includes("secrets") && !l.startsWith("  ")), r.out);
});
