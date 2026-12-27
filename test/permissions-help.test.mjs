import "./long-tmpdir.mjs";
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parse } from "../cli/lib/args.mjs";
import { runGateCommand } from "../cli/lib/gate-dispatch.mjs";
import { MODE_DEFS } from "../cli/lib/mode.mjs";
import { permissionsHelp } from "../cli/lib/permissions-help.mjs";

const CLI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "cli", "index.mjs");
const DEFAULT_DIR = "E:/Work/DAPS";
const dirs = [];
const tmp = () => {
  const d = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "aip-help-")));
  dirs.push(d);
  return d;
};
after(() => { for (const d of dirs) fs.rmSync(d, { recursive: true, force: true }); });

const cap = () => {
  const o = [];
  return { o, out: (s) => o.push(String(s)), err: (s) => o.push(String(s)), text: () => o.join("\n") };
};
const fwd = (p) => p.replace(/\\/g, "/");

test("AC5.1: ba chế độ lấy nguyên văn từ MODE_DEFS, có ghi chú bypassPermissions", () => {
  const lines = permissionsHelp({});
  for (const def of Object.values(MODE_DEFS)) assert.ok(lines.some((l) => l.includes(def)), def);
  assert.ok(lines.some((l) => l.includes("bypassPermissions")));
});

test("AC5.1: ≤ 50 dòng, mỗi dòng ≤ 100 ký tự, không ký tự điều khiển", () => {
  const lines = permissionsHelp({});
  assert.ok(lines.length <= 50, `${lines.length} dòng`);
  for (const l of lines) {
    assert.ok([...l].length <= 100, `${[...l].length} ký tự: ${l}`);
    assert.ok(!/[\u0000-\u001f\u007f]/.test(l), JSON.stringify(l));
  }
});

test("AC5.1: sơ đồ ba tầng và đúng bốn ví dụ đánh số", () => {
  const text = permissionsHelp({}).join("\n");
  for (const layer of ["global", "scope", "project"]) assert.ok(text.includes(layer), layer);
  const numbered = permissionsHelp({}).filter((l) => /^\s+[1-9]\. /.test(l));
  assert.equal(numbered.length, 4);
});

test("AC5.1: thư mục ví dụ đổi theo tham số dir", () => {
  assert.ok(permissionsHelp({ dir: "D:/Code/X" }).join("\n").includes("D:/Code/X"));
  assert.ok(!permissionsHelp({ dir: "D:/Code/X" }).join("\n").includes(DEFAULT_DIR));
});

test("AC5.3: mọi lệnh trong ví dụ chạy được (exit 0) trên thư mục và file global tạm", () => {
  const D = tmp();
  const G = path.join(tmp(), "aip-gate.json");
  const repo = path.join(D, "be");
  fs.mkdirSync(path.join(D, "be-iam"), { recursive: true });
  fs.mkdirSync(repo);
  execFileSync("git", ["init", "-q"], { cwd: repo });
  const examples = permissionsHelp({}).filter((l) => /^\s+[1-9]\. /.test(l));
  const cmds = examples.flatMap((l) => l.trim().split(/\s{2,}/).filter((p) => p.startsWith("aip ")));
  assert.equal(cmds.length, 5, cmds.join(" | "));
  // Mục KIỂM TRA / QUAY VỀ: chạy status → guarded → unset trên scope vừa ghi bởi ví dụ 1.
  const back = permissionsHelp({}).filter((l) => /^\s+aip mode /.test(l))
    .map((l) => l.trim().split(/\s{2,}/)[0].replace("[--scope <dir>]", "--scope <dir>").replace("<dir>", DEFAULT_DIR));
  assert.deepEqual(back.map((c) => c.split(" ")[2]), ["status", "guarded", "unset"], back.join(" | "));
  for (const cmd of [...cmds, ...back]) {
    const argv = cmd.replace(/^aip /, "").replaceAll(DEFAULT_DIR, fwd(D)).split(/\s+/);
    const c = cap();
    assert.equal(runGateCommand(parse(argv), { globalFile: G, cwd: repo, out: c.out, err: c.err }), 0, `${cmd}\n${c.text()}`);
  }
});

test("AC5.2: permissions help và mode help in cùng nội dung exit 0; permissions trần in usage nhắc help exit 2", () => {
  const G = path.join(tmp(), "aip-gate.json");
  const want = permissionsHelp({}).join("\n");
  for (const argv of [["permissions", "help"], ["mode", "help"]]) {
    const c = cap();
    assert.equal(runGateCommand(parse(argv), { globalFile: G, cwd: tmp(), out: c.out, err: c.err }), 0, argv.join(" "));
    assert.equal(c.text(), want);
  }
  const c = cap();
  assert.equal(runGateCommand(parse(["permissions"]), { globalFile: G, cwd: tmp(), out: c.out, err: c.err }), 2);
  assert.ok(c.text().includes("help"), c.text());
  assert.ok(!fs.existsSync(G), "help không tạo file global");
});

test("AC5.2/AC5.4: aip help permissions in help; aip help cập nhật dòng mode và permissions", () => {
  const run = (...argv) => spawnSync("node", [CLI, ...argv], { encoding: "utf8" });
  const h = run("help", "permissions");
  assert.equal(h.status, 0, h.stderr);
  assert.equal(h.stdout.trimEnd(), permissionsHelp({}).join("\n"));
  const all = run("help");
  assert.equal(all.status, 0);
  const modeLine = all.stdout.split("\n").find((l) => l.startsWith("  mode "));
  assert.ok(modeLine && !modeLine.includes("chỉ project"), modeLine);
  for (const s of ["--scope", "unset", "scopes", "permissions help", "permissions env"]) assert.ok(all.stdout.includes(s), s);
});
