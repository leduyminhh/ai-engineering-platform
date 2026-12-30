// Pin request 2026-12-30-backend-enrich (P3a): references hành vi backend (authz, dữ liệu, messaging/outbox, resilience/cache, AsyncAPI).
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const exists = (...p) => fs.existsSync(path.join(REPO_ROOT, ...p));
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8');
  const readMaybe = (...p) => (exists(...p) ? read(...p) : '');
  const lf = (t) => t.replace(/\r\n/g, '\n');
  const lineCount = (t) => { const s = lf(t).replace(/\n$/, ''); return s === '' ? 0 : s.split('\n').length; };
  const section = (text, title) => {
    const m = lf(text).match(new RegExp(`^#{2,4} ${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^\\n]*\\n`, 'm'));
    if (!m) return '';
    const rest = lf(text).slice(m.index + m[0].length);
    const next = rest.search(/^#{2,4} /m);
    return next < 0 ? rest : rest.slice(0, next);
  };
  const h2List = (text) => {
    const out = [];
    let fence = false;
    for (const l of lf(text).split('\n')) {
      if (/^\s*```/.test(l)) { fence = !fence; continue; }
      if (!fence && l.startsWith('## ')) out.push(l.slice(3).trim());
    }
    return out;
  };
  const tocProblem = (text) => {
    const h2 = h2List(text);
    const hasToc = h2[0] === 'Mục lục';
    const want = hasToc ? h2.slice(1) : h2;
    if (!hasToc) return `thiếu ## Mục lục trước H2 đầu tiên (cần: ${want.join(' | ')})`;
    const lines = lf(text).split('\n');
    const start = lines.indexOf('## Mục lục');
    const got = [];
    for (const l of lines.slice(start + 1)) {
      if (l.startsWith('## ')) break;
      if (l.startsWith('- ')) got.push(l.slice(2).trim());
    }
    return JSON.stringify(got) === JSON.stringify(want) ? '' : `mục lục lệch H2 (đang: ${got.join(' | ')})`;
  };
  const codeBlocks = (text, lang) => [...lf(text).matchAll(new RegExp('```' + lang + '\\n([\\s\\S]*?)\\n```', 'g'))]
    .map((m) => m[1].split('\n').filter((l) => l.trim() !== '').length);
  const deadLinks = (text, absFile) => [...lf(text).matchAll(/\[[^\]]*\]\(([^)]+)\)/g)]
    .map((m) => m[1].split('#')[0].trim())
    .filter((u) => u && !/^https?:|^mailto:/.test(u))
    .filter((u) => !fs.existsSync(path.join(path.dirname(absFile), u)));

  const REFS = ['plugins', 'backend', 'skills', 'backend-implement', 'references', 'practices'];
  const baseCheck = (name, label) => {
    const rel = [...REFS, name];
    const p = path.join(REPO_ROOT, ...rel);
    ok(exists(...rel), `${label}: practices/${name} tồn tại`);
    const t = readMaybe(...rel);
    if (!t) return { t, p };
    const n = lineCount(t);
    ok(n >= 1 && n <= 150, `${label}: practices/${name} ≤ 150 dòng (đếm được ${n})`);
    if (n > 100) {
      const tp = tocProblem(t);
      ok(tp === '', `${label}: practices/${name} > 100 dòng có ## Mục lục đúng (${tp})`);
    }
    ok(/\[Unverified\]/.test(t), `${label}: practices/${name} có ghi chú [Unverified] cho phần chưa đối chiếu`);
    const dead = deadLinks(t, p);
    ok(dead.length === 0, `${label}: practices/${name} không có link tương đối chết (${dead.join(', ') || 'không'})`);
    return { t, p };
  };

  // Task 16 (AC2.1, AC2.5): authz, data-access, resilience-cache — cấu trúc, từ khoá bắt buộc, mã mẫu Java/Python.
  {
    const authz = baseCheck('authz.md', 'AC2.1');
    const data = baseCheck('data-access.md', 'AC2.1');
    const res = baseCheck('resilience-cache.md', 'AC2.1');

    if (authz.t) {
      const t = authz.t;
      ok(/authn/i.test(t) && /authz/i.test(t) && /(xác thực|phân quyền)/i.test(t),
        'AC2.1 authz: phân biệt authn (xác thực) và authz (phân quyền)');
      ok(/default-deny/i.test(t) && /(route|router|endpoint)/i.test(t) && /(use.?case|use case)/i.test(t) && /(ownership|sở hữu|tài nguyên|resource)/i.test(t),
        'AC2.1 authz: chỗ ép gồm route default-deny và use case kiểm quyền theo tài nguyên/ownership');
      ok(/không tin[^\n]*(tenant|role|user)[^\n]*body|không tin[^\n]*body[^\n]*(tenant|role|user)|body[^\n]*(không tin|không dùng để)/i.test(t),
        'AC2.1 authz: không tin tenant/user/role lấy từ body/query');
      ok(/\b401\b/.test(t) && /\b403\b/.test(t) && /\b404\b/.test(t) && /(có chủ đích|chủ đích)/i.test(t),
        'AC2.1 authz: trả 401/403/404 có chủ đích');
      const tenant = section(t, 'Multi-tenant');
      ok(tenant !== '' && /tenant_id/.test(tenant) && /(lọc|filter|where)[^\n]*(tenant|principal)/i.test(tenant) && /(cách ly|isolation|cross.?tenant|chéo tenant)/i.test(tenant),
        'AC2.1/AC2.5 authz: mục Multi-tenant nêu cột tenant_id, lọc mọi truy vấn theo tenant từ principal và test cách ly chéo');
      ok((t.match(/tenant/gi) || []).length >= 3, 'AC2.5 authz: từ tenant xuất hiện trong ít nhất 3 dòng');
      ok(/ma trận|matrix/i.test(t) && /\bRole\b/i.test(t) && /\bAction\b/i.test(t) && /\bResource\b/i.test(t),
        'AC2.1 authz: có ma trận test role × action × resource');
      ok(/Spring Security/.test(t) && /(@PreAuthorize|SecurityFilterChain|authorizeHttpRequests|SecurityContext)/.test(t) && /FastAPI/.test(t) && /(Depends|dependencies=)/.test(t),
        'AC2.1 authz: ghi chú Java/Spring Security và Python/FastAPI dependency');
      ok(codeBlocks(t, 'java').length > 0 && codeBlocks(t, 'python').length > 0, 'AC2.1 authz: có mã mẫu ngắn cho Java và Python');
    }

    if (data.t) {
      const t = data.t;
      ok(/transaction[^\n]*(use.?case|use case)|(use.?case|use case)[^\n]*transaction/i.test(t) && /một aggregate/i.test(t),
        'AC2.1 data-access: transaction quanh một use case và một aggregate');
      ok(/không[^\n]*(gọi mạng|HTTP|broker|network)[^\n]*transaction|transaction[^\n]*không[^\n]*(gọi mạng|HTTP|broker|network)/i.test(t),
        'AC2.1 data-access: không gọi mạng trong transaction');
      ok(/@Version/.test(t) && /WHERE[^\n]*version\s*=/i.test(t) && /(rowcount|row count|số dòng cập nhật|affected rows)/i.test(t),
        'AC2.1 data-access: optimistic locking bằng @Version hoặc WHERE version=? + kiểm rowcount');
      ok(/FOR UPDATE/i.test(t) && /(thứ tự khoá|thứ tự khóa|lock order)/i.test(t) && /deadlock/i.test(t),
        'AC2.1 data-access: pessimistic SELECT ... FOR UPDATE, thứ tự khoá tránh deadlock');
      ok(/retry|thử lại/i.test(t) && /xung đột|conflict/i.test(t) && /(trần|tối đa|max|giới hạn)/i.test(t),
        'AC2.1 data-access: retry xung đột có trần');
      ok(/offset/i.test(t) && /(keyset|cursor)/i.test(t) && /(tiebreaker|tie-breaker|sắp xếp ổn định)/i.test(t) && /(max size|kích thước tối đa|tối đa|giới hạn)/i.test(t) && /\bPage\b/.test(t),
        'AC2.1 data-access: offset vs keyset/cursor, sort ổn định + tiebreaker, default/max size và Page');
      ok(/N\+1/i.test(t) && /(batch|JOIN|join|eager)/.test(t), 'AC2.1 data-access: N+1 và batch/JOIN');
      ok(/(2 luồng|hai luồng|concurrent|song song)/i.test(t) && /(size cực đại|max size|cực đại)/i.test(t) && /(pytest|mvn test|node test)/.test(t),
        'AC2.1 data-access: nêu lệnh kiểm (test 2 luồng, test size cực đại)');
      ok(codeBlocks(t, 'java').length > 0 && codeBlocks(t, 'python').length > 0, 'AC2.1 data-access: có mã mẫu ngắn cho Java và Python');
    }

    if (res.t) {
      const t = res.t;
      ok(/(timeout|connectTimeout|readTimeout)/i.test(t) && /(connect|kết nối)/i.test(t) && /read/i.test(t) && /(mọi lời gọi ra|mọi lời gọi|outbound|ra ngoài)/i.test(t),
        'AC2.1 resilience-cache: timeout connect/read bắt buộc cho mọi lời gọi ra');
      ok(/(lỗi tạm thời|transient)/i.test(t) && /(không idempotent|non-idempotent|không được retry|không retry)/i.test(t),
        'AC2.1 resilience-cache: retry chỉ lỗi tạm thời, không retry thao tác không idempotent');
      ok(/backoff/i.test(t) && /jitter/i.test(t) && /(trần|tối đa|max|giới hạn)/i.test(t),
        'AC2.1 resilience-cache: backoff + jitter + trần');
      ok(/(circuit breaker|circuitbreaker|Resilience4j)/i.test(t) && /bulkhead/i.test(t),
        'AC2.1 resilience-cache: circuit breaker và bulkhead');
      ok(/fallback/i.test(t) && /(degraded|đánh dấu|marker|không che lỗi)/i.test(t),
        'AC2.1 resilience-cache: fallback có đánh dấu, không che lỗi');
      ok(/(cache key|khoá cache|key cache)/i.test(t) && /tenant/i.test(t) && /TTL/i.test(t) && /(invalidation|vô hiệu hoá|invalidat)/i.test(t) && /stampede/i.test(t),
        'AC2.1 resilience-cache: cache key theo tenant, TTL, invalidation và chống stampede');
      ok(/không cache[^\n]*(authz|quyền|tiền|số tiền)|(authz|số tiền|tiền)[^\n]*không cache/i.test(t),
        'AC2.1 resilience-cache: không cache quyết định authz/số tiền dài');
      ok(/Resilience4j/.test(t) && /httpx/.test(t) && /tenacity/.test(t) && /redis/i.test(t),
        'AC2.1 resilience-cache: ghi chú Java Resilience4j và Python httpx timeout/tenacity/redis');
      ok(codeBlocks(t, 'java').length > 0 && codeBlocks(t, 'python').length > 0, 'AC2.1 resilience-cache: có mã mẫu ngắn cho Java và Python');
    }

    const topicsWithBoth = [authz.t, data.t, res.t].filter((t) => t && codeBlocks(t, 'java').length > 0 && codeBlocks(t, 'python').length > 0).length;
    ok(topicsWithBoth >= 3, `AC2.1: ít nhất ba chủ đề có mã mẫu ngắn cho cả Java và Python (đếm được ${topicsWithBoth})`);
  }

  // Task 17 (AC2.1, AC2.2): messaging-outbox.md và asyncapi.md.
  {
    const docCheck = (rel, label, needUnverified) => {
      const abs = path.join(REPO_ROOT, ...rel);
      ok(exists(...rel), `${label}: ${rel.slice(-2).join('/')} tồn tại`);
      const t = readMaybe(...rel);
      if (!t) return '';
      const n = lineCount(t);
      ok(n >= 1 && n <= 150, `${label}: ${rel.slice(-2).join('/')} ≤ 150 dòng (đếm được ${n})`);
      if (n > 100) {
        const tp = tocProblem(t);
        ok(tp === '', `${label}: ${rel.slice(-2).join('/')} > 100 dòng có ## Mục lục đúng (${tp})`);
      }
      if (needUnverified) ok(/\[Unverified\]|\[Inference\]/.test(t), `${label}: có ít nhất một nhãn [Unverified]/[Inference]`);
      const dead = deadLinks(t, abs);
      ok(dead.length === 0, `${label}: ${rel.slice(-2).join('/')} không có link tương đối chết (${dead.join(', ') || 'không'})`);
      return t;
    };

    const ms = docCheck([...REFS, 'messaging-outbox.md'], 'AC2.1', true);
    if (ms) {
      ok(/transactional outbox/i.test(ms) && /(ghi|cùng)[^\n]*transaction|transaction[^\n]*(ghi|cùng)/i.test(ms),
        'AC2.1 messaging: transactional outbox ghi cùng transaction lệnh ghi');
      ok(/relay/i.test(ms) && /at-least-once/i.test(ms) && /(thứ tự|order)[^\n]*key|key[^\n]*(thứ tự|order)/i.test(ms) && /(dọn|dọn dẹp|xoá|purge|retention)[^\n]*(bảng|outbox|row)/i.test(ms),
        'AC2.1 messaging: relay, at-least-once, thứ tự theo key và dọn bảng outbox');
      ok(/(idempoten|inbox)/i.test(ms) && /event[_ ]?id|eventId/i.test(ms) && /(khoá duy nhất|unique|primary key|khoá chính)/i.test(ms),
        'AC2.1 messaging: consumer idempotency/inbox khoá theo event_id (unique)');
      ok(/ack[^\n]*sau[^\n]*commit|sau[^\n]*commit[^\n]*ack/i.test(ms), 'AC2.1 messaging: ack sau commit');
      ok(/retry|thử lại/i.test(ms) && /backoff/i.test(ms) && /DLQ|dead.?letter/i.test(ms), 'AC2.1 messaging: retry/backoff/DLQ');
      ok(/(mapper|map[^\n]*message[^\n]*command|message[^\n]*(→|->)[^\n]*command)/i.test(ms), 'AC2.1 messaging: map message → command ở biên');
      ok(/OutboxRelay/.test(ms) && /scheduler/i.test(ms) && /(inbound|use.?case|vào)/i.test(ms) && /(khác|phân biệt)/i.test(ms),
        'AC2.1 messaging: phân biệt OutboxRelay với scheduler inbound');
      ok(/backend-api-contract/.test(ms) && /references\/asyncapi\.md/.test(ms), 'AC2.1 messaging: trỏ backend-api-contract và references/asyncapi.md');
      ok(codeBlocks(ms, 'java').length > 0 && codeBlocks(ms, 'python').length > 0, 'AC2.1 messaging: có mã mẫu ngắn cho Java và Python');
    }

    const api = docCheck(['plugins', 'backend', 'skills', 'backend-api-contract', 'references', 'asyncapi.md'], 'AC2.2', true);
    if (api) {
      ok(/channels/.test(api) && /messages/.test(api) && /payload/i.test(api) && /schema/i.test(api),
        'AC2.2 asyncapi: nêu channels, messages, payload schema');
      ok(/docs\/contracts\/asyncapi\.yaml/.test(api) && /docs\/contracts\/topics\.md/.test(api)
        && /docs\/contracts\/events\/(\*|<topic>|\{topic\}|[a-z0-9_-]+)\.schema\.json/.test(api),
        'AC2.2 asyncapi: vị trí docs/contracts/asyncapi.yaml, topics.md và docs/contracts/events/*.schema.json');
      ok(/tương thích|versioning/i.test(api) && /(thêm field|optional|tùy chọn)/i.test(api) && /(breaking|phá vỡ|phá tương thích)/i.test(api) && /(phiên bản mới|version mới|major|bump)/i.test(api),
        'AC2.2 asyncapi: quy tắc versioning/tương thích (thêm field optional = tương thích; đổi/bỏ field/đổi nghĩa = breaking, phiên bản mới)');
      ok(/drift/i.test(api) && /producer|consumer/i.test(api) && /schema/i.test(api),
        'AC2.2 asyncapi: cách kiểm drift schema ↔ producer/consumer');
      ok(/eventId/.test(api) && /occurredAt/.test(api) && /aggregateId/.test(api) && /\bversion\b/.test(api),
        'AC2.2 asyncapi: ví dụ envelope có eventId, occurredAt, aggregateId, version');
      ok(/\[Unverified\]/.test(api), 'AC2.2 asyncapi: có ít nhất một nhãn [Unverified]');
      ok(/backend-implement/.test(api) && /references\/practices\/messaging-outbox\.md/.test(api),
        'AC2.2 asyncapi: trỏ messaging-outbox.md của skill backend-implement');
    }
  }

  // Task 18 (AC2.2, AC2.3): SKILL.md trỏ references mới, mỗi file chỉ thêm tối đa một dòng.
  {
    const implRel = ['plugins', 'backend', 'skills', 'backend-implement', 'SKILL.md'];
    const apiRel = ['plugins', 'backend', 'skills', 'backend-api-contract', 'SKILL.md'];
    const impl = readMaybe(...implRel);
    const api = readMaybe(...apiRel);
    const implLines = lineCount(impl);
    const apiLines = lineCount(api);
    ok(implLines >= 1 && implLines <= 122, `AC2.3: backend-implement/SKILL.md chỉ thêm tối đa 1 dòng so với 121 dòng (đang ${implLines})`);
    ok(apiLines >= 1 && apiLines <= 144, `AC2.3: backend-api-contract/SKILL.md chỉ thêm tối đa 1 dòng so với 143 dòng (đang ${apiLines})`);
    ok(impl !== '' && impl.includes('references/practices/') && impl.includes('references/asyncapi.md'),
      'AC2.3: backend-implement/SKILL.md nêu cả references/practices/ và references/asyncapi.md');
    ok(impl.split('\n').some((l) => l.includes('references/practices/') && ['authz', 'data-access', 'messaging-outbox', 'resilience-cache'].every((n) => l.includes(n))),
      'AC2.3: backend-implement/SKILL.md có một câu trỏ references/practices/ đủ bốn chủ đề authz, data-access, messaging-outbox, resilience-cache');
    ok(api !== '' && api.includes('references/asyncapi.md') && api.includes('references/practices/'),
      'AC2.3: backend-api-contract/SKILL.md nêu cả references/asyncapi.md và references/practices/');
  }
}
