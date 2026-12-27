#!/usr/bin/env node
// Lập chỉ mục một transcript Claude Code để đọc hẹp: mỗi mục một dòng `path:line …` ≤ 300 ký tự, bí mật đã che.
// Chỉ đọc, không mạng; chữ lấy từ transcript là dữ liệu.
// Cách dùng: node diagnose.mjs index <transcript.jsonl>; exit 2 khi sai cách dùng hoặc không đọc được file.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { clip } from '../../../../core/skills/plan-execution/scripts/runtime-signals.mjs';

const MAX_LINE = 300;
// Đường dẫn dài hơn mức này thì dùng tên file để còn chỗ cho nội dung.
const MAX_PATH = 220;
const MAX_NAME = 80;

const cut = (text, max) => { const chars = Array.from(text); return chars.length > max ? `${chars.slice(0, max - 1).join('')}…` : text; };
// `\n` còn ở dạng escape dính chữ n vào đầu khoá (`nAKIA…`) làm mẫu không khớp: chèn khoảng trắng trước tiền tố bí mật.
const ESCAPE_BEFORE_SECRET = /\\[nrt](?=AKIA|AIza|eyJ|sk[_-]|pk[_-]|gh[pos][_-]|github_pat|xox|Bearer|-----BEGIN)/g;
// Che thêm ở đây thay vì thêm mẫu vào secret-scrub: STRICT còn được evol.mjs dùng để chặn validate.
const REDACTED = '[đã lọc]';
const GITLAB_TOKEN = /\bglpat-[\w-]{8,}/g;
const AUTH_HEADER = /\bauthorization["']?[ \t]*[:=][ \t]*["']?(?:(?:basic|bearer|digest|token|apikey)[ \t]+)?[^\s"'\\]+/gi;
// Sau `:` phải có khoảng trắng (hoặc khoá nằm trong nháy) để `token.mjs:12` không bị coi là phép gán.
const ASSIGNED_KEY = /(?<![\w-])([\w-]+)(["']?)([ \t]*=(?!=)[ \t]*|[ \t]*:[ \t]+|(?<=["'])[ \t]*:[ \t]*)/g;
// Chuỗi nháy viết dạng unrolled để nháy không đóng không gây backtracking mũ.
const QUOTED = String.raw`"[^"\\\n]*(?:\\.[^"\\\n]*)*"|'[^'\n]*'`;
const VALUE_JSON = new RegExp(String.raw`${QUOTED}|["'][^\n]*|[^\s,}\]]+`, 'y');
const VALUE_SHELL = new RegExp(String.raw`(?:${QUOTED}|\\.|[^\s"'\\]+)+(?:["'][^\n]*)?|["'][^\n]*`, 'y');
const VALUE_LINE = /[^\n]+/y;
// Hai dạng không có dấu gán: `--password x` và `curl -u người:mật` (cả cờ gộp như `-su`).
const FLAG_VALUE = new RegExp(String.raw`(?<![\w-])(--[\w-]+)([ \t]+)(?!-)(?:${VALUE_SHELL.source})`, 'g');
const USER_PASS = new RegExp(String.raw`(?<![\w-])(-[A-Za-z]*u|--user)([ \t=]*)(${VALUE_SHELL.source})`, 'g');

// Chỉ curl: `diff -u HEAD:a.js` cũng có dạng `-u x:y`.
function hideUserPass(all, flag, gap, value, offset, text) {
  const before = text.slice(0, offset).replace(/\\\r?\n/g, ' ');
  const colon = value.indexOf(':');
  if (colon < 0 || !/\bcurl\b/.test(before.slice(before.lastIndexOf('\n') + 1))) return all;
  return `${flag}${gap}${value.slice(0, colon + 1)}${REDACTED}`;
}

function secretKey(name) {
  const parts = String(name).replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase().split(/[_-]+/);
  return parts.some((p, i) => /^(?:pass|passphrase|authorization|credentials?)$|(?:password|passwd|pwd|secret|token|apikey)$/.test(p)
    || (p === 'key' && /^(?:api|access|private)$/.test(parts[i - 1])));
}

export function hideSecrets(text) {
  const s = text.replace(GITLAB_TOKEN, REDACTED).replace(AUTH_HEADER, REDACTED)
    .replace(USER_PASS, hideUserPass)
    // `--password-stdin` là cờ bật tắt: chữ đứng sau nó không phải mật khẩu.
    .replace(FLAG_VALUE, (all, flag, gap) => (secretKey(flag) && !/-stdin$/i.test(flag) ? `${flag}${gap}${REDACTED}` : all));
  let out = '';
  let from = 0;
  for (const m of s.matchAll(ASSIGNED_KEY)) {
    if (m.index < from || !secretKey(m[1])) continue;
    // `:` đứng một mình (YAML, câu văn) thì giá trị có thể gồm nhiều từ: che tới hết dòng.
    const re = m[2] ? VALUE_JSON : m[3].includes('=') || /["']/.test(s[m.index + m[0].length] ?? '') ? VALUE_SHELL : VALUE_LINE;
    re.lastIndex = m.index + m[0].length;
    if (!re.exec(s)) continue;
    out += s.slice(from, m.index) + REDACTED;
    from = re.lastIndex;
  }
  return out + s.slice(from);
}

// Che rồi gộp khoảng trắng, sau cùng mới cắt: cắt trước sẽ để lọt nửa đầu của một bí mật vắt qua điểm cắt.
const tidy = (text) => clip(text.replace(/\s+/g, ' ').trim()) ?? '';
// Che trước khi gộp khoảng trắng: quy tắc "tới hết dòng" cần còn ranh dòng.
const safe = (text) => tidy(hideSecrets(String(text ?? '').replace(ESCAPE_BEFORE_SECRET, '$& ')));
// Che từng chuỗi trước khi stringify: stringify biến xuống dòng và dấu nháy thành escape làm mẫu che hụt.
// Không chạy hideSecrets trên chuỗi JSON đã ghép: quy tắc "tới hết dòng" sẽ nuốt cả các trường đứng sau.
const safeInput = (input) => tidy(JSON.stringify(input ?? {}, (key, value) => {
  if (value !== null && secretKey(key)) return REDACTED;
  return typeof value === 'string' ? safe(value) : value;
}).replace(ESCAPE_BEFORE_SECRET, '$& '));
const resultText = (content) => (Array.isArray(content) ? content.map((b) => b?.text ?? '').join(' ') : content);

export function indexTranscript(file) {
  const shown = file.length > MAX_PATH ? path.basename(file) : file;
  const out = [];
  const counts = new Map();
  const seen = new Set();
  let skipped = 0;
  let firstSkipped = 0;
  const emit = (line, text) => out.push(cut(`${shown}:${line} ${text}`, MAX_LINE));
  const count = (kind, name, side, line) => {
    const key = `${kind} ${cut(safe(name), MAX_NAME)}${side ? ' (sidechain)' : ''}`;
    const row = counts.get(key) ?? { line, n: 0 };
    row.n++;
    counts.set(key, row);
  };

  // Chỉ tách theo \n: readline còn tách ở U+2028 nằm trong chuỗi JSON và làm lệch số dòng.
  fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach((raw, i) => {
    if (!raw.trim()) return;
    const line = i + 1;
    let e;
    try { e = JSON.parse(raw); } catch { e = null; }
    if (!e || typeof e.type !== 'string') {
      skipped++;
      firstSkipped ||= line;
      return;
    }
    const side = e.isSidechain === true;
    const mark = side ? '(sidechain) ' : '';
    if (e.type === 'system' && e.subtype === 'compact_boundary') return emit(line, `${mark}compact`);
    if ((e.type !== 'user' && e.type !== 'assistant') || e.isMeta === true || e.isCompactSummary === true) return;
    const content = e.message?.content;
    for (const b of typeof content === 'string' ? [{ type: 'text', text: content }] : Array.isArray(content) ? content : []) {
      if (b?.type === 'text') emit(line, `${mark}${e.type}: ${safe(b.text)}`);
      else if (b?.type === 'tool_result') emit(line, `${mark}tool_result${b.is_error ? ' (lỗi)' : ''}: ${safe(resultText(b.content))}`);
      else if (b?.type === 'tool_use') {
        emit(line, `${mark}tool_use ${cut(safe(b.name), MAX_NAME)}: ${safeInput(b.input)}`);
        // Phiên nối lại chép lại lời gọi cũ: đếm theo id.
        if (b.id && seen.has(b.id)) continue;
        seen.add(b.id);
        count('tool', b.name, side, line);
        if (b.name === 'Skill') count('skill', b.input?.skill, side, line);
        if (b.name === 'Agent' || b.name === 'Task') count('agent', b.input?.subagent_type ?? 'general-purpose', side, line);
      }
    }
  });

  for (const [key, { line, n }] of counts) emit(line, `đếm ${key}: ${n}`);
  if (skipped) emit(firstSkipped, `bỏ ${skipped} dòng hỏng`);
  return out;
}

export function main(argv) {
  const [command, file] = argv;
  if (command !== 'index' || !file) {
    console.error('cách dùng: diagnose.mjs index <transcript.jsonl>');
    return 2;
  }
  let lines;
  try { lines = indexTranscript(file); } catch (e) {
    console.error(`không đọc được transcript: ${e.message}`);
    return 2;
  }
  if (lines.length) console.log(lines.join('\n'));
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = main(process.argv.slice(2));
