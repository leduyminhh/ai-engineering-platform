# Requirement: làm giàu plugin backend, frontend, engineering theo 16 khoảng thiếu

## Yêu cầu gốc
Hệ thống PHẢI bổ sung 16 quy tắc B1–B4, F1–F6, E1–E6 của [report.md](report.md) vào skill và template có sẵn của `backend`, `frontend`, `engineering`, `core` và `workflows`, không thêm skill, agent, plugin hay cổng duyệt mới.

## Bối cảnh
[brief.md](brief.md) đã duyệt (route `workflow-feature`); report nêu dẫn chứng `file:dòng` và nguồn ngoài của từng mục.

## Ràng buộc
- Không chép câu chữ từ repo ngoài (`trailofbits` là CC BY-SA 4.0); tự viết lại.
- Khẳng định về framework có link tài liệu chính thức, hoặc gắn `[Unverified]`.
- Không sửa `description` của skill; không nới trần hay hạ ngưỡng của test nào.
- Chỉ part `03-engineering` sửa `core/` và `workflows/`.

## Tiêu chí chấp nhận

### Part 01-backend
- [ ] **AC1.1** (B1) — Given project dùng khuôn lỗi `{code, message, traceId}` When đọc `exceptions-i18n.md`, `openapi-first.md` và reference mẫu handler của `backend-implement` Then lỗi validation và JSON hỏng được yêu cầu trả cùng khuôn đó, contract khai schema lỗi dùng chung có `errors[]` tuỳ chọn, có mẫu handler Java (`MethodArgumentNotValidException`, `HandlerMethodValidationException`, `HttpMessageNotReadableException`) và Python (`RequestValidationError`), và `exceptions-i18n.md` ≤ 150 dòng.
- [ ] **AC1.2** (B2) — Given slice có việc chạy bất đồng bộ When đọc `practices/concurrency.md` và Trục 1 của `review-dimensions.md` (backend) Then nêu `@Async` gọi nội bộ không chạy bất đồng bộ, security context và MDC không tự sang luồng mới, gọi blocking trong `async def`, và `backend-implement/SKILL.md` trỏ tới reference đó.
- [ ] **AC1.3** (B3) — Given endpoint ghi cần `Idempotency-Key` When đọc `practices/data-access.md` Then nêu nơi lưu khoá (ràng buộc duy nhất theo chủ thể + thao tác + khoá), fingerprint của request, trả lại kết quả đã lưu khi gọi lại, `422` khi cùng khoá khác nội dung, `409` khi request đầu chưa xong, `400` khi thiếu khoá bắt buộc, và hạn giữ khoá.
- [ ] **AC1.4** (B4) — Given project dùng JPA hoặc SQLAlchemy When đọc `practices/data-access.md` Then nêu đặt `spring.jpa.open-in-view=false`, xử lý `LazyInitializationException` bằng nạp đủ trong transaction (không đổi sang `EAGER`), giá trị mặc định của connection pool và dấu hiệu cạn pool.

### Part 02-frontend
- [ ] **AC2.1** (F1) — Given app React có route tải lười When đọc `states-and-errors.md` và `review-dimensions.md` (frontend) Then yêu cầu error boundary ở mức app và route, nêu boundary không bắt lỗi trong event handler và code bất đồng bộ, và cách xử lý lỗi tải chunk có `vite:preloadError` với chống lặp reload.
- [ ] **AC2.2** (F2) — Given app Vite When đọc `security-and-auth.md` Then nêu mọi biến `VITE_*` nằm trong bundle công khai nên không chứa secret, và source map production tắt hoặc `'hidden'` và không phục vụ file `.map` công khai.
- [ ] **AC2.3** (F3) — Given `frontend-init` cài lint When đọc `boundary-lint-install.md` Then nêu cài `eslint-plugin-react-hooks` và `eslint-plugin-jsx-a11y` với cấu hình flat, kiểm peer dependency của ESLint trước, và giữ cổng hỏi đồng ý, không tự cài.
- [ ] **AC2.4** (F4) — Given trạng thái lọc, tab, trang, sắp xếp When đọc bảng "Ranh giới state" của 3 template kiến trúc và `server-state-advanced.md` Then trạng thái cần chia sẻ, bookmark hoặc Back được đặt ở URL search params, store chỉ giữ trạng thái tạm.
- [ ] **AC2.5** (F5) — Given review hoặc dựng một trang When đọc Trục 4 của `review-dimensions.md` và `fidelity-checklist.md` Then có skip link, `<title>` đổi theo route, `prefers-reduced-motion`, reflow 320 CSS px và vùng chạm tối thiểu 24×24 CSS px, mỗi mục ghi mã và mức WCAG 2.2.
- [ ] **AC2.6** (F6) — Given review hoặc refactor When đọc `review-dimensions.md` và `refactor-catalog.md` Then có dấu hiệu request waterfall, route nặng không tải lười, component khai trong component, và transition cho cập nhật không khẩn (không dùng cho ô nhập).

### Part 03-engineering
- [ ] **AC3.1** (E1) — Given một bug đã xác định nguyên nhân gốc When đi Bước root cause của `workflow-bugfix` hoặc Bước xác minh của `workflow-security-review` Then có chỉ dẫn tìm biến thể cùng gốc theo reference của `engineering-debugging`, và biến thể tìm được được trình người dùng quyết sửa trong lần này hay để follow-up.
- [ ] **AC3.2** (E2) — Given đang debug When đọc pha 1 và pha 3 của `engineering-debugging` Then có thu nhỏ ca tái hiện, lập 3–5 giả thuyết xếp hạng rồi kiểm từng cái, và tăng tỉ lệ tái hiện lỗi chập chờn mà không dùng `sleep` hay nới timeout.
- [ ] **AC3.3** (E3) — Given finding bảo mật cần xác minh When theo reference của `engineering-quality-gate` Then mỗi finding có kết luận `xác nhận`, `bác bỏ` hoặc `chưa kiểm được` kèm bằng chứng về nguồn input, đường tới sink, lớp chặn có sẵn và khả năng tới được, và `workflow-security-review` Bước 4 trỏ tới.
- [ ] **AC3.4** (E4) — Given review bảo mật theo diff When theo reference của `engineering-quality-gate` Then mỗi dòng kiểm quyền hay validate bị gỡ hoặc nới được tra lịch sử (`git log -S`, `git blame`) và đếm nơi gọi của hàm bị đổi.
- [ ] **AC3.5** (E5) — Given sửa lỗi qua `workflow-bugfix`, `workflow-performance` hoặc `workflow-security-review` When trình diff để duyệt Then thẻ có dòng `Ảnh hưởng spec: <năng-lực> R<n>` hoặc `Không ảnh hưởng: <lý do>`, có ảnh hưởng thì spec sống được sửa trong commit sửa lỗi, và workflow không tạo thêm file trong project, commit hay cổng.
- [ ] **AC3.6** (E6) — Given design khai thêm hoặc đổi quy tắc spec When đọc mục "Ảnh hưởng spec" của `design.template.md` và bước gộp spec Then mỗi mã `thêm`/`đổi` có câu chữ quy tắc ngay trong design, `check-request.mjs` không cảnh báo vì dòng câu chữ đó, và bước gộp lấy câu chữ từ đó.

### Toàn request
- [ ] **AC4.1** — Given cả ba part đã xong When chạy `npm test` và `npm run build` Then exit 0; tổng description ≤ 18.500 ký tự, floor ≤ 48.000, routing positive ≥ 90% và negative ≥ 95%, không trần cỡ skill nào tăng.
- [ ] **AC4.2** — Given nội dung chiếu đã đổi When chạy `node cli/lib/versions.mjs` sau build Then mỗi manifest có nội dung đổi đã bump đúng một lần và version lock khớp build.
