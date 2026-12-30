// Pin request 2026-12-30-plugin-enrich-research, part 01-backend: khoảng thiếu B1–B4.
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
}
