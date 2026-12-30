// Pin request 2026-12-30-plugin-enrich-research, part 01-backend: khoảng thiếu B1–B4.
// AC4.1, AC4.2 (build, version, lock, npm test) kiểm ở bước kết thúc của plan gốc.
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const readMaybe = (...p) => {
    const file = path.join(REPO_ROOT, ...p);
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : '';
  };
  const lineCount = (t) => { const s = t.replace(/\n$/, ''); return s === '' ? 0 : s.split('\n').length; };
  const missing = (t, list) => list.filter((s) => !t.includes(s));
  const none = (list) => list.join(', ') || 'không';

  const IMPL = ['plugins', 'backend', 'skills', 'backend-implement'];

  // Task 1 (AC1.1): lỗi validation và body hỏng đi cùng một khuôn.
  {
    const exc = readMaybe('plugins', 'backend', 'templates', 'architecture', 'cross-cutting', 'exceptions-i18n.md');
    const excMiss = missing(exc, ['errors[]', 'MethodArgumentNotValidException', 'RequestValidationError', 'common.request.invalid', 'common.request.unreadable']);
    ok(excMiss.length === 0, `AC1.1: exceptions-i18n.md nêu khuôn lỗi validation và body hỏng (thiếu: ${none(excMiss)})`);
    ok(lineCount(exc) >= 1 && lineCount(exc) <= 150, `AC1.1: exceptions-i18n.md ≤ 150 dòng (đếm được ${lineCount(exc)})`);

    const api = readMaybe('plugins', 'backend', 'skills', 'backend-api-contract', 'references', 'openapi-first.md');
    let schema;
    try { schema = JSON.parse(api.match(/```json\n([\s\S]*?)\n```/)[1]).components.schemas.ApiError; } catch { schema = undefined; }
    const propMiss = ['code', 'message', 'traceId', 'errors'].filter((k) => !schema?.properties?.[k]);
    ok(propMiss.length === 0, `AC1.1: openapi-first.md khai schema ApiError dùng chung (thiếu: ${none(propMiss)})`);
    ok(Array.isArray(schema?.required) && !schema.required.includes('errors'), 'AC1.1: errors trong ApiError là tuỳ chọn');

    const ref = readMaybe(...IMPL, 'references', 'practices', 'error-responses.md');
    const refMiss = missing(ref, [
      'class ApiExceptionHandler extends ResponseEntityExceptionHandler',
      'handleMethodArgumentNotValid', 'handleHandlerMethodValidationException', 'handleHttpMessageNotReadable',
      'MethodArgumentNotValidException', 'HandlerMethodValidationException', 'HttpMessageNotReadableException',
      'RequestValidationError', 'StarletteHTTPException',
      'https://docs.spring.io/', 'https://fastapi.tiangolo.com/', '[Unverified]',
    ]);
    ok(refMiss.length === 0, `AC1.1: practices/error-responses.md có mẫu handler Java và Python (thiếu: ${none(refMiss)})`);
    const advices = (ref.match(/^@RestControllerAdvice/gm) || []).length;
    ok(advices === 1, `AC1.1: mẫu Java chỉ có một handler, không thêm lớp thứ hai (đếm được ${advices})`);
    const starter = ref.split('\n').find((l) => l.includes('spring-boot-starter-validation')) ?? '';
    ok(/\]\(https:\/\/docs\.spring\.io\/spring-boot\/|\[Unverified\]/.test(starter), 'AC1.1: yêu cầu spring-boot-starter-validation có link tài liệu chính thức hoặc [Unverified]');

    ok(readMaybe(...IMPL, 'SKILL.md').includes('error-responses'), 'AC1.1: backend-implement/SKILL.md trỏ error-responses');
  }

  // Task 2 (AC1.2–AC1.4): bẫy bất đồng bộ, Idempotency-Key, mặc định ORM và pool.
  {
    const conc = readMaybe(...IMPL, 'references', 'practices', 'concurrency.md');
    const concMiss = missing(conc, ['@Async', 'gọi nội bộ', 'SecurityContext', 'DelegatingSecurityContext', 'MDC', 'async def', 'blocking', 'https://docs.spring.io/', 'https://fastapi.tiangolo.com/']);
    ok(concMiss.length === 0, `AC1.2: practices/concurrency.md nêu bẫy bất đồng bộ Java và Python (thiếu: ${none(concMiss)})`);

    const dims = readMaybe('plugins', 'backend', 'skills', 'backend-code-review', 'references', 'review-dimensions.md');
    const axis1 = dims.slice(dims.indexOf('\n## Trục 1'), dims.indexOf('\n## Trục 2'));
    const axisMiss = missing(axis1, ['@Async', 'async def', '](../../backend-implement/references/practices/concurrency.md)']);
    ok(axisMiss.length === 0, `AC1.2: review-dimensions.md Trục 1 có dấu hiệu bất đồng bộ và trỏ concurrency.md (thiếu: ${none(axisMiss)})`);
    ok(readMaybe(...IMPL, 'SKILL.md').includes('`concurrency`'), 'AC1.2: backend-implement/SKILL.md trỏ concurrency');

    const data = readMaybe(...IMPL, 'references', 'practices', 'data-access.md');
    const section = (title) => data.split(/^## /m).find((s) => s.startsWith(`${title}\n`)) ?? '';

    const idemMiss = missing(section('Idempotency-Key').toLowerCase(), ['ràng buộc duy nhất', 'chủ thể', 'thao tác', 'fingerprint', 'đã lưu', '400', '409', '422', 'hạn giữ', 'draft']);
    ok(idemMiss.length === 0, `AC1.3: data-access.md mục Idempotency-Key đủ cách hiện thực (thiếu: ${none(idemMiss)})`);
    const outbound = section('Idempotency-Key').split('\n').find((l) => l.startsWith('- **Gọi dịch vụ ngoài**')) ?? '';
    const outMiss = missing(outbound, ['không gửi nguyên khoá client', 'suy ra', '(tenant, chủ thể, thao tác, khoá client)']);
    ok(outMiss.length === 0, `AC1.3: khoá gửi dịch vụ ngoài suy ra từ tenant, chủ thể, thao tác, khoá client (thiếu: ${none(outMiss)})`);

    const expiry = section('Idempotency-Key').split('\n').find((l) => l.startsWith('- **Hạn giữ:**')) ?? '';
    const expiryMiss = missing(expiry, ['chiếm lại', 'dịch vụ ngoài', 'đối soát trước khi chạy lại']);
    ok(expiryMiss.length === 0, `AC1.3: chỗ chiếm lại dòng PROCESSING buộc đối soát trước khi chạy lại thao tác gọi ngoài (thiếu: ${none(expiryMiss)})`);

    const ormMiss = missing(section('Mặc định ORM và connection pool'), ['spring.jpa.open-in-view=false', 'LazyInitializationException', 'EAGER', 'maximumPoolSize', 'pool_size', 'cạn pool']);
    ok(ormMiss.length === 0, `AC1.4: data-access.md nêu mặc định ORM và connection pool (thiếu: ${none(ormMiss)})`);
    ok(lineCount(data) >= 1 && lineCount(data) <= 150, `AC1.4: data-access.md ≤ 150 dòng (đếm được ${lineCount(data)})`);
  }
}
