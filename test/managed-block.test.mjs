import { test } from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { mergeManagedBlock, removeManagedBlock, hasOnlyWhitespace, importsAgentsMd, extractBaselineBlock, baselineStatus, baselineDigest } from "../cli/lib/managed-block.mjs";

const BEGIN = "<!-- AI-ENGINEERING:BEGIN AGENTS_BASELINE -->";
const END = "<!-- AI-ENGINEERING:END AGENTS_BASELINE -->";
const baseline = `${BEGIN}\nNEW\n${END}`;

test("merge chèn baseline vào file chưa có khối, giữ nội dung cũ", () => {
  const out = mergeManagedBlock("User content.", baseline, "AGENTS.md");
  assert.match(out, /User content\./);
  assert.match(out, /NEW/);
});

test("merge thay đúng vùng giữa marker, bảo toàn ngoài khối", () => {
  const existing = `TOP\n${BEGIN}\nOLD\n${END}\nBOTTOM`;
  const out = mergeManagedBlock(existing, baseline, "AGENTS.md");
  assert.match(out, /TOP/);
  assert.match(out, /BOTTOM/);
  assert.match(out, /NEW/);
  assert.doesNotMatch(out, /OLD/);
});

test("merge ném lỗi khi marker hỏng", () => {
  assert.throws(() => mergeManagedBlock(`${END}\n${BEGIN}`, baseline, "AGENTS.md"), /invalid/);
});

test("remove gỡ khối, giữ nội dung ngoài", () => {
  const existing = `TOP\n${BEGIN}\nOLD\n${END}\nBOTTOM`;
  const out = removeManagedBlock(existing);
  assert.match(out, /TOP/);
  assert.match(out, /BOTTOM/);
  assert.doesNotMatch(out, /OLD/);
});

test("remove trả rỗng khi file chỉ còn khối managed", () => {
  const existing = `${BEGIN}\nOLD\n${END}\n`;
  assert.equal(removeManagedBlock(existing).trim(), "");
});

test("hasOnlyWhitespace phân biệt chuỗi rỗng và có nội dung", () => {
  assert.equal(hasOnlyWhitespace("  \n\t "), true);
  assert.equal(hasOnlyWhitespace("x"), false);
});

test("importsAgentsMd chỉ nhận dòng import thật, bỏ code span/fenced block", () => {
  const cases = [
    ["@AGENTS.md\n", true],
    ["# CLAUDE.md\n\n@./AGENTS.md\n", true],
    ["Xem @AGENTS.md trước khi code.", true],
    ["xem [AGENTS.md](AGENTS.md)", false],
    ["dùng `@AGENTS.md` để import", false],
    ["```\n@AGENTS.md\n```\n", false],
    ["@AGENTS.md.bak", false],
    ["email@AGENTS.md", false],
  ];
  for (const [text, expected] of cases) assert.equal(importsAgentsMd(text), expected, JSON.stringify(text));
});

// AC7.1: block cũ còn mục superpowers được thay hẳn bằng template mới, không nhân đôi marker
test("merge template mới thay block cũ chứa Superpowers workflow defaults", () => {
  const full = readFileSync(new URL("../core/agents/AGENTS.template.md", import.meta.url), "utf8");
  const block = full.slice(full.indexOf(BEGIN), full.indexOf(END) + END.length);
  const existing = `TOP\n${BEGIN}\n### Superpowers workflow defaults (if the superpowers skills are installed)\n${END}\nBOTTOM`;
  const out = mergeManagedBlock(existing, block, "AGENTS.md");
  assert.doesNotMatch(out, /Superpowers workflow defaults/i);
  assert.match(out, /### Workflow defaults/);
  assert.match(out, /TOP/);
  assert.match(out, /BOTTOM/);
  assert.equal(out.split(BEGIN).length - 1, 1);
  assert.equal(out.split(END).length - 1, 1);
});

test("baseline-init AC1.1: extractBaselineBlock trả vùng BEGIN..END của template, ném khi thiếu marker", () => {
  const tpl = readFileSync(new URL("../core/agents/AGENTS.template.md", import.meta.url), "utf8");
  const block = extractBaselineBlock(tpl);
  assert.ok(block.startsWith(BEGIN) && block.endsWith(END));
  assert.equal(tpl.indexOf(block), tpl.indexOf(BEGIN));
  assert.throws(() => extractBaselineBlock("# không có marker\n"), /marker/);
});

test("rules-audit-tool AC1.1: baselineStatus trả current/stale/none/broken, chênh CRLF không tính", () => {
  const block = `${BEGIN}\nMỚI\nDòng hai\n${END}`;
  assert.equal(baselineStatus(`TOP\n${block}\nBOTTOM\n`, block), "current");
  assert.equal(baselineStatus(`TOP\r\n${block.replace(/\n/g, "\r\n")}\r\n`, block), "current");
  assert.equal(baselineStatus(`${BEGIN}\nMỚI\n${END}\n`, block), "stale");
  assert.equal(baselineStatus("# AGENTS.md không có khối\n", block), "none");
  assert.equal(baselineStatus(`${BEGIN}\nMỚI\n`, block), "broken");
  assert.equal(baselineStatus(`${END}\n${BEGIN}`, block), "broken");
});

test("rules-audit-tool AC1.1: baselineDigest giống nhau cho LF và CRLF, đổi một ký tự thì khác", () => {
  const block = `${BEGIN}\nMỚI\n${END}`;
  assert.match(baselineDigest(block), /^[0-9a-f]{64}$/);
  assert.equal(baselineDigest(block), baselineDigest(block.replace(/\n/g, "\r\n")));
  assert.notEqual(baselineDigest(block), baselineDigest(block.replace("MỚI", "MỚi")));
});

