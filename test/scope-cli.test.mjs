import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { scopeKeyOf, applyScope } from "../cli/lib/scope-cli.mjs";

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
    ...(WIN ? [["/Work/DAPS", "thiếu ổ"], ["/e/Work", "MSYS"]] : []),
  ];
  for (const [dir, why] of bad) {
    const r = scopeKeyOf(dir, { home });
    assert.ok(r.error, `${why}: phải báo lỗi`);
    assert.equal(r.code, 2, `${why}: mã 2`);
    assert.equal(r.key, undefined);
  }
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

const BASE = () => ({
  mcpDeny: ["a"],
  allowEnvFiles: false,
  futureKey: 1,
  scopes: { "X:/other": { fullRoots: ["r"] }, "D:/proj": { stopGate: false } },
});

test("AC1.2: applyScope giữ khoá khác, thứ tự khoá và mục scope khác; chỉ đổi khoá patch của mục", () => {
  const before = BASE();
  const r = applyScope(before, { key: "D:/proj", patch: { mode: "confined" } });
  assert.deepEqual(Object.keys(r.config), ["mcpDeny", "allowEnvFiles", "futureKey", "scopes"]);
  assert.deepEqual(Object.keys(r.config.scopes), ["X:/other", "D:/proj"]);
  assert.deepEqual(r.config.scopes["D:/proj"], { stopGate: false, mode: "confined" });
  assert.deepEqual(r.config.scopes["X:/other"], { fullRoots: ["r"] });
  assert.equal(r.config.futureKey, 1);
  assert.equal(r.changed, true);
  assert.deepEqual(before, BASE(), "không đổi đối tượng đầu vào");
});

test("AC1.2: applyScope thêm mục mới ở cuối scopes, tạo scopes khi thiếu", () => {
  const r = applyScope(BASE(), { key: "D:/new", patch: { mode: "open" } });
  assert.deepEqual(Object.keys(r.config.scopes), ["X:/other", "D:/proj", "D:/new"]);
  const empty = applyScope({ mcpDeny: ["a"] }, { key: "D:/new", patch: { mode: "open" } });
  assert.deepEqual(Object.keys(empty.config), ["mcpDeny", "scopes"]);
  assert.deepEqual(empty.config.scopes, { "D:/new": { mode: "open" } });
});

test("AC1.3: applyScope cập nhật đúng khoá viết khác (hoa thường, dấu gạch, / cuối), không tạo mục thứ hai", () => {
  const cfg = { scopes: { "D:\\Proj\\": { mode: "open" } } };
  const k = WIN ? "d:/proj" : "D:\\Proj";
  const r = applyScope(cfg, { key: k, patch: { mode: "confined" } });
  assert.equal(Object.keys(r.config.scopes).length, 1);
  assert.equal(r.existingKey, "D:\\Proj\\");
  assert.equal(r.config.scopes["D:\\Proj\\"].mode, "confined");
});

test("AC1.3: applyScope ném lỗi khi hai khoá trùng sau chuẩn hoá, nêu cả hai", () => {
  const cfg = { scopes: { "D:/proj": { mode: "open" }, "D:/proj/": { mode: "confined" } } };
  assert.throws(() => applyScope(cfg, { key: "D:/proj", patch: { mode: "open" } }), (e) => e.message.includes("D:/proj") && e.message.includes("D:/proj/"));
  assert.throws(() => applyScope(cfg, { key: "D:/proj", remove: true }), /trùng/);
});

test("AC1.3: applyScope ném lỗi khi scopes không phải đối tượng", () => {
  assert.throws(() => applyScope({ scopes: [1] }, { key: "D:/p", patch: { mode: "open" } }), /scopes/);
});

test("AC1.8: guarded ghi tường minh, env off ghi false, giữ khoá khác của mục", () => {
  const cfg = { scopes: { "D:/p": { mode: "open", allowEnvFiles: true } } };
  const g = applyScope(cfg, { key: "D:/p", patch: { mode: "guarded" } });
  assert.deepEqual(g.config.scopes["D:/p"], { mode: "guarded", allowEnvFiles: true });
  const e = applyScope(cfg, { key: "D:/p", patch: { allowEnvFiles: false } });
  assert.deepEqual(e.config.scopes["D:/p"], { mode: "open", allowEnvFiles: false });
});

test("AC1.8: unset gỡ cả mục và liệt kê khoá đã gỡ; không có mục thì không đổi", () => {
  const cfg = { scopes: { "D:/p": { mode: "open", allowEnvFiles: true }, "D:/q": {} } };
  const r = applyScope(cfg, { key: "D:/p", remove: true });
  assert.deepEqual(r.removedKeys, ["mode", "allowEnvFiles"]);
  assert.deepEqual(Object.keys(r.config.scopes), ["D:/q"]);
  assert.equal(r.changed, true);
  const none = applyScope(cfg, { key: "D:/zzz", remove: true });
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
