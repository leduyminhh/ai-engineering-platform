// Bộ mẫu bí mật dùng chung cho runtime-signals.mjs (lọc trích đoạn), evol.mjs (validate evidence/proposal) và hook handoff-draft.mjs.
// STRICT: mẫu gần như chắc chắn là bí mật, an toàn để chặn validate. BROAD = STRICT + mẫu rộng chỉ dùng để lọc,
// vì IPv4 và chuỗi dài khớp cả số phiên bản, mã commit, UUID.

export const STRICT = [
  // Khớp cả khối tới dòng END (hoặc hết chuỗi khi bị cắt) để thân khoá không lọt ra ngoài.
  { name: 'private-key', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g },
  { name: 'jwt', re: /(?<![\w-])eyJ[\w-]{5,}\.[\w-]{5,}\.[\w-]{5,}/g },
  { name: 'bearer', re: /Bearer\s+[\w.~+/=-]{8,}/g },
  { name: 'basic-auth', re: /authorization["']?[ \t]*[:=][ \t]*["']?basic[ \t]+[\w+/=-]{8,}/gi },
  // Nháy chưa đóng thì che tới hết dòng.
  { name: 'key-assignment', re: /(?:password|passwd|pwd|secret[_-]?access[_-]?key|secret|token|api[_-]?key)["']?\s*[:=]\s*(?:"[^"\n]*"?|'[^'\n]*'?|\S+)/gi },
  // sk/pk/gh*/xox* phải có dấu nối ngay sau tiền tố, nếu không sẽ khớp từ thường như "skill-creator".
  { name: 'token-prefix', re: /\b(?:(?:sk|pk|ghp|gho|ghs|github_pat|xox[abprs])[_-]|AKIA|AIza)[\w-]{8,}/g },
  { name: 'url-credentials', re: /:\/\/[^/\s:@]*:[^/\s@]+@/g },
];

// STRICT + mẫu trông như bí mật nhưng dễ trùng câu văn (`--password flag`), nên chỉ dùng để lọc.
export const SECRETS = [
  ...STRICT,
  { name: 'cli-password', re: /(?<![\w-])--pass(?:word|wd)?[ \t]+(?!-)(?:"[^"\n]*"?|'[^'\n]*'?|\S+)/gi },
];

export const BROAD = [
  ...SECRETS,
  { name: 'ipv4', re: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g },
  // Khớp cả UUID và slug dài có số; lọc thừa được chấp nhận (design, mục Lọc bí mật).
  // Điều kiện "có chữ và số" để ở accept: lookahead trong regex chạy bậc hai trên dòng dài kiểu "a-a-a-".
  { name: 'long-alnum', re: /\b[\w-]{32,}\b/g, accept: (m) => /\d/.test(m) && /[A-Za-z]/.test(m) },
];

const REDACTED = '[đã lọc]';

export function scrub(text, patterns = BROAD) {
  if (!text) return '';
  let out = String(text);
  for (const { re, accept } of patterns) out = out.replace(re, (m) => (accept && !accept(m) ? m : REDACTED));
  return out;
}

export function findSecret(text, patterns = STRICT) {
  if (!text) return null;
  const s = String(text);
  // search() và match() cờ g không phụ thuộc lastIndex, nên gọi lặp lại vẫn cho cùng kết quả.
  for (const { name, re, accept } of patterns) if (accept ? (s.match(re) ?? []).some(accept) : s.search(re) !== -1) return name;
  return null;
}
