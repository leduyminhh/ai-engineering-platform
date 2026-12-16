// aip sync + sổ project (docs/requests/2026-12-17-aip-sync). Mọi ca chạy CLI thật với $AIP_REGISTRY_FILE và HOME giả,
// project nằm trong thư mục tạm: không đụng home hay project thật của người dùng.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";
import { BEGIN, END, extractBaselineBlock } from "../cli/lib/managed-block.mjs";
import { addProjects, projectKey } from "../cli/lib/registry.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLI = path.join(REPO, "cli", "index.mjs");
const BLOCK = extractBaselineBlock(fs.readFileSync(path.join(REPO, "core/agents/AGENTS.template.md"), "utf8"));
const OLD_BLOCK = `${BEGIN}\nbaseline cũ\n${END}`;
const STALE = `# Riêng\n\n${OLD_BLOCK}\n\n## Dưới\n`;
const REFRESHED = `# Riêng\n\n${BLOCK}\n\n## Dưới\n`;

const dirs = [];
// realpath: cwd của tiến trình con có thể ra dạng khác (tên 8.3 trên Windows), làm lệch so sánh đường dẫn.
const tmp = () => { const d = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "aip-sync-"))); dirs.push(d); return d; };
// Node rmSync: an toàn với junction (Git Bash rm -rf xoá xuyên vào đích).
after(() => { for (const d of dirs) fs.rmSync(d, { recursive: true, force: true }); });

const put = (root, rel, text) => { fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true }); fs.writeFileSync(path.join(root, rel), text); };
const read = (root, rel) => fs.readFileSync(path.join(root, rel), "utf8");
const git = (cwd, ...a) => execFileSync("git", ["-c", "commit.gpgsign=false", "-c", "core.autocrlf=false", "-c", "user.name=t", "-c", "user.email=t@example.com", ...a], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

/** Repo git có `files` đã commit. */
function repo(files, root = tmp()) {
  fs.mkdirSync(root, { recursive: true });
  git(root, "init", "-q");
  for (const [rel, text] of Object.entries(files)) put(root, rel, text);
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "init");
  return root;
}

/** Chạy `aip sync` với sổ giả chứa `projects` (null = chưa có file sổ). */
function sync(projects, args = [], { env = {} } = {}) {
  const home = tmp();
  const registry = path.join(home, "projects.json");
  if (projects) fs.writeFileSync(registry, JSON.stringify({ projects }));
  const r = spawnSync(process.execPath, [CLI, "sync", ...args], {
    cwd: home, encoding: "utf8", env: { ...process.env, AIE_INSTALL_ROOT: "", AIP_REGISTRY_FILE: registry, HOME: home, USERPROFILE: home, ...env },
  });
  return { ...r, registry, home };
}
const row = (out, root) => out.split("\n").find((l) => l.includes(root) && l.includes("→")) ?? "";
const registered = (file) => JSON.parse(fs.readFileSync(file, "utf8")).projects;

test("AC2.1: project cũ đã commit → vùng giữa marker bằng template, ngoài marker giữ nguyên, bảng ghi đã làm mới, nhắc commit", () => {
  const p = repo({ "AGENTS.md": STALE, "CLAUDE.md": "@AGENTS.md\n" });
  const r = sync([p]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(read(p, "AGENTS.md"), REFRESHED);
  assert.match(row(r.stdout, p), /đã làm mới/);
  assert.match(r.stdout, /Cần commit:[\s\S]*- .*aip-sync-/);
});

test("AC2.2: khối đã bằng template (kể cả CRLF) → không ghi file, bảng ghi đã mới, không nhắc commit", () => {
  const text = `# Riêng\r\n\r\n${BLOCK.replace(/\n/g, "\r\n")}\r\n`;
  const p = repo({ "AGENTS.md": text });
  const before = fs.statSync(path.join(p, "AGENTS.md")).mtimeMs;
  const r = sync([p]);
  assert.equal(read(p, "AGENTS.md"), text);
  assert.equal(fs.statSync(path.join(p, "AGENTS.md")).mtimeMs, before);
  assert.match(row(r.stdout, p), /đã mới/);
  assert.ok(!r.stdout.includes("Cần commit:"));
});

test("AC2.3: chưa có CLAUDE.md → làm mới AGENTS.md nhưng không tạo CLAUDE.md", () => {
  const p = repo({ "AGENTS.md": STALE });
  sync([p]);
  assert.equal(read(p, "AGENTS.md"), REFRESHED);
  assert.ok(!fs.existsSync(path.join(p, "CLAUDE.md")));
});

test("AC2.4: CLAUDE.md đã commit thiếu @AGENTS.md → được chèn như init", () => {
  const p = repo({ "AGENTS.md": STALE, "CLAUDE.md": "# Rule cũ\n" });
  sync([p]);
  assert.equal(read(p, "CLAUDE.md"), "@AGENTS.md\n\n# Rule cũ\n");
});

test("AC3.1: AGENTS.md sửa chưa commit hoặc CLAUDE.md chưa theo dõi → bỏ qua, nêu file, không ghi", () => {
  const edited = repo({ "AGENTS.md": STALE });
  put(edited, "AGENTS.md", STALE + "sửa tay\n");
  const untracked = repo({ "AGENTS.md": STALE });
  put(untracked, "CLAUDE.md", "# mới\n");
  const r = sync([edited, untracked]);
  assert.match(row(r.stdout, edited), /bỏ qua: chưa commit: AGENTS\.md/);
  assert.match(row(r.stdout, untracked), /bỏ qua: chưa commit: CLAUDE\.md/);
  assert.equal(read(edited, "AGENTS.md"), STALE + "sửa tay\n");
  assert.equal(read(untracked, "AGENTS.md"), STALE);
  assert.equal(read(untracked, "CLAUDE.md"), "# mới\n");
});

test("AC3.2: thư mục không còn → bỏ qua, sổ không bị sửa", () => {
  const gone = path.join(tmp(), "da-xoa");
  const r = sync([gone]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(row(r.stdout, gone), /bỏ qua: thư mục không còn/);
  assert.deepEqual(registered(r.registry), [gone]);
});

for (const [name, text] of [["BEGIN không có END", `${BEGIN}\nx\n`], ["END trước BEGIN", `${END}\nx\n${BEGIN}\n`]]) {
  test(`AC3.3: marker hỏng (${name}) → bỏ qua, file giữ nguyên byte`, () => {
    const p = repo({ "AGENTS.md": text });
    const r = sync([p]);
    assert.match(row(r.stdout, p), /bỏ qua: marker hỏng/);
    assert.equal(read(p, "AGENTS.md"), text);
  });
}

test("AC3.4: AGENTS.md là symlink → bỏ qua, file đích không đổi", (t) => {
  const p = tmp();
  const target = path.join(tmp(), "AGENTS.md");
  fs.writeFileSync(target, STALE);
  try { fs.symlinkSync(target, path.join(p, "AGENTS.md"), "file"); }
  catch (e) { if (e.code !== "EPERM") throw e; return t.skip("không tạo được symlink trên máy này (EPERM)"); }
  const r = sync([p]);
  assert.match(row(r.stdout, p), /bỏ qua: AGENTS\.md là symlink\/junction/);
  assert.equal(fs.readFileSync(target, "utf8"), STALE);
});

test("AC3.5: thư mục không thuộc repo git → bỏ qua, file giữ nguyên", () => {
  const p = tmp();
  put(p, "AGENTS.md", STALE);
  const r = sync([p]);
  assert.match(row(r.stdout, p), /bỏ qua: không phải repo git/);
  assert.equal(read(p, "AGENTS.md"), STALE);
});

test("AC3.6: AGENTS.md không có marker hoặc không tồn tại → bỏ qua, không nối khối", () => {
  const noMarker = repo({ "AGENTS.md": "# chỉ rule riêng\n" });
  const missing = repo({ "README.md": "x\n" });
  const r = sync([noMarker, missing]);
  assert.match(row(r.stdout, noMarker), /bỏ qua: AGENTS\.md không còn khối baseline/);
  assert.match(row(r.stdout, missing), /bỏ qua: không có AGENTS\.md/);
  assert.equal(read(noMarker, "AGENTS.md"), "# chỉ rule riêng\n");
  assert.ok(!fs.existsSync(path.join(missing, "AGENTS.md")));
});

test("AC3.7: một project lỗi (CLAUDE.md UTF-16) không làm dừng các project còn lại, exit 1", () => {
  const [a, c] = [repo({ "AGENTS.md": STALE }), repo({ "AGENTS.md": STALE })];
  const bad = tmp();
  git(bad, "init", "-q");
  put(bad, "AGENTS.md", STALE);
  fs.writeFileSync(path.join(bad, "CLAUDE.md"), Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from("# cũ\r\n", "utf16le")]));
  git(bad, "add", "-A");
  git(bad, "commit", "-q", "-m", "init");
  const r = sync([a, bad, c]);
  assert.equal(r.status, 1);
  assert.match(row(r.stdout, a), /đã làm mới/);
  assert.match(row(r.stdout, bad), /lỗi: .*CLAUDE\.md/);
  assert.match(row(r.stdout, c), /đã làm mới/);
  assert.equal(read(bad, "AGENTS.md"), STALE);
});

test("AC4.1: sync không commit, không stage, không đổi nhánh; AGENTS.md ở trạng thái sửa chưa stage", () => {
  const p = repo({ "AGENTS.md": STALE });
  const snap = () => [git(p, "rev-parse", "HEAD"), git(p, "branch", "--show-current"), git(p, "diff", "--cached", "--name-only"), git(p, "log", "--oneline")];
  const before = snap();
  sync([p]);
  assert.deepEqual(snap(), before);
  assert.equal(git(p, "status", "--porcelain").trim(), "M AGENTS.md");
});

test("AC4.2: dòng Cần commit liệt kê đúng project đã làm mới, không có project bỏ qua hay đã mới", () => {
  const changed = repo({ "AGENTS.md": STALE });
  const current = repo({ "AGENTS.md": REFRESHED });
  const skipped = tmp();
  const r = sync([changed, current, skipped]);
  const tail = r.stdout.slice(r.stdout.indexOf("Cần commit:"));
  assert.ok(tail.includes(changed) && !tail.includes(current) && !tail.includes(skipped), r.stdout);
});

test("AC5.1: --dry-run không ghi gì (file, sổ, index git), phân loại như chạy thật, exit 0", () => {
  const stale = repo({ "AGENTS.md": STALE });
  const dirty = repo({ "AGENTS.md": STALE });
  put(dirty, "AGENTS.md", STALE + "sửa tay\n");
  const gone = path.join(tmp(), "da-xoa");
  const hash = (f) => crypto.createHash("sha1").update(fs.readFileSync(f)).digest("hex");
  const index = path.join(stale, ".git", "index");
  const before = [read(stale, "AGENTS.md"), read(dirty, "AGENTS.md"), hash(index)];
  const r = sync([stale, dirty, gone], ["--dry-run"]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(row(r.stdout, stale), /sẽ làm mới/);
  assert.match(row(r.stdout, dirty), /bỏ qua: chưa commit/);
  assert.match(row(r.stdout, gone), /bỏ qua: thư mục không còn/);
  assert.ok(!r.stdout.includes("Cần commit:"));
  assert.deepEqual([read(stale, "AGENTS.md"), read(dirty, "AGENTS.md"), hash(index)], before);
  assert.deepEqual(registered(r.registry), [stale, dirty, gone]);
});

/** Cây có hai project hợp lệ và các bản sao phải bị bỏ qua. */
function tree() {
  const root = tmp();
  const a = repo({ "AGENTS.md": STALE }, path.join(root, "a"));
  const c = repo({ "AGENTS.md": STALE, "CLAUDE.md": "@AGENTS.md\n" }, path.join(root, "deep", "b", "c"));
  for (const rel of ["node_modules/x", "build/y", "p/.claude/worktrees/w"]) put(root, `${rel}/AGENTS.md`, STALE);
  put(root, "plain/AGENTS.md", "# không marker\n");
  const outside = repo({ "AGENTS.md": STALE });
  fs.symlinkSync(outside, path.join(root, "link"), "junction");
  return { root, a, c, outside };
}

test("AC6.1: --scan nạp project ngoài node_modules/build/.claude/worktrees/symlink, không trùng, rồi sync", () => {
  const { root, a, c, outside } = tree();
  const home = tmp();
  const registry = path.join(home, "projects.json");
  // a đã có sổ nhưng viết khác hoa/thường (win32): không được thành hai mục.
  fs.writeFileSync(registry, JSON.stringify({ projects: [process.platform === "win32" ? a.toUpperCase() : a] }));
  const r = spawnSync(process.execPath, [CLI, "sync", "--scan", root], { cwd: home, encoding: "utf8", env: { ...process.env, AIE_INSTALL_ROOT: "", AIP_REGISTRY_FILE: registry, HOME: home, USERPROFILE: home } });
  assert.equal(r.status, 0, r.stderr);
  const keys = registered(registry).map(projectKey);
  assert.deepEqual(keys, [a, c].map(projectKey));
  assert.ok(!keys.includes(projectKey(outside)));
  assert.equal(read(a, "AGENTS.md"), REFRESHED);
  assert.equal(read(c, "AGENTS.md"), REFRESHED);
  assert.match(row(r.stdout, c), /đã làm mới.*mới vào sổ/);
  assert.equal(read(outside, "AGENTS.md"), STALE);
});

test("AC6.2: --scan --dry-run không ghi sổ, bảng liệt kê project tìm thấy", () => {
  const { root, a, c } = tree();
  const r = sync(null, ["--scan", root, "--dry-run"]);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!fs.existsSync(r.registry));
  for (const p of [a, c]) assert.match(row(r.stdout, p), /sẽ làm mới.*mới vào sổ/);
  assert.equal(read(a, "AGENTS.md"), STALE);
});

test("AC6.3: thư mục quét không tồn tại → stderr nêu đường dẫn, exit 2, không tạo sổ", () => {
  const missing = path.join(tmp(), "khong-co");
  const r = sync(null, ["--scan", missing]);
  assert.equal(r.status, 2);
  assert.ok(r.stderr.includes(missing), r.stderr);
  assert.ok(!fs.existsSync(r.registry));
});

test("AC7.1: sổ chưa có → in hướng dẫn --scan, exit 0; sổ JSON hỏng → stderr nêu file, exit 1, không ghi đè", () => {
  const empty = sync(null);
  assert.equal(empty.status, 0, empty.stderr);
  assert.match(empty.stdout, /aip sync --scan <thư mục cha>/);
  const home = tmp();
  const registry = path.join(home, "projects.json");
  fs.writeFileSync(registry, "{khong phai json");
  const r = spawnSync(process.execPath, [CLI, "sync"], { cwd: home, encoding: "utf8", env: { ...process.env, AIE_INSTALL_ROOT: "", AIP_REGISTRY_FILE: registry } });
  assert.equal(r.status, 1);
  assert.ok(r.stderr.includes(registry), r.stderr);
  assert.equal(fs.readFileSync(registry, "utf8"), "{khong phai json");
});

for (const args of [["-g"], ["--scan"], ["them"]]) {
  test(`AC7.2: aip sync ${args.join(" ")} → exit 2, có thông báo lỗi`, () => {
    const r = sync(null, args);
    assert.equal(r.status, 2, r.stdout);
    assert.ok(r.stderr.trim().length > 0);
  });
}

test("AC7.3: help nêu sync, --scan, --dry-run; README, README_VI, CLAUDE.md và CHANGELOG nêu lệnh", () => {
  const help = spawnSync(process.execPath, [CLI, "--help"], { encoding: "utf8" }).stdout;
  for (const s of ["sync", "--scan <thư mục cha>", "--dry-run"]) assert.ok(help.includes(s), s);
  for (const f of ["README.md", "README_VI.md", "CLAUDE.md", "CHANGELOG.md"]) assert.ok(read(REPO, f).includes("aip sync"), f);
});

// ── sổ project khi `aip init` ──────────────────────────────────────────────────
function init(root, extraEnv = {}, args = []) {
  return spawnSync(process.execPath, [CLI, "init", ...args], { cwd: root, encoding: "utf8", env: { ...process.env, AIE_INSTALL_ROOT: "", ...extraEnv } });
}

test("AC1.1/1.2: init ghi đúng một mục vào sổ (chạy lại không trùng), không tạo manifest.json", () => {
  const root = tmp();
  const registry = path.join(tmp(), "projects.json");
  assert.equal(init(root, { AIP_REGISTRY_FILE: registry }).status, 0);
  assert.equal(init(root, { AIP_REGISTRY_FILE: registry }).status, 0);
  assert.deepEqual(registered(registry), [root]);
  assert.ok(!fs.existsSync(path.join(root, ".ai-engineering")));
  assert.ok(!fs.existsSync(path.join(path.dirname(registry), "manifest.json")));
});

test("AC1.2: addProjects so đường dẫn không phân biệt hoa/thường trên win32", () => {
  const file = path.join(tmp(), "projects.json");
  const root = tmp();
  addProjects(file, [root]);
  const again = addProjects(file, [root.toUpperCase()]);
  assert.equal(registered(file).length, process.platform === "win32" ? 1 : 2);
  assert.equal(again.length, process.platform === "win32" ? 0 : 1);
});

test("AC1.3: sổ không ghi được (đường dẫn là thư mục) → init vẫn exit 0, ghi AGENTS.md, có cảnh báo nêu sổ", () => {
  const root = tmp();
  const r = init(root, { AIP_REGISTRY_FILE: tmp() });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(read(root, "AGENTS.md").includes(BEGIN));
  assert.match(r.stdout, /⚠ không ghi được sổ project/);
});

test("AC1.4: init lỗi (marker hỏng) → exit 1 và project không vào sổ", () => {
  const root = tmp();
  put(root, "AGENTS.md", `${BEGIN}\nx\n`);
  const registry = path.join(tmp(), "projects.json");
  assert.equal(init(root, { AIP_REGISTRY_FILE: registry }).status, 1);
  assert.ok(!fs.existsSync(registry));
});

test("AC1.5: $AIE_INSTALL_ROOT đặt, không có $AIP_REGISTRY_FILE → không ghi sổ ở home hay trong project", () => {
  const root = tmp();
  const home = tmp();
  const r = init(root, { AIE_INSTALL_ROOT: root, HOME: home, USERPROFILE: home, AIP_REGISTRY_FILE: "" });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(fs.readdirSync(home), []);
  assert.ok(!fs.existsSync(path.join(root, ".ai-engineering")));
});
