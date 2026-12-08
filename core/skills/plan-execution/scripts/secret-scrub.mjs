// Bộ mẫu bí mật dùng chung cho runtime-signals.mjs (lọc trích đoạn) và evol.mjs (validate evidence/proposal).
// STRICT: mẫu gần như chắc chắn là bí mật, an toàn để chặn validate. BROAD = STRICT + mẫu rộng chỉ dùng để lọc,
// vì IPv4 và chuỗi dài khớp cả số phiên bản, mã commit, UUID.

export const STRICT = [
  // Khớp cả khối tới dòng END (hoặc hết chuỗi khi bị cắt) để thân khoá không lọt ra ngoài.
  { name: 'private-key', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g },
  { name: 'jwt', re: /(?<![\w-])eyJ[\w-]{5,}\.[\w-]{5,}\.[\w-]{5,}/g },
  { name: 'bearer', re: /Bearer\s+[\w.~+/=-]{8,}/g },
  { name: 'key-assignment', re: /(?:password|passwd|pwd|secret|token|api[_-]?key)["']?\s*[:=]\s*(?:"[^"\n]*"|'[^'\n]*'|\S+)/gi },
  // sk/pk/gh*/xox* phải có dấu nối ngay sau tiền tố, nếu không sẽ khớp từ thường như "skill-creator".
  { name: 'token-prefix', re: /\b(?:(?:sk|pk|ghp|gho|ghs|github_pat|xox[abprs])[_-]|AKIA|AIza)[\w-]{8,}/g },
  { name: 'url-credentials', re: /:\/\/[^/\s:@]+:[^/\s@]+@/g },
];

export const BROAD = [
  ...STRICT,
  { name: 'ipv4', re: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g },
  // Khớp cả UUID và slug dài có số; lọc thừa được chấp nhận (design, mục Lọc bí mật).
  { name: 'long-alnum', re: /\b(?=[\w-]*\d)(?=[\w-]*[A-Za-z])[\w-]{32,}\b/g },
];

const REDACTED = '[đã lọc]';

export function scrub(text) {
  if (!text) return '';
  let out = String(text);
  for (const { re } of BROAD) out = out.replace(re, REDACTED);
  return out;
}

export function findSecret(text, patterns = STRICT) {
  if (!text) return null;
  const s = String(text);
  // search() bỏ qua lastIndex của regex cờ g, nên gọi lặp lại vẫn cho cùng kết quả.
  for (const { name, re } of patterns) if (s.search(re) !== -1) return name;
  return null;
}
