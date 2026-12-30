# Thiết kế: làm giàu plugin backend, frontend, engineering theo 16 khoảng thiếu
- Ngày: 2026-12-30
- Trạng thái: approved — duyệt G1 ngày 2026-12-30
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do
16 quy tắc kỹ thuật và quy trình còn thiếu so với các repo skill được khảo sát ([report.md](report.md)). Căn cứ của 10 mục backend và frontend là so sánh nội dung, chưa phải lỗi đã xảy ra khi dùng.

## Quyết định đã chốt
- Phạm vi 16 mục, ba part, chưa thêm Rust, không thêm skill hay agent, không sửa `description` (người dùng, [brief.md](brief.md)).
- Đủ 16 mục, không bỏ mục nào sau khi đối chiếu tài liệu chính thức; vài chi tiết lệch tài liệu được sửa theo tài liệu (mục "Đã đối chiếu").
- Nội dung dài đặt ở `references/`; thân `SKILL.md` và `WORKFLOW.md` chỉ thêm dòng trỏ.
- Mỗi part một file pin: `test/content/88-gaps-backend.pin.mjs`, `89-gaps-frontend.pin.mjs`, `90-gaps-engineering.pin.mjs`, mỗi assert mang ID AC.
- Kiểm thử: TDD (người dùng chọn ở G1): pin đỏ trước, rồi mới viết nội dung.

## Thiết kế

### Part 01-backend

| Mục | File | Nội dung |
|---|---|---|
| B1 | `templates/architecture/cross-cutting/exceptions-i18n.md` | Quy tắc: lỗi validation và body hỏng đi cùng khuôn `{code, message, traceId}`, lỗi theo trường nằm ở `errors[] {field, code, message}`; status giữ mặc định của framework trừ khi contract nói khác. Gọn chữ cũ để giữ ≤ 150 dòng |
| B1 | `backend-api-contract/references/openapi-first.md` | Schema lỗi dùng chung trong `components.schemas`, mọi 4xx `$ref` tới nó |
| B1 | `backend-implement/references/practices/error-responses.md` (mới) | Mẫu Java là chính `ApiExceptionHandler` kế thừa `ResponseEntityExceptionHandler` (một handler, không thêm lớp thứ hai); mẫu Python cho `RequestValidationError`, `StarletteHTTPException`; kèm test. Key chung `common.request.invalid`, `common.request.unreadable` nằm trong một enum ở `shared` để test thiếu key phủ được; `message` của `errors[]` dịch bằng `MessageSource` theo locale |
| B2 | `backend-implement/references/practices/concurrency.md` (mới), `backend-implement/SKILL.md` (tên trong danh sách thực hành nền), `review-dimensions.md` Trục 1 | `@Async` qua proxy, ngữ cảnh bảo mật và log sang luồng khác, blocking trong `async def`, executor có giới hạn |
| B3, B4 | `backend-implement/references/practices/data-access.md` | Hai mục mới: "Idempotency-Key" và "Mặc định ORM và connection pool" |

Khối "Thực hành nền" của `review-dimensions.md` đang được pin đúng 4 bullet, nên dấu hiệu review của B2 đặt ở Trục 1.

### Part 02-frontend

| Mục | File | Nội dung |
|---|---|---|
| F1 | `states-and-errors.md`, `review-dimensions.md` Trục 1 | Error boundary app và route; dùng thư viện đã có, không tự thêm dependency; lỗi `lazy` tới boundary; `vite:preloadError` reload tối đa một lần |
| F2 | `templates/architecture/references/security-and-auth.md` | Mục mới về biến `VITE_*` và source map, thêm một dấu hiệu review |
| F3 | `boundary-lint-install.md` | Mục mới `react-hooks` và `jsx-a11y`; ESLint ngoài dải peer của plugin thì báo, không cài |
| F4 | bảng "Ranh giới state" của 3 template, `server-state-advanced.md` mục 4 | Lọc, tab, trang, sắp xếp cần chia sẻ thì ở URL, `queryKey` dẫn xuất từ URL |
| F5 | `review-dimensions.md` Trục 4, `fidelity-checklist.md` | A11y mức trang kèm mã WCAG |
| F6 | `review-dimensions.md`, `refactor-catalog.md` | Waterfall, tải lười, component lồng, transition |

`frontend-code-review/SKILL.md` không đổi (đang chạm trần cỡ và có pin độ dài).

### Part 03-engineering

| Mục | File | Nội dung |
|---|---|---|
| E1 | `engineering-debugging/references/variant-search.md` (mới) và dòng trỏ trong `SKILL.md`; `workflows/bugfix/references/root-cause.md`; `workflows/security-review/references/validate.md` (mới) | Rút mẫu lỗi từ nguyên nhân gốc, tìm rộng dần, phân loại từng chỗ, trình người dùng quyết |
| E2 | `engineering-debugging/SKILL.md` pha 1 và 3 | Thu nhỏ ca, 3–5 giả thuyết xếp hạng, tăng tỉ lệ tái hiện |
| E3 | `engineering-quality-gate/references/finding-verification.md` (mới) và dòng trỏ trong `SKILL.md`; `security-review` Bước 4 viết lại Hành động và Khi fail, chi tiết ở `references/validate.md` | Ba kết luận kèm bằng chứng. `bác bỏ` (gồm không đọc lại được `file:line`) thì loại, ghi lý do; `chưa kiểm được` vẫn trình ở Bước 5 và ghi `remaining_risks` |
| E4 | `engineering-quality-gate/references/diff-security-review.md` (mới), dòng trỏ trong `SKILL.md` | Lịch sử của dòng kiểm quyền bị gỡ, đếm nơi gọi |
| E5 | `core/skills/branch-finish/references/spec-impact.md` (mới, quy tắc ở một chỗ) và một dòng trong `SKILL.md`; bước commit của 3 workflow sửa lỗi trỏ tới | Dòng `Ảnh hưởng spec:` ở thẻ duyệt diff, đọc trước commit sửa (chế độ "Kết thúc sau bugfix" chạy sau commit nên không đặt quy tắc ở đó). Có ảnh hưởng thì sửa `R<n>` và thêm hàng lịch sử ghi `fix-<slug>` dạng chữ, không link vì thư mục `-fix-` không có `design.md` |
| E6 | `design.template.md` mục "Ảnh hưởng spec"; `branch-finish/references/finish.md` bước 2; `docs-conventions.md` | Câu chữ quy tắc ghi ở dòng `> <năng-lực>/R<n> (thêm|đổi): …` |

`SKILL.md` của `workflow-security-review` còn 1 ký tự và `workflow-performance` còn 11 ký tự dưới trần 12.000: chi tiết Bước 4 của security-review chuyển sang `references/validate.md`, dòng E5 đi kèm gọn chữ không bị pin trong cùng file.

Hai workflow này và `workflow-bugfix` không bắt buộc plugin `engineering`, nên quy tắc tối thiểu (ba kết luận, trình biến thể) ghi ngay trong reference của workflow; dòng trỏ sang skill `engineering` ghi "khi skill đã cài".

E6 không sửa `check-request.mjs`: dòng bắt đầu bằng `>` không khớp mẫu dòng khai năng lực, và hai request cùng khai `thêm R<n>` đã bị W14 ("ID trùng") bắt khi gộp vào spec.

### Đã đối chiếu tài liệu chính thức (2026-12-30)
- Đúng: handler của `ResponseEntityExceptionHandler`; `@Async` gọi nội bộ không được chặn; `SecurityContext` theo luồng; `def` của FastAPI chạy ở threadpool; mặc định HikariCP (10, 30 giây); QueuePool SQLAlchemy 5 + 10; `VITE_*` lộ ra client và `build.sourcemap` mặc định `false`; `vite:preloadError`; mức WCAG 2.2; "không khai component trong component".
- Sửa so với giả định: `Idempotency-Key` là draft IETF `-09`, chưa phải RFC, ghi như khuyến nghị; `reactHooks.configs.flat.recommended` ([README của plugin](https://github.com/facebook/react/blob/main/packages/eslint-plugin-react-hooks/README.md); preset này bật cả rule của React Compiler, `recommended-latest` thêm rule thử nghiệm); `jsx-a11y` khai peer ESLint tới 9; FastAPI chỉ chuyển lỗi giải mã JSON thành `RequestValidationError`, lỗi đọc body khác thành `HTTPException` 400.
- `[Unverified]`, builder kiểm lại hoặc giữ nhãn: mặc định `spring.jpa.open-in-view=true`; `TaskDecorator` chép MDC; `replace` của `setSearchParams`; lazy load ngầm lỗi dưới asyncio; `asyncio.to_thread` giữ context.

## Bảng part
| Part | Phụ thuộc | Song song | Trạng thái |
|---|---|---|---|
| 01-backend | — | A | chưa làm |
| 02-frontend | — | A | chưa làm |
| 03-engineering | — | A | chưa làm |

Ba part không chung file nội dung. Bump version, build, lock và `npm test` làm một lần ở plan gốc sau khi gộp.

## Ảnh hưởng spec
- backend-templates: thêm R10, thêm R11
  > backend-templates/R10 (thêm): lỗi validation và body hỏng trả cùng khuôn `{code, message, traceId}` với lỗi nghiệp vụ, lỗi theo trường ở `errors[]`; contract khai schema lỗi dùng chung, `backend-implement` có mẫu handler Java và Python.
  > backend-templates/R11 (thêm): references của `backend-implement` nêu bẫy bất đồng bộ, cách hiện thực `Idempotency-Key` (lưu khoá, fingerprint, `400`/`409`/`422`) và mặc định ORM, connection pool lúc chạy.
- frontend-content: thêm R6, thêm R7
  > frontend-content/R6 (thêm): nội dung frontend nêu error boundary và lỗi tải chunk, biến `VITE_*` và source map, lint `react-hooks` và `jsx-a11y`, trạng thái lọc/tab/trang ở URL.
  > frontend-content/R7 (thêm): review và checklist frontend soát a11y mức trang theo WCAG 2.2, request waterfall, tải lười, component khai trong component và transition.
- workflows: thêm R54, thêm R55
  > workflows/R54 (thêm): sau khi có nguyên nhân gốc, `workflow-bugfix` và `workflow-security-review` tìm biến thể cùng gốc và trình người dùng quyết; `workflow-security-review` Bước 4 kết luận mỗi finding là xác nhận, bác bỏ hoặc chưa kiểm được kèm bằng chứng.
  > workflows/R55 (thêm): trước commit sửa, ba workflow sửa lỗi khai `Ảnh hưởng spec: <năng-lực> R<n>` hoặc `Không ảnh hưởng: <lý do>` ở thẻ duyệt diff; có ảnh hưởng thì sửa spec sống trong commit sửa.
- artifact-templates: thêm R27
  > artifact-templates/R27 (thêm): mục "Ảnh hưởng spec" của `design.template.md` ghi câu chữ quy tắc cho mỗi mã `thêm`/`đổi` ở dòng `>`, bước gộp spec lấy câu chữ đó.

## Ngoài phạm vi và anti-goal
- 28 mục còn lại của report; skill, agent, plugin Rust, Next.js, NestJS; eval thật.
- Không sửa `check-request.mjs`, không thêm cổng duyệt, subagent hay dependency.

## Ràng buộc
- Mốc 2026-12-30: description 18.498/18.500, floor 45.270/48.000, routing 233/258 và 178/187.
- `exceptions-i18n.md` ≤ 150 dòng; không thêm dòng vào `java-clean.template.md`.
- `data-access.md` ≤ 150 dòng (đang 104, nhận cả B3 và B4); `finish.md` ≤ 17.500 ký tự (đang 17.280, câu E6 dưới 200 ký tự).
- Reference trên 100 dòng phải có `## Mục lục` khớp các H2.

## Kiểm thử
- AC1.1–AC1.4: `test/content/88-gaps-backend.pin.mjs`. AC2.1–AC2.6: `89-gaps-frontend.pin.mjs`. AC3.1–AC3.6: `90-gaps-engineering.pin.mjs` (AC3.6 chạy `parseImpact` trên mẫu có dòng `>`).
- AC4.1, AC4.2: `npm test`, `npm run build`, `node cli/lib/versions.mjs`, và `git diff master -- "*.manifest.json"` để thấy mỗi manifest bump đúng một lần.

## Để builder quyết
- Câu chữ cụ thể, ví dụ mã, và cách gọn chữ để không vượt trần.

## Rủi ro và câu hỏi mở
- [Inference] Chưa đo được agent có đọc đúng reference khi làm việc, vì eval thật đang dừng.
- Mẫu mã Java và Python mới không được biên dịch hay chạy trong repo này, nên gắn `[Unverified]`.
