import "./long-tmpdir.mjs";
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parse } from "../cli/lib/args.mjs";
import { resolveLayered } from "../core/hooks/scripts/gate-file.mjs";
import { runGateCommand } from "../cli/lib/gate-dispatch.mjs";
import { runMode } from "../cli/lib/mode.mjs";
import { scopeKeyOf, applyScope, runScopeSet, runScopeUnset, runScopeStatus, runScopes } from "../cli/lib/scope-cli.mjs";

const dirs = [];
const tmp = (prefix = "aip-scope-") => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  dirs.push(d);
  return d;
};
after(() => { for (const d of dirs) fs.rmSync(d, { recursive: true, force: true }); });

const fwd = (p) => p.replace(/\\/g, "/");
const WIN = process.platform === "win32";

test("AC1.4: scopeKeyOf từ chối đường dẫn sai, thư mục không tồn tại, file thường", () => {
  const home = tmp("aip-home-");
  const file = path.join(tmp(), "f.txt");
  fs.writeFileSync(file, "x");
  const bad = [
    ["be", "tương đối"],
    ["~/x", "~"],
    ["\\\\host\\share", "UNC"],
    ["$HOME/x", "biến"],
    [path.join(tmp(), "khong-ton-tai"), "không tồn tại"],
    [file, "file thường"],
    [path.parse(os.tmpdir()).root, "gốc ổ đĩa"],
    [home, "home"],
    [`${path.parse(os.tmpdir()).root}a/..`, "dẫn về gốc ổ đĩa"],
    ...(WIN ? [["/Work/DAPS", "thiếu ổ"], ["/e/Work", "MSYS"], ["E:", "ổ không có /"], ["E:x", "ổ + đường dẫn tương đối theo ổ"], ["\\\\?\\E:\\x", "tiền tố \\\\?\\"]] : []),
  ];
  for (const [dir, why] of bad) {
    const r = scopeKeyOf(dir, { home });
    assert.ok(r.error, `${why}: phải báo lỗi`);
    assert.equal(r.code, 2, `${why}: mã 2`);
    assert.equal(r.key, undefined);
  }
  // Đường dẫn dẫn về gốc ổ chỉ qua khi --yes, và khoá ra là chính gốc ổ.
  const dotdot = `${path.parse(os.tmpdir()).root}a/..`;
  assert.equal(scopeKeyOf(dotdot, { home, yes: true, mustExist: false }).key, fwd(path.parse(os.tmpdir()).root));
});

test("AC1.4: --yes cho phép gốc ổ đĩa và home, khoá giữ dạng hợp lệ", () => {
  const home = tmp("aip-home-");
  const h = scopeKeyOf(home, { home, yes: true });
  assert.equal(h.key, fwd(path.resolve(home)));
  const root = path.parse(os.tmpdir()).root;
  const r = scopeKeyOf(root, { home, yes: true });
  assert.ok(r.key && !r.error, "gốc ổ đĩa qua với yes");
  assert.ok(r.key.endsWith("/"), "gốc giữ dấu / cuối để resolver nhận");
});

test("AC1.3: scopeKeyOf chuẩn hoá: dấu gạch xuôi, bỏ / cuối, giữ hoa thường gõ; unset không cần thư mục tồn tại", () => {
  const home = tmp("aip-home-");
  const d = tmp();
  const r = scopeKeyOf(`${d}${path.sep}`, { home });
  assert.equal(r.key, fwd(d));
  const gone = path.join(d, "da-xoa");
  assert.equal(scopeKeyOf(gone, { home }).code, 2);
  assert.equal(scopeKeyOf(gone, { home, mustExist: false }).key, fwd(gone));
});

// Khoá có ổ đĩa chỉ tuyệt đối trên win32; posix bỏ ổ để resolver không loại khoá mẫu.
const A = (k) => (WIN ? k : k.replace(/^[A-Za-z]:/, ""));

const BASE = () => ({
  mcpDeny: ["a"],
  allowEnvFiles: false,
  futureKey: 1,
  scopes: { [A("X:/other")]: { fullRoots: ["r"] }, [A("D:/proj")]: { stopGate: false } },
});

test("AC1.2: applyScope giữ khoá khác, thứ tự khoá và mục scope khác; chỉ đổi khoá patch của mục", () => {
  const before = BASE();
  const r = applyScope(before, { key: A("D:/proj"), patch: { mode: "confined" } });
  assert.deepEqual(Object.keys(r.config), ["mcpDeny", "allowEnvFiles", "futureKey", "scopes"]);
  assert.deepEqual(Object.keys(r.config.scopes), [A("X:/other"), A("D:/proj")]);
  assert.deepEqual(r.config.scopes[A("D:/proj")], { stopGate: false, mode: "confined" });
  assert.deepEqual(r.config.scopes[A("X:/other")], { fullRoots: ["r"] });
  assert.equal(r.config.futureKey, 1);
  assert.equal(r.changed, true);
  assert.deepEqual(before, BASE(), "không đổi đối tượng đầu vào");
});

test("AC1.2: applyScope thêm mục mới ở cuối scopes, tạo scopes khi thiếu", () => {
  const r = applyScope(BASE(), { key: A("D:/new"), patch: { mode: "open" } });
  assert.deepEqual(Object.keys(r.config.scopes), [A("X:/other"), A("D:/proj"), A("D:/new")]);
  const empty = applyScope({ mcpDeny: ["a"] }, { key: A("D:/new"), patch: { mode: "open" } });
  assert.deepEqual(Object.keys(empty.config), ["mcpDeny", "scopes"]);
  assert.deepEqual(empty.config.scopes, { [A("D:/new")]: { mode: "open" } });
});

test("AC1.3: applyScope cập nhật đúng khoá viết khác (hoa thường, dấu gạch, / cuối), không tạo mục thứ hai", () => {
  const stored = WIN ? "D:\\Proj\\" : "/Proj\\";
  const cfg = { scopes: { [stored]: { mode: "open" } } };
  const k = WIN ? "d:/proj" : "/Proj";
  const r = applyScope(cfg, { key: k, patch: { mode: "confined" } });
  assert.equal(Object.keys(r.config.scopes).length, 1);
  assert.equal(r.existingKey, stored);
  assert.equal(r.config.scopes[stored].mode, "confined");
});

test("AC1.3: applyScope ném lỗi khi hai khoá trùng sau chuẩn hoá, nêu cả hai", () => {
  const cfg = { scopes: { [A("D:/proj")]: { mode: "open" }, [A("D:/proj/")]: { mode: "confined" } } };
  assert.throws(() => applyScope(cfg, { key: A("D:/proj"), patch: { mode: "open" } }), (e) => e.message.includes(A("D:/proj")) && e.message.includes(A("D:/proj/")));
  assert.throws(() => applyScope(cfg, { key: A("D:/proj"), remove: true }), /trùng/);
});

test("AC1.3: applyScope ném lỗi khi scopes không phải đối tượng", () => {
  assert.throws(() => applyScope({ scopes: [1] }, { key: A("D:/p"), patch: { mode: "open" } }), /scopes/);
});

test("AC1.8: guarded ghi tường minh, env off ghi false, giữ khoá khác của mục", () => {
  const cfg = { scopes: { [A("D:/p")]: { mode: "open", allowEnvFiles: true } } };
  const g = applyScope(cfg, { key: A("D:/p"), patch: { mode: "guarded" } });
  assert.deepEqual(g.config.scopes[A("D:/p")], { mode: "guarded", allowEnvFiles: true });
  const e = applyScope(cfg, { key: A("D:/p"), patch: { allowEnvFiles: false } });
  assert.deepEqual(e.config.scopes[A("D:/p")], { mode: "open", allowEnvFiles: false });
});

test("AC1.8: unset gỡ cả mục và liệt kê khoá đã gỡ; không có mục thì không đổi", () => {
  const cfg = { scopes: { [A("D:/p")]: { mode: "open", allowEnvFiles: true }, [A("D:/q")]: {} } };
  const r = applyScope(cfg, { key: A("D:/p"), remove: true });
  assert.deepEqual(r.removedKeys, ["mode", "allowEnvFiles"]);
  assert.deepEqual(Object.keys(r.config.scopes), [A("D:/q")]);
  assert.equal(r.changed, true);
  const none = applyScope(cfg, { key: A("D:/zzz"), remove: true });
  assert.equal(none.changed, false);
  assert.deepEqual(none.removedKeys, []);
});

test("AC1.3: applyScope bỏ qua khoá resolver loại (tương đối, ~) khi tìm mục hiện có, không khớp nhầm theo cwd", () => {
  const key = fwd(path.resolve("proj"));
  const cfg = { scopes: { proj: { mode: "open" }, "~/x": { mode: "open" } } };
  const r = applyScope(cfg, { key, patch: { mode: "confined" } });
  assert.equal(r.existingKey, null);
  assert.deepEqual(r.config.scopes.proj, { mode: "open" });
  assert.deepEqual(r.config.scopes[key], { mode: "confined" });
  const rm = applyScope(cfg, { key, remove: true });
  assert.equal(rm.changed, false);
});

test("AC1.4: scopeKeyOf (win32) từ chối tên 8.3 và đoạn kết thúc bằng dấu cách hoặc chấm; tên thật có ~số được nhận", (t) => {
  if (!WIN) { t.skip("chỉ áp cho win32"); return; }
  const home = tmp("aip-home-");
  const d = tmp();
  const long = path.join(d, "LongDirName");
  fs.mkdirSync(long);
  fs.mkdirSync(path.join(d, "build~2"));
  assert.ok(scopeKeyOf(long, { home }).key);
  assert.ok(scopeKeyOf(path.join(d, "build~2"), { home }).key, "tên thật build~2 không phải 8.3");
  assert.ok(scopeKeyOf(`${long}.`, { home, mustExist: false }).error);
  assert.ok(scopeKeyOf(`${long} `, { home, mustExist: false }).error, "dấu cách cuối đoạn cuối");
  assert.ok(scopeKeyOf(path.join(d, "Long ", "x"), { home, mustExist: false }).error);
  const short = path.join(process.env.SystemDrive + "\\", "PROGRA~1");
  if (fs.existsSync(short)) assert.ok(/8\.3/.test(scopeKeyOf(short, { home }).error), "tên 8.3 thật");
});

// ---- Task 2: runScopeSet / runScopeUnset ----
const cap = () => {
  const o = [];
  const e = [];
  return { out: (l = "") => o.push(String(l)), err: (l = "") => e.push(String(l)), o, e, text: () => o.join("\n"), errText: () => e.join("\n") };
};
const gfile = () => path.join(tmp("aip-g-"), ".claude", "aip-gate.json");
const putG = (g, obj) => { fs.mkdirSync(path.dirname(g), { recursive: true }); fs.writeFileSync(g, typeof obj === "string" ? obj : JSON.stringify(obj, null, 2) + "\n"); };
const readG = (g) => JSON.parse(fs.readFileSync(g, "utf8"));
const REAL = { readFileSync: fs.readFileSync, writeFileSync: fs.writeFileSync, renameSync: fs.renameSync, unlinkSync: fs.unlinkSync, mkdirSync: fs.mkdirSync };

test("AC1.1: set tạo file global từ chưa có, nêu đường dẫn, điều kiện bypassPermissions, hiệu lực; đổi mode giữ một khoá", () => {
  const G = gfile();
  const D = tmp();
  const c = cap();
  assert.equal(runScopeSet({ mode: "open" }, { dir: D, globalFile: G, out: c.out, err: c.err }), 0, c.errText());
  assert.deepEqual(readG(G), { scopes: { [fwd(D)]: { mode: "open" } } });
  const text = c.text();
  assert.ok(text.includes(G), "nêu đường dẫn file global");
  assert.ok(text.includes("chỉ có hiệu lực khi phiên chạy bypassPermissions"));
  assert.ok(text.includes(`mode = "open" [scope ${fwd(D)}]`), "dòng hiệu lực nêu nguồn scope");
  const c2 = cap();
  assert.equal(runScopeSet({ mode: "confined" }, { dir: D, globalFile: G, out: c2.out, err: c2.err }), 0);
  assert.deepEqual(readG(G), { scopes: { [fwd(D)]: { mode: "confined" } } });
  assert.ok(!fs.readdirSync(path.dirname(G)).some((f) => f.endsWith(".tmp")), "không để file tạm");
});

test("AC1.9: confined/open và env on có cảnh báo repo clone dưới scope; hiệu lực nêu nguồn", () => {
  const G = gfile();
  const D = tmp();
  const c = cap();
  runScopeSet({ allowEnvFiles: true }, { dir: D, globalFile: G, out: c.out, err: c.err });
  const text = c.text();
  assert.ok(text.includes("nhận quyền của scope"), "cảnh báo repo clone dưới scope");
  assert.ok(text.includes(`Gate hiệu lực tại`), "khối hiệu lực");
  assert.ok(text.includes(`allowEnvFiles = true [scope ${fwd(D)}]`));
});

test("AC1.5: --dry-run in nội dung scope, không ghi file, không tạo thư mục .claude", () => {
  const G = gfile();
  const D = tmp();
  const c = cap();
  assert.equal(runScopeSet({ mode: "open" }, { dir: D, globalFile: G, dryRun: true, out: c.out, err: c.err }), 0);
  assert.ok(c.text().includes('"mode": "open"'));
  assert.ok(!fs.existsSync(path.dirname(G)), "thư mục .claude không được tạo");
  putG(G, { mcpDeny: ["a"] });
  const before = fs.readFileSync(G);
  runScopeSet({ mode: "open" }, { dir: D, globalFile: G, dryRun: true, out: cap().out, err: cap().err });
  assert.ok(before.equals(fs.readFileSync(G)), "file có sẵn không đổi byte");
});

test("AC1.6: lỗi đổi tên → exit 1, file giữ nguyên byte, không còn file tạm", () => {
  const G = gfile();
  const D = tmp();
  putG(G, { mcpDeny: ["a"] });
  const before = fs.readFileSync(G);
  const c = cap();
  const code = runScopeSet({ mode: "open" }, { dir: D, globalFile: G, out: c.out, err: c.err, fsApi: { ...REAL, renameSync: () => { throw new Error("boom"); } } });
  assert.equal(code, 1);
  assert.ok(c.errText().includes("boom"));
  assert.ok(before.equals(fs.readFileSync(G)));
  assert.ok(!fs.readdirSync(path.dirname(G)).some((f) => f.endsWith(".tmp")));
});

test("AC1.6: nội dung file đổi giữa lúc đọc và lúc đổi tên → exit 1, không ghi", () => {
  const G = gfile();
  const D = tmp();
  putG(G, { mcpDeny: ["a"] });
  const before = fs.readFileSync(G);
  let reads = 0;
  const fsApi = { ...REAL, readFileSync: (f, ...a) => { const r = REAL.readFileSync(f, ...a); return String(f) === G && ++reads >= 2 ? r + " " : r; } };
  const c = cap();
  assert.equal(runScopeSet({ mode: "open" }, { dir: D, globalFile: G, out: c.out, err: c.err, fsApi }), 1);
  assert.ok(c.errText().includes("đổi"), c.errText());
  assert.ok(before.equals(fs.readFileSync(G)));
  assert.ok(!fs.readdirSync(path.dirname(G)).some((f) => f.endsWith(".tmp")));
});

test("AC1.6: file global là symlink → exit 1, đích không đổi", (t) => {
  const real = path.join(tmp("aip-real-"), "real.json");
  fs.writeFileSync(real, "{}\n");
  const G = gfile();
  fs.mkdirSync(path.dirname(G), { recursive: true });
  try { fs.symlinkSync(real, G); } catch { t.skip("không tạo được symlink trên máy này"); return; }
  const c = cap();
  assert.equal(runScopeSet({ mode: "open" }, { dir: tmp(), globalFile: G, out: c.out, err: c.err }), 1);
  assert.equal(fs.readFileSync(real, "utf8"), "{}\n");
});

test("AC1.7: file global hỏng → exit 1, stderr nêu đường dẫn, không ghi", () => {
  for (const bad of ["{ hỏng", "[1]"]) {
    const G = gfile();
    putG(G, bad);
    const c = cap();
    assert.equal(runScopeSet({ mode: "open" }, { dir: tmp(), globalFile: G, out: c.out, err: c.err }), 1);
    assert.ok(c.errText().includes(G));
    assert.equal(fs.readFileSync(G, "utf8"), bad);
  }
});

test("AC1.7: mode ở cấp cao nhất giữ nguyên, có cảnh báo bị bỏ qua; mọi khoá ngoài mục scope không đổi", () => {
  const G = gfile();
  const D = tmp();
  putG(G, { mode: "open", mcpDeny: ["a"], futureKey: 1 });
  const c = cap();
  assert.equal(runScopeSet({ allowEnvFiles: true }, { dir: D, globalFile: G, out: c.out, err: c.err }), 0);
  const after = readG(G);
  assert.equal(after.mode, "open");
  assert.deepEqual({ ...after, scopes: undefined }, { mode: "open", mcpDeny: ["a"], futureKey: 1, scopes: undefined });
  assert.ok(c.text().includes("lệnh này không đụng tới"), "cảnh báo riêng về mode cấp cao nhất");
});

test("AC1.8: unset gỡ cả mục và liệt kê khoá; không có mục thì exit 0 không ghi", () => {
  const G = gfile();
  const D = tmp();
  putG(G, { scopes: { [fwd(D)]: { mode: "open", allowEnvFiles: true } } });
  const c = cap();
  assert.equal(runScopeUnset({ dir: D, globalFile: G, out: c.out, err: c.err }), 0);
  assert.ok(c.text().includes("mode") && c.text().includes("allowEnvFiles"));
  assert.deepEqual(readG(G).scopes, {});
  const before = fs.readFileSync(G);
  const c2 = cap();
  assert.equal(runScopeUnset({ dir: D, globalFile: G, out: c2.out, err: c2.err }), 0);
  assert.ok(c2.text().includes("Không có scope"));
  assert.ok(before.equals(fs.readFileSync(G)));
});

test("AC1.4: đường dẫn sai → exit 2, file global giữ nguyên byte", () => {
  const G = gfile();
  putG(G, { mcpDeny: ["a"] });
  const before = fs.readFileSync(G);
  for (const dir of ["be", "~/x", "$HOME/x", path.join(tmp(), "khong-ton-tai")]) {
    const c = cap();
    assert.equal(runScopeSet({ mode: "open" }, { dir, globalFile: G, out: c.out, err: c.err }), 2, dir);
    assert.ok(c.errText().length > 0);
  }
  assert.ok(before.equals(fs.readFileSync(G)));
});

test("AC1.6: thư mục .claude là junction/symlink → exit 1, đích không có file mới", (t) => {
  const base = tmp("aip-g-");
  const realDir = tmp("aip-real-");
  try { fs.symlinkSync(realDir, path.join(base, ".claude"), "junction"); } catch { t.skip("không tạo được junction trên máy này"); return; }
  const c = cap();
  assert.equal(runScopeSet({ mode: "open" }, { dir: tmp(), globalFile: path.join(base, ".claude", "aip-gate.json"), out: c.out, err: c.err }), 1);
  assert.deepEqual(fs.readdirSync(realDir), []);
});

test("AC1.9: mode confined/open có cảnh báo repo clone dưới scope; dòng hiệu lực nêu D", () => {
  const G = gfile();
  const D = tmp();
  const c = cap();
  runScopeSet({ mode: "confined" }, { dir: D, globalFile: G, out: c.out, err: c.err });
  const text = c.text();
  assert.ok(text.includes("nhận quyền của scope"));
  assert.ok(text.includes(`Gate hiệu lực tại ${path.resolve(D)}`));
  assert.ok(text.includes(`mode = "confined" [scope ${fwd(D)}]`));
});

test("AC1.7: unset qua I/O giữ khoá lạ và khoá cấp cao nhất", () => {
  const G = gfile();
  const D = tmp();
  putG(G, { mcpDeny: ["a"], futureKey: 1, scopes: { [fwd(D)]: { mode: "open" } } });
  assert.equal(runScopeUnset({ dir: D, globalFile: G, out: cap().out, err: cap().err }), 0);
  assert.deepEqual(readG(G), { mcpDeny: ["a"], futureKey: 1, scopes: {} });
});

test("AC1.6: wx thất bại vì file tạm có sẵn → exit 1, nêu đường dẫn file tạm (tên không đoán được), không xoá file đó, file global không đổi", () => {
  const G = gfile();
  const D = tmp();
  putG(G, { mcpDeny: ["a"] });
  const before = fs.readFileSync(G);
  let tmpFile = null;
  const fsApi = {
    ...REAL,
    writeFileSync: (f, data, opts) => {
      if (opts?.flag !== "wx") return REAL.writeFileSync(f, data, opts);
      tmpFile = String(f);
      REAL.writeFileSync(tmpFile, "của người khác");
      throw Object.assign(new Error("EEXIST: file already exists"), { code: "EEXIST" });
    },
  };
  const c = cap();
  assert.equal(runScopeSet({ mode: "open" }, { dir: D, globalFile: G, out: c.out, err: c.err, fsApi }), 1);
  assert.ok(tmpFile && tmpFile.startsWith(`${G}.`) && /\.[0-9a-f]{8}\.tmp$/.test(tmpFile), `tên file tạm có hậu tố ngẫu nhiên: ${tmpFile}`);
  assert.ok(c.errText().includes(tmpFile), c.errText());
  assert.equal(fs.readFileSync(tmpFile, "utf8"), "của người khác");
  assert.ok(before.equals(fs.readFileSync(G)));
});

// ---- Task 3: runScopeStatus / runScopes ----
test("AC2.1: status --scope in file global, mục khớp, scope bao phủ và gate hiệu lực; không ghi file", () => {
  const G = gfile();
  const D = tmp();
  const be = path.join(D, "be");
  fs.mkdirSync(be);
  putG(G, { scopes: { [fwd(D)]: { mode: "open" }, [fwd(be)]: { allowEnvFiles: true } } });
  const before = fs.readFileSync(G);
  const c = cap();
  assert.equal(runScopeStatus({ dir: be, globalFile: G, out: c.out, err: c.err }), 0, c.errText());
  const t = c.text();
  assert.ok(t.includes(G));
  assert.ok(t.includes('"allowEnvFiles": true'), "nội dung mục khớp");
  assert.ok(t.includes(`bao phủ`) && t.includes(fwd(D)), "scope bao phủ");
  assert.ok(t.includes("Gate hiệu lực tại"));
  assert.ok(t.includes(`mode = "open" [scope ${fwd(D)}]`));
  assert.ok(t.includes(`allowEnvFiles = true [scope ${fwd(be)}]`));
  assert.ok(before.equals(fs.readFileSync(G)), "không ghi file");
  const c2 = cap();
  assert.equal(runScopeStatus({ dir: path.join(be, "sub"), globalFile: G, out: c2.out, err: c2.err }), 0);
  assert.ok(c2.text().includes("Không có scope tại"));
  assert.ok(c2.text().includes(fwd(D)), "vẫn in scope bao phủ");
});

test("AC2.1: status --scope khi thiếu file global và khi file hỏng", () => {
  const G = gfile();
  const c = cap();
  assert.equal(runScopeStatus({ dir: tmp(), globalFile: G, out: c.out, err: c.err }), 0);
  assert.ok(c.text().includes("Không có file global"));
  putG(G, "[1]");
  const c2 = cap();
  assert.equal(runScopeStatus({ dir: tmp(), globalFile: G, out: c2.out, err: c2.err }), 1);
  assert.ok(c2.errText().includes(G));
});

test("AC2.2: scopes liệt kê mỗi scope một dòng; khoá sai ở dòng Khoá bị bỏ qua kèm lý do", () => {
  const G = gfile();
  const D = tmp();
  const E = tmp();
  putG(G, { scopes: { [fwd(D)]: { mode: "open", allowEnvFiles: true }, [fwd(E)]: { stopGate: false }, rel: { mode: "open" } } });
  const before = fs.readFileSync(G);
  const c = cap();
  assert.equal(runScopes({ globalFile: G, out: c.out, err: c.err }), 0, c.errText());
  const lines = c.o;
  const dLine = lines.find((l) => l.includes(fwd(D)) && !l.startsWith("Khoá bị bỏ qua"));
  assert.ok(dLine && dLine.includes("mode=open") && dLine.includes("allowEnvFiles"), dLine);
  const eLine = lines.find((l) => l.includes(fwd(E)));
  assert.ok(eLine && eLine.includes("mode=-") && eLine.includes("stopGate"), eLine);
  const skipped = lines.find((l) => l.startsWith("Khoá bị bỏ qua"));
  assert.ok(skipped && skipped.includes("rel"), skipped);
  assert.ok(before.equals(fs.readFileSync(G)));
});

test("AC2.2: scopes khi thiếu file global → Không có file global, exit 0", () => {
  const G = gfile();
  const c = cap();
  assert.equal(runScopes({ globalFile: G, out: c.out, err: c.err }), 0);
  assert.ok(c.text().includes("Không có file global"));
});

test("AC2.1: scope bao phủ in nông trước sâu, thư mục anh em cùng tiền tố không bao phủ", () => {
  const G = gfile();
  const D = tmp();
  const D2 = `${D}2`;
  fs.mkdirSync(D2);
  dirs.push(D2);
  const be = path.join(D, "be");
  fs.mkdirSync(be);
  putG(G, { scopes: { [fwd(be)]: { mode: "confined" }, [fwd(D)]: { mode: "open" }, [fwd(D2)]: { mode: "open" } } });
  const c = cap();
  runScopeStatus({ dir: path.join(be, "sub"), globalFile: G, out: c.out, err: c.err });
  const i = c.o.findIndex((l) => l.startsWith("Scope bao phủ"));
  assert.ok(i >= 0, "có khối bao phủ");
  const cover = c.o.slice(i + 1, i + 3);
  assert.ok(cover[0].includes(fwd(D)) && cover[1].includes(fwd(be)), cover.join(" | "));
  assert.ok(!c.o.slice(i, i + 4).some((l) => l.includes(fwd(D2))), "D2 không bao phủ be/sub");
});

test("AC2.2: scopes nêu lý do khoá bị bỏ qua, khoá trùng bị bỏ cả hai; status không in khoá trùng như scope hiệu lực", () => {
  const G = gfile();
  const D = tmp();
  putG(G, { mode: "open", scopes: { [fwd(D)]: { mode: "open" }, [`${fwd(D)}/`]: { mode: "confined" }, rel: { mode: "open" } } });
  const c = cap();
  assert.equal(runScopes({ globalFile: G, out: c.out, err: c.err }), 0);
  const skipped = c.o.find((l) => l.startsWith("Khoá bị bỏ qua"));
  assert.ok(/scopes\.rel \[.+\]/.test(skipped) && skipped.includes("trùng"), skipped);
  assert.ok(c.o.includes("Không có scope hợp lệ nào."));
  assert.ok(c.text().includes('"mode" ở cấp cao nhất'));
  const before = fs.readFileSync(G);
  const s = cap();
  runScopeStatus({ dir: D, globalFile: G, out: s.out, err: s.err });
  runScopeStatus({ dir: D, globalFile: G, out: s.out, err: s.err });
  assert.ok(s.text().includes("Không có scope tại"), "khoá trùng không phải mục hiệu lực");
  assert.ok(before.equals(fs.readFileSync(G)));
});

// ---- Task 4: runGateCommand ----
const gate = (argv, { cwd = tmp(), G } = {}) => {
  const c = cap();
  const code = runGateCommand(parse(argv), { cwd, globalFile: G, out: c.out, err: c.err });
  return { code, c };
};

test("AC1.8: dispatcher mode <tên> --scope, guarded tường minh, env on/off, unset", () => {
  const G = gfile();
  const D = tmp();
  const key = fwd(D);
  assert.equal(gate(["mode", "open", "--scope", D], { G }).code, 0);
  assert.deepEqual(readG(G).scopes[key], { mode: "open" });
  assert.equal(gate(["permissions", "env", "on", "--scope", D], { G }).code, 0);
  assert.deepEqual(readG(G).scopes[key], { mode: "open", allowEnvFiles: true });
  assert.equal(gate(["mode", "guarded", `--scope=${D}`], { G }).code, 0);
  assert.deepEqual(readG(G).scopes[key], { mode: "guarded", allowEnvFiles: true });
  assert.equal(gate(["permissions", "env", "off", "--scope", D], { G }).code, 0);
  assert.equal(readG(G).scopes[key].allowEnvFiles, false);
  const u = gate(["mode", "unset", "--scope", D], { G });
  assert.equal(u.code, 0);
  assert.deepEqual(readG(G).scopes, {});
  assert.ok(gate(["mode", "unset", "--scope", D], { G }).c.text().includes("Không có scope"));
});

test("AC1.8: dispatcher status --scope và scopes chỉ đọc, mode status không --scope giữ hành vi project", () => {
  const G = gfile();
  const D = tmp();
  gate(["mode", "confined", "--scope", D], { G });
  const before = fs.readFileSync(G);
  const s = gate(["mode", "status", "--scope", D], { G });
  assert.equal(s.code, 0);
  assert.ok(s.c.text().includes(`mode = "confined" [scope ${fwd(D)}]`));
  assert.equal(gate(["mode", "scopes"], { G }).code, 0);
  assert.ok(before.equals(fs.readFileSync(G)));
  const repo = tmp("aip-repo-");
  execFileSync("git", ["init", "-q"], { cwd: repo });
  const p = gate(["mode", "status"], { G, cwd: repo });
  assert.equal(p.code, 0);
  assert.ok(p.c.text().includes("Chế độ:"), p.c.text());
});

test("AC5.4: dùng sai → exit 2, không ghi file global", () => {
  const G = gfile();
  const D = tmp();
  const bad = [
    ["mode", "high", "--scope", D],
    ["mode", "ask", "--scope", D],
    ["mode", "open", "extra", "--scope", D],
    ["mode", "unset"],
    ["mode", "scopes", "--scope", D],
    ["permissions", "env", "maybe", "--scope", D],
    ["permissions", "env", "on"],
    ["permissions", "env", "on", "off", "--scope", D],
    ["permissions", "sync", "--scope", D],
    ["permissions", "status", "--scope", D],
    ["mode", "open", "--dry-run"],
  ];
  for (const argv of bad) {
    const r = gate(argv, { G });
    assert.equal(r.code, 2, argv.join(" "));
    assert.ok(r.c.errText().length > 0, argv.join(" "));
  }
  assert.ok(!fs.existsSync(G), "không file nào được tạo");
});

test("AC5.4: -g với mode và permissions → exit 2 và nhắc --scope", () => {
  const G = gfile();
  for (const argv of [["mode", "open", "-g"], ["permissions", "status", "-g"], ["permissions", "env", "on", "--global"]]) {
    const r = gate(argv, { G });
    assert.equal(r.code, 2, argv.join(" "));
    assert.ok(r.c.errText().includes("--scope"), argv.join(" "));
  }
});

test("AC1.5: dispatcher --dry-run không ghi file global", () => {
  const G = gfile();
  const D = tmp();
  const r = gate(["mode", "open", "--scope", D, "--dry-run"], { G });
  assert.equal(r.code, 0);
  assert.ok(!fs.existsSync(G));
  assert.equal(gate(["permissions", "env", "on", "--scope", D, "--dry-run"], { G }).code, 0);
  assert.ok(!fs.existsSync(G));
});

test("AC1.4: thư mục home bị từ chối, thêm --yes thì qua", () => {
  const G = gfile();
  const home = os.userInfo().homedir;
  assert.equal(gate(["mode", "open", "--scope", home], { G }).code, 2);
  assert.ok(!fs.existsSync(G));
  assert.equal(gate(["mode", "open", "--scope", home, "--yes"], { G }).code, 0);
  assert.ok(readG(G).scopes[fwd(path.resolve(home))]);
});

test("AC1.8: scope home ghi bằng --yes gỡ được bằng unset không cần --yes", () => {
  const G = gfile();
  const home = os.userInfo().homedir;
  assert.equal(gate(["mode", "open", "--scope", home, "--yes"], { G }).code, 0);
  assert.equal(gate(["mode", "unset", "--scope", home], { G }).code, 0);
  assert.deepEqual(readG(G).scopes, {});
});

test("AC5.4: --scope với lệnh ngoài mode/permissions → exit 2 qua CLI thật, không ghi file", () => {
  const cli = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "cli", "index.mjs");
  const cwd = tmp("aip-cwd-");
  for (const argv of [["autonomy", "high", "--scope", cwd], ["sync", "--scope", cwd, "--dry-run"], ["status", "--scope", cwd]]) {
    const r = spawnSync("node", [cli, ...argv], { cwd, encoding: "utf8" });
    assert.equal(r.status, 2, argv.join(" "));
    assert.match(r.stderr, /--scope/);
  }
  assert.ok(!fs.existsSync(path.join(cwd, ".claude")), "không ghi gì vào cwd");
});

test("AC1.8: unset mục ghim guarded hoặc allowEnvFiles=false cảnh báo quyền có thể áp lại; mục thường thì không", () => {
  const G = gfile();
  const D = tmp();
  putG(G, { scopes: { [fwd(D)]: { mode: "guarded" } } });
  const c = cap();
  assert.equal(runScopeUnset({ dir: D, globalFile: G, out: c.out, err: c.err }), 0);
  assert.ok(c.text().includes("ghim guarded"), c.text());
  putG(G, { scopes: { [fwd(D)]: { mode: "open" } } });
  const c2 = cap();
  runScopeUnset({ dir: D, globalFile: G, out: c2.out, err: c2.err });
  assert.ok(!c2.text().includes("ghim guarded"));
});

// ---- Task 5: aip mode guarded ở project khi scope đặt mode khác ----
const repoUnder = (D, name = "be") => {
  const r = path.join(D, name);
  fs.mkdirSync(r, { recursive: true });
  execFileSync("git", ["init", "-q"], { cwd: r });
  return r;
};
const projGate = (r) => path.join(r, ".claude", "aip-gate.json");

test("AC3.1: aip mode guarded ở project dưới scope open ghi guarded tường minh và status báo guarded từ file project", () => {
  const G = gfile();
  const D = tmp();
  const be = repoUnder(D);
  putG(G, { scopes: { [fwd(D)]: { mode: "open" } } });
  const c = cap();
  assert.equal(runMode("guarded", { root: be, globalFile: G, out: c.out, err: c.err }), 0, c.errText());
  assert.equal(JSON.parse(fs.readFileSync(projGate(be), "utf8")).mode, "guarded");
  assert.ok(c.text().includes("tường minh"), c.text());
  const s = cap();
  assert.equal(runMode("status", { root: be, globalFile: G, out: s.out, err: s.err }), 0);
  assert.ok(s.text().includes("Chế độ: guarded"), s.text());
  assert.ok(s.text().includes(projGate(be)), "nguồn là file project");
});

test("AC3.1: project đang confined dưới scope open → guarded vẫn ghi tường minh, giữ khoá khác", () => {
  const G = gfile();
  const D = tmp();
  const be = repoUnder(D);
  putG(G, { scopes: { [fwd(D)]: { mode: "open" } } });
  putG(projGate(be), { mode: "confined", mcpDeny: ["x"] });
  assert.equal(runMode("guarded", { root: be, globalFile: G, out: cap().out, err: cap().err }), 0);
  assert.deepEqual(JSON.parse(fs.readFileSync(projGate(be), "utf8")), { mode: "guarded", mcpDeny: ["x"] });
});

test("AC3.1: không scope nào đặt mode khác guarded → bỏ khoá mode như cũ", () => {
  for (const globalCfg of [null, { scopes: { "@D": { allowEnvFiles: true } } }, { scopes: { "@D": { mode: "guarded" } } }]) {
    const G = gfile();
    const D = tmp();
    const be = repoUnder(D);
    if (globalCfg) putG(G, JSON.parse(JSON.stringify(globalCfg).replace("@D", fwd(D))));
    putG(projGate(be), { mode: "confined", mcpDeny: ["x"] });
    assert.equal(runMode("guarded", { root: be, globalFile: G, out: cap().out, err: cap().err }), 0);
    assert.deepEqual(JSON.parse(fs.readFileSync(projGate(be), "utf8")), { mcpDeny: ["x"] }, JSON.stringify(globalCfg));
  }
});

test("AC3.1: scope sâu hơn đặt guarded thì scope nông open không buộc ghi tường minh", () => {
  const G = gfile();
  const D = tmp();
  const be = repoUnder(D);
  putG(G, { scopes: { [fwd(D)]: { mode: "open" }, [fwd(be)]: { mode: "guarded" } } });
  putG(projGate(be), { mode: "confined" });
  assert.equal(runMode("guarded", { root: be, globalFile: G, out: cap().out, err: cap().err }), 0);
  assert.equal(JSON.parse(fs.readFileSync(projGate(be), "utf8")).mode, undefined);
});

test("AC3.1: file project bị git theo dõi hoặc ngoài repo → không ghim vô hiệu, chỉ cảnh báo project vẫn nhận mode của scope", () => {
  const G = gfile();
  const D = tmp();
  putG(G, { scopes: { [fwd(D)]: { mode: "open" } } });
  const be = repoUnder(D);
  putG(projGate(be), { mode: "confined" });
  execFileSync("git", ["add", "-f", ".claude/aip-gate.json"], { cwd: be });
  const c = cap();
  assert.equal(runMode("guarded", { root: be, globalFile: G, out: c.out, err: c.err }), 0, c.errText());
  assert.equal(JSON.parse(fs.readFileSync(projGate(be), "utf8")).mode, undefined, "không ghim khoá vô hiệu vào file đã theo dõi (hành vi cũ: bỏ khoá mode)");
  assert.ok(c.text().includes("⚠") && c.text().includes("open"), c.text());
  const nonRepo = path.join(D, "plain");
  fs.mkdirSync(nonRepo);
  const c2 = cap();
  assert.equal(runMode("guarded", { root: nonRepo, globalFile: G, out: c2.out, err: c2.err }), 0, c2.errText());
  assert.ok(!fs.existsSync(projGate(nonRepo)));
  assert.ok(c2.text().includes("⚠"), c2.text());
});

test("AC3.1: file project đã vào index rồi bị xoá khỏi đĩa vẫn là tracked → không ghim", () => {
  const G = gfile();
  const D = tmp();
  putG(G, { scopes: { [fwd(D)]: { mode: "open" } } });
  const be = repoUnder(D);
  putG(projGate(be), { mode: "confined" });
  execFileSync("git", ["add", "-f", ".claude/aip-gate.json"], { cwd: be });
  fs.rmSync(projGate(be));
  const c = cap();
  assert.equal(runMode("guarded", { root: be, globalFile: G, out: c.out, err: c.err }), 0, c.errText());
  assert.ok(!fs.existsSync(projGate(be)), "không tạo lại file đã theo dõi");
  assert.ok(c.text().includes("⚠") && c.text().includes("theo dõi"), c.text());
});

test("AC3.1: file project đã commit nhưng cả thư mục .claude bị xoá khỏi đĩa vẫn là tracked → không ghim, resolver vẫn thấy mode của scope", () => {
  const G = gfile();
  const D = tmp();
  putG(G, { scopes: { [fwd(D)]: { mode: "open" } } });
  const be = repoUnder(D);
  putG(projGate(be), { mode: "confined" });
  execFileSync("git", ["add", "-f", ".claude/aip-gate.json"], { cwd: be });
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "commit", "-q", "-m", "x"], { cwd: be });
  fs.rmSync(path.join(be, ".claude"), { recursive: true, force: true });
  const c = cap();
  assert.equal(runMode("guarded", { root: be, globalFile: G, out: c.out, err: c.err }), 0, c.errText());
  assert.ok(!fs.existsSync(path.join(be, ".claude")), "không tạo lại .claude / file đã theo dõi");
  assert.ok(c.text().includes("⚠") && c.text().includes("theo dõi") && c.text().includes("open"), c.text());
  assert.equal(resolveLayered(be, { globalFile: G }).config.mode, "open");
});
