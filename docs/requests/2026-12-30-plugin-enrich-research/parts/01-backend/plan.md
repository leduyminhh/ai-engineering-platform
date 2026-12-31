# Part 01-backend Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** B1–B4: khuôn lỗi cho validation và JSON hỏng, bẫy bất đồng bộ, `Idempotency-Key`, mặc định ORM.
**Architecture:** quy tắc ngắn ở template cắt ngang, chi tiết và mẫu mã ở `backend-implement/references/practices/`.
**Tech Stack:** Markdown, Node ESM (pin test).
**Spec:** ../../design.md
**Kiểm thử:** TDD
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `plugins/backend/templates/architecture/cross-cutting/exceptions-i18n.md` | quy tắc một khuôn lỗi | Task 1 |
| `plugins/backend/skills/backend-api-contract/references/openapi-first.md` | schema lỗi dùng chung | Task 1 |
| `plugins/backend/skills/backend-implement/references/practices/error-responses.md` | mẫu handler | Task 1 |
| `plugins/backend/skills/backend-implement/SKILL.md` | tên practice mới | Task 1, Task 2 |
| `plugins/backend/skills/backend-implement/references/practices/concurrency.md` | bẫy bất đồng bộ | Task 2 |
| `plugins/backend/skills/backend-code-review/references/review-dimensions.md` | dấu hiệu review bất đồng bộ | Task 2 |
| `plugins/backend/skills/backend-implement/references/practices/data-access.md` | idempotency, ORM, pool | Task 2 |
| `test/content/88-gaps-backend.pin.mjs` | pin AC1.1–AC1.4 | Task 1, Task 2 |

## Global Constraints
- Như mục Global Constraints của [plan gốc](../../plan.md): không chép repo ngoài, không sửa `description`, framework có link hoặc `[Unverified]`, không nới trần, không chạy `versions.mjs --lock`.
- `exceptions-i18n.md` ≤ 150 dòng (đang 148): gọn chữ cũ, giữ nguyên 6 khối `<!-- block:… -->` và mã bên trong. Không sửa `java-clean.template.md`.
- `data-access.md` ≤ 150 dòng (đang 104), cập nhật `## Mục lục`.
- Reference trên 100 dòng phải có `## Mục lục` khớp các H2.
- Sự thật đã đối chiếu: `ResponseEntityExceptionHandler` có `handleMethodArgumentNotValid`, `handleHandlerMethodValidationException`, `handleHttpMessageNotReadable`; FastAPI chỉ chuyển lỗi giải mã JSON thành `RequestValidationError`, lỗi đọc body khác thành `HTTPException` 400; `@Async` gọi nội bộ không được chặn; `SecurityContext` theo luồng; HikariCP `maximumPoolSize` 10, `connectionTimeout` 30000 ms; SQLAlchemy `pool_size` 5, `max_overflow` 10; `Idempotency-Key` là draft IETF `-09` (400 thiếu khoá, 422 khác nội dung, 409 đang xử lý, đều mức SHOULD).
- Chưa kiểm, giữ `[Unverified]` nếu không kiểm được: mặc định `spring.jpa.open-in-view=true`; `TaskDecorator` chép MDC; lazy load ngầm lỗi dưới asyncio; `asyncio.to_thread` giữ context.

## Review Focus
1. `exceptions-i18n.md` và `data-access.md` vượt trần dòng: `86`, `87` pin ở Task 1, Task 2.
2. Mẫu Java dựng handler thứ hai cạnh `ApiExceptionHandler`: pin Task 1 đòi `ApiExceptionHandler extends ResponseEntityExceptionHandler`.
3. Bullet mới rơi vào khối "Thực hành nền" (đang pin đúng 4): `86` pin ở Task 2.

### Task 1: Một khuôn lỗi cho validation và body hỏng (B1)
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 10'
**Phủ AC:** AC1.1
**Files:**
- Modify: `plugins/backend/templates/architecture/cross-cutting/exceptions-i18n.md`
- Modify: `plugins/backend/skills/backend-api-contract/references/openapi-first.md`
- Create: `plugins/backend/skills/backend-implement/references/practices/error-responses.md`
- Modify: `plugins/backend/skills/backend-implement/SKILL.md`
- Test: `test/content/88-gaps-backend.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `88-gaps-backend.pin.mjs`

- [ ] **Step 1:** Tạo pin (mẫu: `test/content/87-backend-practices.pin.mjs`, mỗi assert mở đầu bằng `AC1.1`): `exceptions-i18n.md` nêu `errors[]`, `MethodArgumentNotValidException`, `RequestValidationError`, `common.request.invalid`, `common.request.unreadable`, ≤ 150 dòng; `openapi-first.md` nêu schema `ApiError` có `code`, `message`, `traceId`, `errors`; `error-responses.md` có `class ApiExceptionHandler extends ResponseEntityExceptionHandler`, ba tên method `handle…`, `HandlerMethodValidationException`, `HttpMessageNotReadableException`, `StarletteHTTPException`, link `docs.spring.io` và `fastapi.tiangolo.com`, `[Unverified]`; `backend-implement/SKILL.md` nêu `error-responses`.
- [ ] **Step 2:** `node test/validate.mjs --only 88-gaps-backend` → đỏ (thiếu file và chuỗi).
- [ ] **Step 3:** Viết nội dung theo design bảng Part 01 dòng B1. Status giữ mặc định framework (Spring 400, FastAPI 422) trừ khi contract nói khác.
- [ ] **Step 4:** `node test/validate.mjs --only 88-gaps-backend --only 86-backend --only 87-backend --only 81-references` → xanh.
- [ ] **Step 5:** Commit `docs(backend): unify validation and malformed body errors`.

### Task 2: Bất đồng bộ, Idempotency-Key, mặc định ORM (B2, B3, B4)
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 12'
**Phủ AC:** AC1.2, AC1.3, AC1.4, AC4.1, AC4.2
**Files:**
- Create: `plugins/backend/skills/backend-implement/references/practices/concurrency.md`
- Modify: `plugins/backend/skills/backend-code-review/references/review-dimensions.md`
- Modify: `plugins/backend/skills/backend-implement/references/practices/data-access.md`
- Modify: `plugins/backend/skills/backend-implement/SKILL.md`
- Test: `test/content/88-gaps-backend.pin.mjs`

**Interfaces:**
- Consumes: `88-gaps-backend.pin.mjs`
- Produces: không có

- [ ] **Step 1:** Thêm assert: (AC1.2) `concurrency.md` nêu `@Async`, gọi nội bộ, `SecurityContext`, `DelegatingSecurityContext`, `MDC`, `async def`, `blocking`, có link `docs.spring.io` và `fastapi.tiangolo.com`; `review-dimensions.md` đoạn Trục 1 (trước `## Trục 2`) nêu `@Async`, `async def` và trỏ `concurrency.md`; `SKILL.md` nêu `concurrency`. (AC1.3) `data-access.md` có H2 `Idempotency-Key` nêu ràng buộc duy nhất, `fingerprint`, `400`, `409`, `422`, hạn giữ, chữ `draft`. (AC1.4) `data-access.md` nêu `spring.jpa.open-in-view=false`, `LazyInitializationException`, `EAGER`, `maximumPoolSize`, `pool_size`; ≤ 150 dòng. Đầu file ghi comment: AC4.1, AC4.2 kiểm ở bước kết thúc của plan gốc.
- [ ] **Step 2:** `node test/validate.mjs --only 88-gaps-backend` → đỏ ở AC1.2–AC1.4.
- [ ] **Step 3:** Viết nội dung.
- [ ] **Step 4:** `npm run build` rồi `node test/validate.mjs --only 88-gaps-backend --only 86-backend --only 87-backend --only 81-references --only 71-skill-size --only 20-build` → xanh.
- [ ] **Step 5:** Commit `docs(backend): add async, idempotency and ORM defaults guidance`.
