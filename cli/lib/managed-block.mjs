import { createHash } from "node:crypto";

export const BEGIN = "<!-- AI-ENGINEERING:BEGIN AGENTS_BASELINE -->";
export const END = "<!-- AI-ENGINEERING:END AGENTS_BASELINE -->";

export function hasOnlyWhitespace(text) {
  return text.trim() === "";
}

export function mergeManagedBlock(existing, baseline, relativePath) {
  const start = existing.indexOf(BEGIN);
  const end = existing.indexOf(END);
  if (start === -1 && end === -1) {
    return `${existing.trimEnd()}\n\n${baseline.trim()}\n`;
  }
  if (start === -1 || end === -1 || end < start) {
    throw new Error(`${relativePath} contains an invalid AI Engineering managed block`);
  }
  return `${existing.slice(0, start)}${baseline.trim()}${existing.slice(end + END.length)}`;
}

/** Khối baseline = vùng BEGIN..END của template; phần trước BEGIN là preamble project-owned, không thuộc khối. */
export function extractBaselineBlock(templateText) {
  const start = templateText.indexOf(BEGIN);
  const end = templateText.indexOf(END);
  if (start === -1 || end === -1 || end < start) {
    throw new Error("core/agents/AGENTS.template.md thiếu marker managed block hợp lệ");
  }
  return templateText.slice(start, end + END.length);
}

const lf = (text) => text.replace(/\r\n/g, "\n");

/** `none` không có marker, `broken` marker thiếu hoặc ngược thứ tự, `current`/`stale` so vùng BEGIN..END (đã chuẩn hoá `\r\n`) với khối template. */
export function baselineStatus(agentsText, templateBlock) {
  const start = agentsText.indexOf(BEGIN);
  const end = agentsText.indexOf(END);
  if (start === -1 && end === -1) return "none";
  if (start === -1 || end < start) return "broken";
  return lf(agentsText.slice(start, end + END.length)) === lf(templateBlock) ? "current" : "stale";
}

/** Băm khối đã chuẩn hoá `\r\n`; hook SessionStart tự tính cùng thuật toán vì không import `cli/`. */
export function baselineDigest(templateBlock) {
  return createHash("sha256").update(lf(templateBlock)).digest("hex");
}

export function removeManagedBlock(existing) {
  const start = existing.indexOf(BEGIN);
  const end = existing.indexOf(END);
  if (start === -1 || end === -1 || end < start) return existing;
  const out = `${existing.slice(0, start)}${existing.slice(end + END.length)}`;
  return hasOnlyWhitespace(out) ? "" : out;
}

// Claude Code bỏ qua import nằm trong code span/fenced block, nên dòng ví dụ không được tính là import.
export function importsAgentsMd(text) {
  let inFence = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) { inFence = !inFence; continue; }
    if (inFence) continue;
    if (/(^|\s)@(\.\/)?AGENTS\.md(?=\s|$)/.test(line.replace(/`[^`]*`/g, ''))) return true;
  }
  return false;
}
