# Báo cáo: khoảng thiếu của plugin backend, frontend, engineering so với các repo skill hàng đầu

Ngày 2026-12-30. aip tại `ce81899c`. Chỉ đọc và đề xuất, chưa sửa skill nào.

[Inference] Thứ hạng, giá trị, cỡ và chỗ đặt trong báo cáo là phán đoán. Phần có `file:dòng` là trích từ file đã đọc.

## Kết luận

- **aip không thiếu mảng lớn nào** trong stack Java/Spring, Python, React. Các repo được so hơn aip ở quy tắc cụ thể, không hơn ở quy trình hay cưỡng chế bằng máy.
- Tìm được **44 khoảng thiếu**: backend 11, frontend 12, engineering kỹ thuật 12, quy trình spec 9 `calc: 11 + 12 + 12 + 9 = 44`. **16 mục đáng làm trước**, đều đặt được vào `references/` hoặc sửa vài dòng ở skill có sẵn, không cần skill mới.
- **Chưa thêm Rust.** Phần web (axum, sqlx) ở các repo được so còn mỏng, và aip phải làm mới template, structure-tool, luật ranh giới. Có project Rust thật thì mở lại.
- **Điểm yếu của căn cứ:** 16 cụm sự cố đã ghi ở `evolution/clusters.md` chủ yếu nằm ở `plan-execution`, hook, viết spec và viết plan. Không cụm nào thuộc skill backend hay frontend. Vì vậy 10 mục backend và frontend dưới đây dựa trên so sánh nội dung, chưa dựa trên lỗi đã xảy ra khi dùng.

## 16 mục đáng làm trước

Mọi mục đã được kiểm lại bằng grep trên `plugins/`, `core/`, `workflows/` ở lượt này, trừ mục ghi khác. Cỡ S dưới khoảng 60 dòng, M khoảng 60–150 dòng.

### Backend

| Mã | Khoảng thiếu | Vì sao đáng làm | Tham khảo | Đặt ở | Cỡ |
|---|---|---|---|---|---|
| B1 | Lỗi validation và JSON hỏng không đi qua khuôn `{code, message, traceId}` | Frontend nhận hai dạng lỗi từ cùng một API. Grep `MethodArgumentNotValid`, `RequestValidationError` không có kết quả | `awesome-copilot: skills/java-springboot/references/rest-api.md:56` | `cross-cutting/exceptions-i18n.md`, `backend-api-contract/references/openapi-first.md` | S |
| B2 | Bẫy bất đồng bộ: `@Async` gọi nội bộ, mất ngữ cảnh bảo mật và log, gọi blocking trong route async Python | Lỗi thường lọt test luồng chính. aip chỉ nhắc blocking ở phần profile (`profiling-python.md:60`) | `claude-code-java: skills/concurrency-review/SKILL.md:96-200`; `ECC: agents/fastapi-reviewer.md:54` | `practices/concurrency.md` (mới), `review-dimensions.md` Trục 1 | M |
| B3 | Cách hiện thực `Idempotency-Key` | aip yêu cầu có khoá (`resilience-cache.md:25`) nhưng không nói lưu ở đâu, trả lại gì, cùng khoá khác body thì sao. Chạm tiền và ghi trùng | `Jeffallan: skills/api-designer/references/rest-patterns.md:236-240` (chỉ nêu header; phần thiết kế phải tự viết) | `practices/data-access.md` | S |
| B4 | Mặc định ORM lúc chạy: `open-in-view`, `LazyInitializationException`, cạn pool | Kết nối DB bị giữ tới khi ghi xong response. Grep `open-in-view`, `LazyInit` không có kết quả | `awesome-copilot: skills/java-hibernate-jpa/references/fetching-and-n-plus-one.md:78-85` | `practices/data-access.md` | S |

### Frontend

| Mã | Khoảng thiếu | Vì sao đáng làm | Tham khảo | Đặt ở | Cỡ |
|---|---|---|---|---|---|
| F1 | Error boundary cho lỗi render và lỗi tải chunk | Một lỗi render có thể làm trắng màn hình. aip chỉ nhắc ở template FSD và Micro-Frontend | `ECC: skills/react-patterns/SKILL.md:116-128` | `states-and-errors.md`, `review-dimensions.md` | M |
| F2 | Biến `VITE_*` nằm công khai trong bundle; source map ở production | Lộ khoá. aip chỉ cấm hardcode, không có dòng nào về `VITE_` ngoài config | `ECC: rules/react/security.md:103-116` | `templates/architecture/references/security-and-auth.md` | S |
| F3 | Lint `react-hooks` và `jsx-a11y` | Máy bắt được lỗi hiện phải soát tay. Grep hai tên không có kết quả | `ECC: rules/react/hooks.md:181-187` | `frontend-init/references/boundary-lint-install.md` | S |
| F4 | Trạng thái lọc, tab, trang trên URL | Mất deep link và nút Back. Template đang đặt chúng ở store/hooks (`react-feature-based.template.md:211`) | `vercel-labs: skills/web-design-guidelines/references/command.md:97` | bảng state của template, `server-state-advanced.md` | S |
| F5 | A11y mức trang: skip link, `<title>` khi đổi route, reduced motion, reflow 320px, vùng chạm | Lỗi phổ biến, soát được từ diff. aip mới có mức component | `awesome-copilot: instructions/a11y.instructions.md`; `addyosmani: references/accessibility-checklist.md:52` | `review-dimensions.md` Trục 4, `fidelity-checklist.md` | M |
| F6 | Waterfall request, lazy route, component khai trong component, transition | aip hiện chủ yếu xử lý sau khi đo | `vercel-labs: skills/react-best-practices` (70 quy tắc, nhóm `async`, `bundle`, `rerender`) | `review-dimensions.md`, `refactor-catalog.md` | M |

### Engineering

| Mã | Khoảng thiếu | Vì sao đáng làm | Tham khảo | Đặt ở | Cỡ |
|---|---|---|---|---|---|
| E1 | Tìm biến thể cùng gốc sau khi sửa một bug | Sửa một chỗ, sót chỗ giống. aip chỉ tìm "đoạn tương tự đang chạy đúng", ngược hướng cần tìm | `trailofbits: plugins/variant-analysis/skills/variant-analysis/SKILL.md:25-48` | reference mới của `engineering-debugging`, `workflow-bugfix` và `workflow-security-review` trỏ tới | S |
| E2 | Thu nhỏ ca tái hiện, 3–5 giả thuyết xếp hạng, tăng tỉ lệ tái hiện lỗi chập chờn | Chạm mọi lần debug. aip đi từng giả thuyết một; thu nhỏ ca chỉ có cho lỗi LLM | `mattpocock: skills/engineering/diagnosing-bugs/SKILL.md:20-98` | `engineering-debugging/SKILL.md` pha 1 và 3 | S |
| E3 | Cách xác minh finding bảo mật là thật | `workflow-security-review` bước 4 bảo "loại false positive" nhưng không nói cách | `trailofbits: plugins/fp-check/skills/fp-check/SKILL.md:38-53` | reference mới của `engineering-quality-gate` | S |
| E4 | Review bảo mật theo diff: xem lịch sử của dòng kiểm quyền bị gỡ, đếm nơi gọi | Bắt được việc vô tình gỡ validate hay kiểm quyền. Grep `git blame`, `git log -S` không có kết quả | `trailofbits: plugins/differential-review/skills/differential-review/methodology.md:92-163` | reference của `engineering-quality-gate` | M |
| E5 | Bugfix, performance, security-review không cập nhật spec sống | `branch-finish/SKILL.md` cho ba workflow này chỉ làm bước 6, bỏ bước gộp spec. Spec lệch code theo đúng đường sửa hay dùng | `OpenSpec: schemas/spec-driven/schema.yaml:36-42` (mỗi thay đổi khai năng lực hoặc khai rõ bỏ qua) | `branch-finish`, `requirement.template.md` | S |
| E6 | Lúc duyệt design chưa thấy câu chữ của quy tắc spec mới | Design chỉ ghi mã `R<n>`, câu chữ viết lúc gộp. Hai request song song có thể khai trùng số vì `check-request.mjs:641` bỏ qua hành động `thêm` | `OpenSpec: schemas/spec-driven/schema.yaml:96-100` | mục "Ảnh hưởng spec" của `design.template.md` | S |

E5 có ví dụ ngay hôm nay: bản vá hook `efc29ab4` cập nhật quy tắc R7 vì người làm nhớ, không có bước nào trong workflow yêu cầu.

## 28 mục còn lại

`calc: 44 - 16 = 28`. Nên giữ trong danh sách, làm khi có dịp chạm file đó.

- **Backend (7):** nâng version JDK và Spring Boot theo chặng (M); rate limit phía server; log qua luồng bất đồng bộ; tắt app êm; job và scheduler nhiều instance; saga; property-based và contract test.
- **Frontend (6):** bàn phím cho combobox, menu, tab theo APG; component quá nhiều cờ boolean; form (`autocomplete`, cảnh báo chưa lưu); ảo hoá danh sách và kích thước ảnh; định dạng bằng `Intl`; bỏ tối ưu không vượt nhiễu đo.
- **Engineering kỹ thuật (8):** mặc định fail-open khi thiếu cấu hình; property-based testing; sức khoẻ dependency; kỷ luật bằng chứng khi audit; threat model nhẹ; lỗi lặp lại thành lint; tiêu chí khi nào viết ADR; mock lệch thực tế.
- **Quy trình spec (7):** lưu bài học của project; đọc spec sống trước khi hỏi; gom follow-up vào một chỗ; builder check hỏi thêm "thừa phạm vi" và "trái ADR"; so giá trị ràng buộc giữa design và plan; trình tự cho refactor lan rộng; cập nhật glossary.

Hai mục trong số này rẻ và đáng ghép nếu làm quy trình spec: **đọc `docs/specs` trước khi hỏi** (`engineering-spec-writing` bước 1 đang bỏ sót thư mục này) và **gom follow-up** trong `aip status --requests`.

## Không nên lấy

| Thứ | Lý do |
|---|---|
| Câu chữ của trailofbits | Giấy phép CC BY-SA 4.0. Chỉ lấy ý, tự viết lại |
| 14 quy tắc vi tối ưu JavaScript và phần Server Components của Vercel | Gây nhiễu khi review, hoặc ngoài phạm vi SPA |
| Kho phong cách, bảng màu, font của `ui-ux-pro-max` | aip bám design system của project |
| Lệnh `clarify`, `analyze`, hiến pháp dự án của spec-kit; bộ delta và archive của OpenSpec | Làm nặng quy trình; aip đã có thẻ gom, `check-request.mjs`, ADR |
| Hội đồng nhiều persona của BMAD và compound-engineering | Tốn token; aip vừa cắt nhẹ quy trình qua ba request |
| Khối chống prompt injection lặp trong từng agent (ECC) | Tốn ngữ cảnh, đã có ở mức nền |

## Chỗ aip đang mạnh hơn

- Ranh giới kiến trúc được ép bằng máy: ArchUnit, import-linter, `check-placement`.
- Phủ tiêu chí chấp nhận bởi task và test được kiểm bằng script, không nhờ model đọc.
- Kỷ luật đo hiệu năng: ít nhất ba lần, lệch trên 10% thì không kết luận.
- Hook chặn thật, agent có phạm vi ghi, và vòng gom lỗi từ nhiều project (`aip-evolve`).

## Kỹ thuật viết skill đáng học

- Ghi rõ version mà mẫu code đã được biên dịch và chạy (`awesome-copilot: skills/java-springboot/SKILL.md:8`). aip đang gắn `[Unverified]` cho nhiều mẫu.
- Mỗi luật có cặp "báo khi" và "bỏ qua khi" (`trailofbits: plugins/insecure-defaults/references/fail-open-security.md:3-5`).
- Mỗi bước có tiêu chí xong kiểm được (`mattpocock: skills/productivity/writing-for-agents/SKILL.md:47-52`).
- Reviewer nhẹ tự nâng cấp khi thấy hậu quả nặng (`compound-engineering: skills/ce-doc-review/references/depth.md:21-29`).

## Nguồn

Số sao lấy từ GitHub API ngày 2026-12-30. Các repo được tải nông về thư mục tạm, chỉ đọc file text, không chạy gì.

| Repo | Sao | Commit | Giấy phép |
|---|---|---|---|
| `mattpocock/skills` | 361.742 | `558baad` | MIT |
| `obra/superpowers` | 345.838 | `522986d` | MIT |
| `affaan-m/ECC` | 331.978 | `74ace42` | MIT |
| `anthropics/skills` | 213.663 | không đọc | — |
| `nextlevelbuilder/ui-ux-pro-max-skill` | 176.263 | `c5bf3c9` | MIT |
| `github/spec-kit` | 157.627 | `571736d` | MIT |
| `addyosmani/agent-skills` | 127.517 | `abeb209` | MIT |
| `Fission-AI/OpenSpec` | 78.095 | `7c853de` | MIT |
| `bmad-code-org/BMAD-METHOD` | 57.532 | `2047f07` | GitHub không nhận diện được |
| `wshobson/agents` | 44.274 | `6bd8827` | MIT |
| `github/awesome-copilot` | 42.559 | `ea86873` | MIT |
| `vercel-labs/agent-skills` | 36.544 | `18e8440` | không thấy file LICENSE ở gốc |
| `EveryInc/compound-engineering-plugin` | 26.585 | `0352f7c` | MIT |
| `Jeffallan/claude-skills` | 12.847 | `2a77592` | MIT |
| `trailofbits/skills` | 9.226 | `c8b8821` | CC BY-SA 4.0 |
| `decebals/claude-code-java` | 793 | `0490434` | MIT |

Số sao đo độ phổ biến, không đo chất lượng. Nguồn cho nhiều mục hữu ích nhất lại là `trailofbits` (9 nghìn sao) và `awesome-copilot`.

## Phần chưa kiểm

- Bốn agent đọc theo mảng, chủ yếu lọc theo tên file rồi đọc sâu file đáng giá. Phần lớn ECC, wshobson, BMAD và awesome-copilot chưa được đọc toàn văn.
- `superpowers` trùng commit đã so ngày 2026-12-22 nên không đọc lại. `agent-skills` có đọc nhưng không tách được phần mới so với lần so 11/2026.
- Session chính đã soi 8 trích dẫn ở repo ngoài (đều khớp) và grep lại phần lớn 16 mục đầu trên aip. Chưa soi từng trích dẫn của 28 mục còn lại.
- Nội dung kỹ thuật của repo ngoài chưa đối chiếu tài liệu chính thức. Khi viết vào skill phải kiểm nguồn theo quy tắc hiện có của aip.
- Chưa đo được hiệu quả hành vi, vì eval thật đang tạm dừng do chưa có xác thực.
