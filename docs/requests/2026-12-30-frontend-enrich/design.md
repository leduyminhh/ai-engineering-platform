# Thiết kế: Làm giàu nội dung plugin frontend (P3b)

- Ngày: 2026-12-30
- Trạng thái: approved — G1 đã duyệt 2026-12-30
- Requirement: [requirement.md](../2026-12-25-aip-upgrade-roadmap/requirement.md) (AC4.1, AC4.3); phạm vi theo [design.md](../2026-12-25-aip-upgrade-roadmap/design.md) mục `### P3b — frontend`

## Vấn đề và lý do

Roadmap P3b liệt kê năm phần còn thiếu của plugin `frontend` và một mục cần chọn làm hay park:

1. `frontend-init` cài boundary lint từ `eslint-boundaries.*.jsonc` đã có.
2. Form/validation.
3. Auth, route guard, XSS/CSP.
4. Kiểm Figma bằng screenshot, axe và visual regression.
5. Server-state nâng cao.
6. Storybook (người dùng đã chốt PARK — ghi ở mục [Park](#park-storybook)).

Hiện trạng đo trong worktree ngày 2026-12-30 (nhánh `worktree-frontend-enrich-p3b`, cắt từ `e597fccf`):

- **Floor tĩnh:** 45.139 ký tự (`baseline` 11.346, `claudeMd` 4.854, `claudeTemplates` 3.109, `skillListing` 20.236, `agentListing` 4.426, `bootstrap` 1.168); trần lộ trình 48.000; phần cấp cho P3b là 250 ký tự.
- **Routing:** positive 226/251 (90%), negative 175/184 (95%) — đúng sát ngưỡng, không có biên dự phòng.
- **Ngân sách description:** tổng description skill/agent xuất bản 18.391/18.500 ký tự (còn 109 ký tự; `calc: 18500 - 18391 = 109`). Contract 72 chặt hơn phần floor 250 của P3b.
- **Cỡ SKILL.md đã build:** `frontend-code-review` chạm đúng trần khoá 12.946 ký tự (không còn dư); các skill khác còn dư nhưng `frontend-testing` chỉ còn 658, `frontend-fix` 465, `frontend-data-integration` 981, `frontend-migrate-architecture` 1.048 ký tự.
- **Boundary lint:** `eslint-boundaries.feature-based.jsonc` và `eslint-boundaries.fsd.jsonc` có sẵn trong `plugins/frontend/templates/architecture/references/` và được ship cùng 8 skill có `sharedAssets: templates/architecture`, nhưng `frontend-init` chỉ nhắc chọn kiến trúc, không có bước cài/ghi cấu hình lint vào project đích. Có mâu thuẫn nội bộ về công cụ chính cho Feature-Based: `ARD.md` và `boundary-tooling.md` ghi `eslint-plugin-boundaries`, còn `eslint-boundaries.feature-based.jsonc` và `react-feature-based.template.md` đánh dấu `import/no-restricted-paths` là khuyến nghị; hàng Feature-Based trong `ARD.md` còn ghi `app → pages → features` (Feature-Based không có `pages`).
- **Form/validation:** chỉ có một dòng trong `frontend-implement/references/interaction-tiers.md` (controlled + validate cơ bản hoặc `react-hook-form` nếu project dùng); `states-and-errors.md` chỉ nói "lỗi theo trường thì đổ vào form" mà không có cách map lỗi trường từ 400/422 hay chống double-submit.
- **Auth/route guard/XSS/CSP:** chỉ có ghi chú rải rác (`frontend-data-integration` KHÔNG quyết định nơi lưu token/luồng refresh; template Micro-FE nói host giữ auth/session; `frontend-code-review` nhắc `dangerouslySetInnerHTML`). Không có hướng dẫn guard route, kiểm quyền, XSS sink, CSP.
- **Screenshot/axe/visual regression:** `frontend-manual-check` có chụp ảnh bốn trạng thái và đối chiếu mockup bằng mắt; `fidelity-checklist.md` đòi dẫn chứng "đã chạy thật"; request `2026-11-13-frontend-ui-verify` cố ý hoãn test tự động `toHaveScreenshot`/axe sang request sau. Chưa có reference cho axe, visual regression hay quy trình so Figma.
- **Server-state nâng cao:** chỉ có `useQuery`/`useMutation` cơ bản, `invalidateQueries`, bốn trạng thái; chưa có query key convention, stale/gc, optimistic update có rollback, phân trang/infinite, prefetch, cache theo phiên đăng nhập, huỷ request.
- **Con trỏ P3e:** `rg -n "workflow-output-contract" plugins/frontend` không có kết quả (0 match); các con trỏ `core:principles` trong frontend vẫn đúng vì principles giữ phần worker và có dòng trỏ sang `plan-execution/references/output-contract.md`. P3b không cần sửa con trỏ nào vì P3e.

## Quyết định đã chốt

Người dùng đã chốt:

- **PARK Storybook**: không đưa Storybook vào phạm vi P3b; lý do ghi ở mục [Park](#park-storybook).
- Các ràng buộc lộ trình: floor tối đa 48.000, phần P3b 250 ký tự; trần `SKILL.md` đã build 12.000; routing positive ≥ 90%, negative ≥ 95%; request con không sửa `docs/requests/2026-12-25-aip-upgrade-roadmap/design.md` hay file dùng chung khác ngoài phạm vi nhánh của mình.

### Quyết định của agent — đã chốt ở G1 (2026-12-30)

Người dùng duyệt G1 ngày 2026-12-30 theo đúng khuyến nghị A ở mọi câu Q1–Q6; các phương án khác giữ lại để tham khảo.

| # | Câu hỏi | Khuyến nghị (đặt đầu) | Phương án khác | Đổi thì chạm |
|---|---|---|---|---|
| Q1 | Công cụ chính cho boundary lint | **A. `eslint-plugin-boundaries` cho cả 3 kiến trúc** (Feature-Based dùng biến thể B trong `eslint-boundaries.feature-based.jsonc`, FSD như file có sẵn, Micro-FE theo từng app); sửa nhãn khuyến nghị trong jsonc + `ARD.md`/`boundary-tooling.md` cho khớp | B. Feature-Based dùng `import/no-restricted-paths` (eslint-plugin-import, giữ bulletproof-react), FSD/Micro-FE dùng `eslint-plugin-boundaries` | AC1.1, AC1.2 |
| Q2 | Cách `frontend-init` ghi cấu hình lint vào project đích | **A. Phát hiện ESLint flat/legacy + plugin đã cài, chỉ tạo/merge sau khi người dùng đồng ý; không tự cài package; nếu project chưa có ESLint config thì tạo file tối thiểu đúng định dạng và ghi vào báo cáo** | B. Chỉ copy `eslint-boundaries.jsonc` vào project + hướng dẫn tự ghép (không sửa ESLint config); C. Luôn tự ghi/merge không hỏi | AC1.1 |
| Q3 | Description/routing của frontend | **A. Không sửa description, không thêm fixture routing; floor giữ 0 Δ** — chỉ thêm reference, các trigger hiện có đã đủ nhóm việc | B. Thêm từ khoá (form, auth, visual regression, server-state) vào description trong ≤ 109 ký tự ngân sách description và ≤ 250 floor, rồi đo lại routing | AC6.1 |
| Q4 | Ranh giới auth/XSS/CSP với `engineering-quality-gate` | **A. Plugin frontend hướng dẫn cài đặt/phòng ngừa và dấu hiệu review (guard, lưu token, XSS sink, CSP); quét bảo mật/OWASP sâu vẫn route `engineering-quality-gate`** | B. Mở rộng `frontend-code-review` thành security review đầy đủ | AC3.1, AC3.2 |
| Q5 | Chính sách công cụ axe/visual regression | **A. Hướng dẫn tuỳ chọn dùng `@axe-core/playwright` + `toHaveScreenshot` khi project đã có Playwright/axe hoặc người dùng duyệt cài (theo E-r7); chỉ chạy local/test; không tự thêm dependency; thiếu thì ghi `not_run`/`chưa kiểm`** | B. Bắt buộc cài các package này cho mọi project frontend; C. Chỉ kiểm tay, không hướng dẫn axe/visual regression (không phủ đủ phạm vi P3b) | AC4.1 |
| Q6 | Tên năng lực spec sống mới | **A. `frontend-content`** (tạo ở bước gộp cùng root session, khai 5 yêu cầu R1–R5) | B. Tên khác (vd `frontend-guidance`); C. Không khai ảnh hưởng spec | `## Ảnh hưởng spec` |

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given `plugins/frontend/skills/frontend-init/SKILL.md` và reference cài boundary lint, When đọc, Then hướng dẫn có đủ nhánh Feature-Based/FSD/Micro-FE, nêu nguồn `architecture/references/eslint-boundaries.feature-based.jsonc` và `architecture/references/eslint-boundaries.fsd.jsonc`, phát hiện ESLint flat/legacy và plugin đã cài, hỏi người dùng trước khi sửa cấu hình ESLint hiện có, không tự cài package, ghi file đã tạo/sửa vào báo cáo và `project-knowledge/tech-stack.yml`; pin nội dung bắt các mệnh đề này.
- [ ] **AC1.2** — Given `ARD.md`, `boundary-tooling.md`, `eslint-boundaries.feature-based.jsonc` và `react-feature-based.template.md`, When đối chiếu, Then cùng một công cụ boundary chính cho Feature-Based (theo Q1), không còn câu `app → pages → features` cho Feature-Based, và biến thể còn lại được ghi rõ là tuỳ chọn; pin nội dung kiểm chuỗi mâu thuẫn vắng mặt.
- [ ] **AC2.1** — Given `frontend-implement/references/forms-and-validation.md` và mục Form trong `interaction-tiers.md`/`SKILL.md`, When đọc, Then có hướng dẫn validation schema phía client (dùng thư viện project đã có hoặc hàm thuần; không tự thêm dependency), hiển thị lỗi theo trường kèm liên kết a11y (`aria-invalid`, `aria-describedby`, focus trường lỗi đầu tiên), trạng thái disabled/pending khi submit và chống double-submit; pin nội dung bắt các mục này.
- [ ] **AC2.2** — Given `frontend-data-integration/references/states-and-errors.md` và `server-state-advanced.md`, When đọc, Then có cách map lỗi trường của 400/422 từ contract vào form state, dùng trạng thái mutation để khoá submit, không coi lỗi trường là lỗi trang, và test msw kiểm thông báo lỗi trường; pin nội dung bắt các mục này.
- [ ] **AC3.1** — Given `templates/architecture/references/security-and-auth.md`, When đọc, Then nêu chủ sở hữu auth/session theo 3 kiến trúc (shared/app/host), quy tắc lưu token (mặc định cookie `httpOnly`/cơ chế phiên sẵn có; nếu buộc localStorage thì ghi rủi ro), hành vi route guard (đang kiểm phiên, redirect kèm kiểm return URL, kiểm quyền ở route và component, server vẫn là biên quyết định, xử lý 401/403 và xoá cache khi đăng xuất); pin nội dung bắt các mục này.
- [ ] **AC3.2** — Given cùng `security-and-auth.md` và `frontend-code-review/references/review-dimensions.md`, When đọc, Then có dấu hiệu XSS (cấm `dangerouslySetInnerHTML` chưa làm sạch, sanitize khi bắt buộc, kiểm protocol URL, `rel="noopener noreferrer"`), yêu cầu CSP (header/meta, nonce/hash, report-only, tránh `unsafe-inline`/`unsafe-eval`) và dấu hiệu review tương ứng; SKILL.md của `frontend-code-review` không tăng cỡ; pin nội dung bắt các mục này.
- [ ] **AC4.1** — Given `frontend-e2e-testing/references/visual-and-a11y.md`, `frontend-manual-check/references/walkthrough.md` và `fidelity-checklist.md`, When đọc, Then có hướng dẫn đối chiếu screenshot với Figma (cùng viewport/trạng thái, ghi `[ước lượng]`), axe tự động khi có công cụ, visual regression bằng `toHaveScreenshot` (baseline được duyệt, môi trường ổn định, chỉ local/test, xin phép dependency theo E-r7, thiếu thì `not_run`/`chưa kiểm`); pin nội dung bắt các mục này.
- [ ] **AC5.1** — Given `frontend-data-integration/references/server-state-advanced.md` và con trỏ trong `frontend-data-integration/SKILL.md`, When đọc, Then có query key convention, `staleTime`/`gcTime`, invalidation sau mutation, optimistic update kèm rollback, phân trang/infinite query/prefetch, cache gắn phiên đăng nhập và xoá khi logout, huỷ request, cách test bằng msw không soi cache nội bộ; pin nội dung bắt các mục này.
- [ ] **AC6.1** — Given nhánh P3b hoàn tất, When chạy `npm test`, `node scripts/floor-score.mjs`, `node scripts/skill-size.mjs`, `node scripts/routing-score.mjs`, Then `npm test` xanh; floor không vượt 45.389 (`calc: 45139 + 250 = 45389`) và theo khuyến nghị không tăng (`calc: 45139 + 0 = 45139`); tổng description ≤ 18.500 (hiện còn 109, `calc: 18500 - 18391 = 109`); routing positive ≥ 90% và negative ≥ 95%; không SKILL.md đã build nào vượt trần 12.000 hoặc trần khoá (riêng `frontend/frontend-code-review` ≤ 12.946); `plugins/frontend/.manifest.json` bump một lần và `plugins/_versions.lock.json` được cập nhật.
- [ ] **AC6.2** — Given phạm vi P3b ở roadmap, When đọc design này, Then mỗi mục trong 6 mục (5 mục làm + Storybook park) có file dự kiến trong repo hoặc lý do park; ghi rõ không thêm skill mới nên AC4.3 không áp dụng; danh sách file dự kiến khớp với thay đổi thực tế.
- [ ] **AC6.3** — Given `plugins/frontend/`, When chạy `rg -n "workflow-output-contract" plugins/frontend`, Then 0 kết quả và các con trỏ `core:principles` hiện có vẫn còn giá trị sau P3e; kết quả ghi vào báo cáo kết thúc nhánh.

## Thiết kế

### 0. Nguyên tắc chung và nơi đặt nội dung

- **Ưu tiên references/asset thay vì thêm skill hay description** (design lộ trình): mọi nội dung mới nằm ở `references/` của skill có sẵn hoặc `templates/architecture/references/` (shared asset của plugin frontend, ship cùng 8 skill có `sharedAssets: templates/architecture`). Không thêm skill mới nên không tính floor, không cần fixture routing/Verification mới (AC4.3 không áp dụng).
- **Không sửa `frontend-code-review/SKILL.md`**: bản build đang đúng trần khoá 12.946 ký tự (dư 0). Thay đổi review đưa vào `references/review-dimensions.md`.
- **Contract 81**: mỗi reference mới trong `skills/<skill>/references/` phải được `SKILL.md` của chính skill đó nêu đường dẫn `references/<tên>`. Reference dài hơn 100 dòng phải có `## Mục lục` là H2 đầu tiên, liệt kê đúng mọi H2 còn lại theo thứ tự. `walkthrough.md` hiện 98 dòng, sau khi thêm mục sẽ vượt 100 → phải thêm mục lục.
- **Không sửa mô tả skill/agent, không thêm fixture routing** (theo Q3 khuyến nghị): routing đang đúng sát ngưỡng 90%/95%; description tổng chỉ còn 109 ký tự. Floor Δ = 0; không phải cập nhật `test/floor/floor.lock.json` trên nhánh này.
- **Không tự cài dependency vào project đích**: mọi gợi ý thư viện (react-hook-form, zod, DOMPurify, @axe-core/playwright, jest-axe) đều theo stack dò từ `package.json`; thiếu thì đề xuất và hỏi, không tự cài.
- **Tiếng Việt có dấu**, UTF-8 không BOM, LF cho mọi file nội dung.
- **Ranh giới với plugin engineering**: quét bảo mật/OWASP sâu vẫn thuộc `engineering-quality-gate` (theo Q4 khuyến nghị); frontend chỉ giữ hướng dẫn xây dựng an toàn và dấu hiệu review.

### 1. `frontend-init` cài boundary lint từ `eslint-boundaries.*.jsonc`

**Hiện trạng:** config jsonc nằm ở `templates/architecture/references/`; `frontend-init` mới chỉ chọn kiến trúc và ghi tài liệu. Mâu thuẫn công cụ giữa `ARD.md`/`boundary-tooling.md` (`eslint-plugin-boundaries`) với jsonc/template Feature-Based (`import/no-restricted-paths` khuyến nghị); `ARD.md` còn ghi sai tầng (`app → pages → features`).

| Hướng | Nội dung | Đánh đổi |
|---|---|---|
| A (khuyến nghị) | Thống nhất `eslint-plugin-boundaries` làm công cụ chính cho cả 3 kiến trúc; Feature-Based dùng biến thể B (element-types + entry-point) từ `eslint-boundaries.feature-based.jsonc`, FSD dùng `eslint-boundaries.fsd.jsonc`; Micro-FE dùng FSD cho từng remote và ghi chú ranh giới `packages/*` | Một plugin, không phải thêm zones mỗi lần tạo feature, hỗ trợ luật public API `entry-point`; phải sửa nhãn khuyến nghị trong jsonc/ARD/template cho khớp |
| B | Feature-Based dùng `import/no-restricted-paths` (eslint-plugin-import, đúng bulletproof-react); FSD/Micro-FE dùng `eslint-plugin-boundaries` | Bám bulletproof-react gốc, nhưng phải duy trì zones thủ công mỗi feature và không hỗ trợ entry-point; hai plugin cho hai kiến trúc |

Thiết kế thực hiện (theo Q1/Q2 khuyến nghị):

- Thêm reference `plugins/frontend/skills/frontend-init/references/boundary-lint-install.md`, trỏ từ bước chọn kiến trúc trong `frontend-init/SKILL.md` (ví dụ "Cài boundary lint (khi người dùng đồng ý): xem `references/boundary-lint-install.md`, đọc khi project dùng ESLint").
- Reference mô tả luồng:
  1. Chọn file nguồn theo kiến trúc đã chốt: Feature-Based → `architecture/references/eslint-boundaries.feature-based.jsonc`; FSD → `architecture/references/eslint-boundaries.fsd.jsonc`; Micro-FE → áp FSD cho từng `apps/<remote>` và ghi chú `packages/*`; không có kiến trúc ESLint thì bỏ qua, ghi lý do.
  2. Dò stack thật: `package.json` (ESLint version, có `eslint-plugin-boundaries`/`eslint-plugin-import` chưa), file config hiện có (`eslint.config.*` flat hay `.eslintrc*` legacy, hoặc `eslintConfig` trong `package.json`), alias `@/*` trong `tsconfig`.
  3. Không tự cài package: thiếu plugin thì nêu lệnh `npm i -D ...` và hỏi; chưa đồng ý thì dừng, chỉ ghi đề xuất.
  4. Hỏi trước khi tạo/sửa cấu hình ESLint (lưu ý `frontend-init` chỉ scaffold tài liệu/config, không sinh code ứng dụng; ghi ngoại lệ cho file config ESLint tương tự `.gitignore`). Nếu đã có config: chỉ thêm khối boundary, giữ nguyên rule/plugin khác và không đè mục `## Rule lint đề xuất` của `frontend-ui-inventory`.
  5. Chuyển khối `settings`/`plugins`/`rules` từ jsonc sang cú pháp config của project (flat: import plugin + export mảng config; legacy: merge vào `.eslintrc`); ghi rõ rule đặt `error` hay cảnh báo theo gợi ý `boundary-tooling.md` (giới thiệu dần bằng `warn` rồi `error`).
  6. Ghi file đã tạo/sửa, lệnh kiểm đề xuất (`eslint`/`npm run lint`), plugin còn thiếu vào báo cáo cuối và `project-knowledge/tech-stack.yml`; không chạy `npm install`.
- Làm rõ trong jsonc/ARD/template (Q1): nhãn công cụ chính thống nhất, nêu biến thể kia là thay thế; sửa hàng Feature-Based trong `ARD.md` thành luật `shared → features → app` (không `pages`). Ưu tiên cập nhật câu chữ tối thiểu, không viết lại cả template; giữ `feature-public-api.md` và `boundary-tooling.md` khớp.
- Không thay đổi vị trí file `eslint-boundaries.*.jsonc` để link hiện có trong template/ARD còn đúng.

### 2. Form/validation

Nội dung mới: `plugins/frontend/skills/frontend-implement/references/forms-and-validation.md` (mới, mục lục nếu > 100 dòng) + sửa `interaction-tiers.md` và `frontend-implement/SKILL.md` để trỏ vào; bổ sung phần lỗi trường/submit vào `frontend-data-integration/references/states-and-errors.md`; bổ sung dấu hiệu vào `frontend-code-review/references/review-dimensions.md` (Trục 1, form) và test gợi ý vào `frontend-testing/references/test-strategy.md` (mục 3, form).

Phạm vi nội dung:

- **Schema và tầng đặt:** schema validate ở `model` (FSD) / `hooks` hoặc `utils` của feature (Feature-Based), không nhét vào presentational; dùng thư viện project đã có (zod/yup/valibot hoặc `react-hook-form` resolver), không có thì hàm validate thuần + controlled input; không tự thêm dependency.
- **Trạng thái form:** `idle`/`submitting` (mutation pending)/`success`/`error`; khoá nút khi đang gửi, chống double-submit, giữ giá trị người dùng khi lỗi, reset có chủ ý sau thành công; validate khi blur/submit theo AC, không validate vừa gõ gây ồn.
- **Lỗi trường từ server:** map 400/422 theo contract (mã lỗi/field), gộp client + server errors, lỗi không gắn trường thành lỗi form; không hiển thị stack/chi tiết máy chủ.
- **A11y:** `label` liên kết, `aria-invalid`, `aria-describedby` trỏ tới thông báo lỗi, thông báo lỗi trong vùng đọc được (`role="alert"`/`aria-live`), focus trường lỗi đầu tiên sau submit, thứ tự tab hợp lý.
- **Mẫu cho 3 kiến trúc:** nêu file đặt schema/form/hook ở Feature-Based, FSD (`model`/`ui`), Micro-FE (nội bộ remote theo FSD; host không giữ form nghiệp vụ).
- **Test:** render + `userEvent` kiểm thông báo lỗi theo role/label, disable khi thiếu hợp lệ/đang gửi; container + msw cho lỗi 400/422 theo trường.

### 3. Auth, route guard, XSS/CSP

Nội dung mới: `plugins/frontend/templates/architecture/references/security-and-auth.md` (thuộc shared asset `templates/architecture`, ship cho 8 skill có `sharedAssets`; trỏ từ `frontend-implement/SKILL.md`, `frontend-data-integration/SKILL.md`, `frontend-init/SKILL.md` mục tài liệu kiến trúc, và từ `ARD.md`; không phụ thuộc đường dẫn của skill nào). Bổ sung dấu hiệu vào `frontend-code-review/references/review-dimensions.md` (Trục 1/Trục 2) — không sửa `frontend-code-review/SKILL.md`.

Phạm vi nội dung:

- **Chủ sở hữu auth/session theo kiến trúc:** Feature-Based: `lib/auth` + `stores` (client-state phiên), guard ở `app`; FSD: `shared/auth` hoặc `app/providers`, session ở `app`; Micro-FE: `apps/host/src/session` là chủ sở hữu, bơm user/flag xuống remote qua props/context (đã khớp template Micro-FE), remote không tự gọi phiên/hardcode quyền.
- **Lưu token và bí mật:** ưu tiên cookie `httpOnly`/cơ chế phiên do backend đặt; nếu project đang lưu token ở `localStorage`/`sessionStorage`/memory thì ghi rõ rủi ro XSS và không hardcode secret/base URL; không quyết định luồng refresh trong `frontend-data-integration` (giữ ranh giới hiện có) — hướng dẫn này nằm ở tầng kiến trúc/auth, còn data-integration chỉ map 401.
- **Route guard:** trạng thái `checking`/`allowed`/`redirect`; không render nội dung bảo vệ khi chưa biết phiên; redirect tới login kèm `returnTo` chỉ nhận đường dẫn tương đối nội bộ (chặn open redirect `//`, URL ngoài); kiểm quyền theo role/permission ở route và ẩn/disable hành động ở component; ghi rõ client guard chỉ là UX, server là biên quyết định; 401 → đăng xuất/làm mới theo cơ chế project; 403 → trang không có quyền, không lộ dữ liệu; logout xoá cache server-state (query client) và state nhạy cảm.
- **XSS:** React mặc định escape; cấm `dangerouslySetInnerHTML` với dữ liệu chưa làm sạch; bắt buộc dùng sanitizer đã có/được duyệt (vd DOMPurify) và ghi rõ lý do; kiểm protocol URL trước khi đưa vào `href`/`src` (chặn `javascript:`, `data:` khi không cần); `target="_blank"` kèm `rel="noopener noreferrer"`; không dựng HTML bằng nối chuỗi; không render lỗi máy chủ thô.
- **CSP:** ưu tiên header HTTP ở server/hosting, `meta` chỉ khi không có quyền set header (ví dụ SPA tĩnh); khởi đầu `default-src 'self'`, `script-src` với nonce/hash nếu SSR, `connect-src` khớp API, `img-src`/`style-src` theo nhu cầu; tránh `unsafe-inline`/`unsafe-eval`; dùng `Content-Security-Policy-Report-Only` khi chuyển tiếp; ghi rõ CSP là lớp giảm thiệt hại, không thay sanitize/escape.
- **Review signs:** `review-dimensions.md` thêm dấu hiệu (dangerouslySetInnerHTML, lưu token localStorage, redirect nhận URL ngoài, thiếu guard khi render route bảo vệ, thiếu header/meta CSP, hardcode secret) và vẫn route quét bảo mật sâu sang `engineering-quality-gate`.

### 4. Kiểm Figma bằng screenshot, axe và visual regression

| Hướng | Nội dung | Đánh đổi |
|---|---|---|
| A (khuyến nghị) | Reference hướng dẫn + mẫu cấu hình cho Playwright (`toHaveScreenshot`, `@axe-core/playwright`) và kiểm nhanh component bằng `jest-axe`/`vitest-axe` (nếu project đã có); mở rộng walkthrough tay để đối chiếu Figma và chạy axe khi công cụ có; không thêm script thực thi vào plugin | Phủ đủ 3 cách kiểm (screenshot so Figma, axe, visual regression) mà vẫn zero-dep cho aip; phụ thuộc project có Playwright/axe hoặc người dùng duyệt cài; không tự động hoá được việc so pixel với file Figma |
| B | Thêm script Node dùng Playwright của project như `frontend-performance/scripts/playwright-measure.mjs` để chụp ảnh + chạy axe | Cụ thể hơn, nhưng phải bảo trì script và API Playwright giữa các phiên bản; scope P3b không yêu cầu script |
| C | Chỉ nâng cấp quy trình tay (screenshot + mắt), không hướng dẫn axe/visual regression | Nhẹ nhất nhưng không phủ phạm vi P3b |

Thiết kế (theo A):

- Thêm `plugins/frontend/skills/frontend-e2e-testing/references/visual-and-a11y.md` (mới), trỏ từ `frontend-e2e-testing/SKILL.md` với điều kiện đọc; nội dung:
  - **Screenshot đối chiếu Figma:** chụp cùng viewport/breakpoint, state, theme, dữ liệu seed; so layout/token/spacing; sai lệch ghi kèm ảnh và `[ước lượng]` nếu do mắt; ảnh lưu ngoài git theo quy ước hiện có (`.aip/runs/.../ui-check/`) hoặc baseline e2e theo chính sách project.
  - **Axe:** `@axe-core/playwright` trên vài trang/state chính khi project đã có Playwright hoặc người dùng duyệt cài (E-r7); fail theo mức độ (`serious`/`critical` chặn, `moderate`/`minor` ghi nợ); loại trừ có lý do, không tắt rule để cho qua; thêm lựa chọn `jest-axe`/`vitest-axe` cho component nếu runner hỗ trợ; axe chỉ bắt một phần a11y, vẫn cần kiểm bàn phím/focus.
  - **Visual regression:** `expect(page).toHaveScreenshot(...)` hoặc `toHaveScreenshot` trên khối ổn định, tắt animation/caret, cố định viewport/font/timezone/locale, dữ liệu seed cố định; baseline nằm trong repo và chỉ cập nhật sau khi review diff ảnh; `maxDiffPixelRatio` nhỏ có lý do; chạy local/test, không trỏ staging/production; môi trường khác máy (font rendering) ghi rõ và ưu tiên container/baseline cùng môi trường; thiếu Playwright/dependency → `not_run` + lý do, không tự cài.
- Sửa `frontend-manual-check/references/walkthrough.md`: thêm mục `## Đối chiếu Figma và axe` (hoặc tên tương đương) nêu cùng viewport/state, so token/layout, ghi `[ước lượng]`, ưu tiên thử axe nếu công cụ trình duyệt hỗ trợ (`[Unverified]` tên công cụ), ghi `chưa kiểm` nếu không có công cụ; thêm `## Mục lục` ở đầu file (vì file vượt 100 dòng).
- Sửa `frontend-implement/references/fidelity-checklist.md`: dòng "Đã chạy thật và đối chiếu mockup" bổ sung dẫn chứng screenshot/axe/visual regression nếu có, không có thì ghi `chưa kiểm` kèm lý do (không mâu thuẫn quy ước hiện có).
- Sửa `frontend-testing/references/test-strategy.md`: thêm gợi ý kiểm a11y tự động ở tầng component (`jest-axe`/`vitest-axe` tuỳ chọn) vào mục 3 hoặc mục 6, không đổi H2 để khỏi phải sửa mục lục (hoặc cập nhật mục lục nếu thêm H2); giữ nguyên lưu ý visual test thuộc review mắt/e2e.

### 5. Server-state nâng cao

- Thêm `plugins/frontend/skills/frontend-data-integration/references/server-state-advanced.md` (mới), trỏ từ `frontend-data-integration/SKILL.md` (mục I4 hoặc sau I5, câu "đọc khi cần query phức tạp/cache/optimistic") — giữ pointer ngắn (~150 ký tự) vì headroom 981 ký tự.
- Nội dung:
  - **Query key:** convention theo domain + tham số, factory `invoiceKeys` (đã có ví dụ trong `data-layer-by-architecture.md`), key gắn phạm vi người dùng/phiên khi dữ liệu khác nhau theo quyền; tránh key trùng giữa entity/feature.
  - **Cache policy:** `staleTime`/`gcTime` theo loại dữ liệu (danh sách biến động vs danh mục tĩnh), tránh refetch thừa/`refetchOnWindowFocus` tuỳ chọn; `select` để map/giảm re-render; `placeholderData`/`keepPreviousData` cho phân trang.
  - **Mutation và invalidation:** ưu tiên `invalidateQueries` theo key hẹp sau `onSuccess`; `setQueryData` khi cần cập nhật tức thì; optimistic update chỉ khi UX cần, có snapshot + rollback ở `onError` và invalidate sau `onSettled`; tránh optimistic cho thao tác tài chính/không thể hoàn tác nếu AC không yêu cầu.
  - **Phân trang/infinite/prefetch:** `useInfiniteQuery` + `getNextPageParam`, `useQuery` theo trang; prefetch khi hover/route transition hoặc `prefetchQuery` ở loader; `enabled` cho query phụ thuộc; `useQueries` cho nhiều request song song.
  - **Phiên và lỗi:** khi logout/đổi user phải `queryClient.clear()`/xoá key scoped; 401 map theo `states-and-errors.md` (không tự quyết định refresh); retry policy cho lỗi mạng vs 4xx; huỷ request bằng `AbortSignal` (TanStack v5 truyền `signal` vào `queryFn`; nêu khác biệt v4/v5 và bảo đọc phiên bản thật).
  - **Test:** giữ nguyên nguyên tắc kiểm qua UI với msw, không assert nội bộ cache; thêm tình huống refetch/invalidate sau mutation, optimistic rollback khi lỗi mạng/5xx, phân trang tải trang kế, logout xoá dữ liệu cũ; mỗi QueryClient mới mỗi test (đã có trong testing-toolchain).
- Sửa `frontend-code-review/references/review-dimensions.md` (Trục 2/Trục 1): thêm dấu hiệu server-state nâng cao (query key thiếu tham số/người dùng, invalidation sai phạm vi, optimistic không rollback, cache không xoá khi logout, `useEffect`/`useState` tự đồng bộ cache).
- Có thể thêm một dòng trỏ từ `data-layer-by-architecture.md` sang file mới nếu cần (không bắt buộc; SKILL đã trỏ).

### Park Storybook

**Park**: không thêm hướng dẫn/cấu hình Storybook trong P3b. Lý do:

- Chưa có nhu cầu được nêu trong lộ trình hay trial frontend (2026-11-13) — các lỗi được phát hiện liên quan luồng thật/focus/trạng thái, không do thiếu catalog component.
- Thêm Storybook kéo theo dependency và cấu hình build lớn (nhiều package, addon, biên bản mock), trái tinh thần không thêm dependency/không tự cài và không có trong ngân sách floor/thời gian P3b.
- Nhu cầu cốt lõi mà Storybook hay dùng — xem component trong các trạng thái, kiểm a11y/visual — đã được `frontend-testing` (render theo trạng thái, jest-axe nếu có), `frontend-manual-check` (chụp ảnh trạng thái) và reference `visual-and-a11y.md` (axe/visual regression) phủ ở mức cần thiết; `frontend-ui-inventory` ghi component dùng chung không cần Storybook.
- Có thể mở request riêng khi project thật cần catalog tách khỏi app; khi đó mới chọn tool và bàn phạm vi build.

### Phạm vi file dự kiến

| File | Loại | Nội dung / AC |
|---|---|---|
| `plugins/frontend/skills/frontend-init/SKILL.md` | sửa | Trỏ reference cài boundary lint + tài liệu bảo mật; AC1.1 |
| `plugins/frontend/skills/frontend-init/references/boundary-lint-install.md` | mới | Luồng cài boundary lint cho 3 kiến trúc; AC1.1 |
| `plugins/frontend/templates/architecture/references/eslint-boundaries.feature-based.jsonc` | sửa | Thống nhất nhãn công cụ chính/theo Q1; AC1.2 |
| `plugins/frontend/templates/architecture/ARD.md` | sửa | Sửa hàng Feature-Based, khớp công cụ, trỏ `security-and-auth.md`; AC1.2, AC3.1 |
| `plugins/frontend/skills/frontend-migrate-architecture/references/boundary-tooling.md` | sửa | Đồng bộ công cụ theo Q1; AC1.2 |
| `plugins/frontend/templates/architecture/react-feature-based.template.md` | sửa | Đổi nhãn khuyến nghị sang `eslint-plugin-boundaries`, giữ `import/no-restricted-paths` là thay thế; AC1.2 |
| `plugins/frontend/templates/architecture/references/security-and-auth.md` | mới | Auth/session, route guard, XSS, CSP; AC3.1, AC3.2 |
| `plugins/frontend/skills/frontend-implement/SKILL.md` | sửa | Trỏ `forms-and-validation.md` và `architecture/references/security-and-auth.md`; AC2.1, AC3.1 |
| `plugins/frontend/skills/frontend-implement/references/forms-and-validation.md` | mới | Form/validation, lỗi trường, a11y, submit; AC2.1 |
| `plugins/frontend/skills/frontend-implement/references/interaction-tiers.md` | sửa | Trỏ form reference, bỏ mô tả sơ sài; AC2.1 |
| `plugins/frontend/skills/frontend-implement/references/fidelity-checklist.md` | sửa | Dẫn chứng screenshot/axe/visual regression; AC4.1 |
| `plugins/frontend/skills/frontend-data-integration/SKILL.md` | sửa | Trỏ `server-state-advanced.md` + `security-and-auth.md`; AC2.2, AC5.1 |
| `plugins/frontend/skills/frontend-data-integration/references/server-state-advanced.md` | mới | Server-state nâng cao; AC2.2, AC5.1 |
| `plugins/frontend/skills/frontend-data-integration/references/states-and-errors.md` | sửa | Map lỗi trường 400/422, khoá submit; AC2.2 |
| `plugins/frontend/skills/frontend-e2e-testing/SKILL.md` | sửa | Trỏ `visual-and-a11y.md`; AC4.1 |
| `plugins/frontend/skills/frontend-e2e-testing/references/visual-and-a11y.md` | mới | Screenshot Figma, axe, visual regression; AC4.1 |
| `plugins/frontend/skills/frontend-manual-check/references/walkthrough.md` | sửa | Thêm đối chiếu Figma/axe + `## Mục lục`; AC4.1 |
| `plugins/frontend/skills/frontend-code-review/references/review-dimensions.md` | sửa | Dấu hiệu auth/XSS/CSP, form, server-state nâng cao; AC2.1, AC3.2, AC5.1 |
| `plugins/frontend/skills/frontend-testing/references/test-strategy.md` | sửa | Gợi ý test validation/axe (giữ nguyên H2 hoặc cập nhật mục lục); AC2.1, AC4.1 |
| `test/content/86-frontend-enrich.pin.mjs` | mới | Pin nội dung các AC 1.1–5.1; AC6.1 |
| `plugins/frontend/.manifest.json` | sửa | Bump version một lần (đề xuất minor 1.19.15 → 1.20.0); AC6.1 |
| `plugins/_versions.lock.json` | sửa (chung) | `node cli/lib/versions.mjs --lock` sau build; AC6.1 |

Không sửa: `plugins/frontend/skills/frontend-code-review/SKILL.md` (trần khoá), `test/floor/floor.lock.json` (không tăng floor), `core/`, `workflows/`, `cli/`, `adapters/`, `plugins/_published.json`, design lộ trình.

## Ảnh hưởng spec

- frontend-content: thêm R1, thêm R2, thêm R3, thêm R4, thêm R5

Năng lực `frontend-content` chưa có `docs/specs/frontend-content/spec.md` tại thời điểm viết design; root session tạo spec ở bước gộp khi merge nhánh (R1 boundary lint, R2 form/validation, R3 auth/route guard/XSS/CSP, R4 screenshot/axe/visual regression, R5 server-state). `check-request.mjs` báo W11 trên design này vì thiếu spec (đã xác nhận: 1 cảnh báo) — chấp nhận được trong lúc chờ bước gộp, hết khi root tạo spec lúc merge (theo `docs/specs/README.md`).

## Ngoài phạm vi và anti-goal

- **Storybook: PARK** (lý do ở mục [Park Storybook](#park-storybook)).
- Không thêm skill, agent hay workflow mới; không sửa `plugins/_published.json`; AC4.3 không áp dụng (không có skill mới).
- Không thêm dependency runtime/build vào repo aip; không tự cài package vào project đích; không thêm script thực thi mới (phương án B của mục 4 bị loại).
- Không đổi mô tả skill/agent, không thêm fixture routing (theo Q3 khuyến nghị) — nếu người dùng chọn khác phải đo lại và giữ ngưỡng.
- Không viết lại toàn bộ template kiến trúc hay reference hiện có; chỉ sửa chỗ mâu thuẫn/thiếu liên quan trực tiếp P3b.
- Không hạ/đổi luật bảo mật hook, gate hay quyền; không in/ghi secret.
- Không sửa `docs/requests/2026-12-25-aip-upgrade-roadmap/design.md` (root session cập nhật trạng thái), không push/merge.

## Ràng buộc

- **Floor:** nền 45.139; phần P3b 250 ký tự → tối đa 45.389 (`calc: 45139 + 250 = 45389`), trần lộ trình 48.000. Theo khuyến nghị Δ = 0 (`calc: 45139 + 0 = 45139`). Vượt phần cấp phải dừng và hỏi người dùng.
- **Ngân sách description:** tổng ≤ 18.500, hiện 18.391 (còn 109; `calc: 18500 - 18391 = 109`), mỗi description ≤ 1024; không sửa description theo khuyến nghị.
- **Trần SKILL.md build:** 12.000 mặc định; `frontend/frontend-code-review` đang 12.946 trong khoá nên không tăng; các skill khác không vượt 12.000.
- **Routing:** positive ≥ 90% (hiện 226/251 = 90%), negative ≥ 95% (hiện 175/184 = 95%); không được tụt.
- **Contract 81:** mọi reference mới dưới `skills/*/references/` phải được SKILL.md nêu; reference > 100 dòng có `## Mục lục` khớp H2 (đặc biệt `walkthrough.md` sau khi sửa).
- **Version gate:** bump `plugins/frontend/.manifest.json` một lần mỗi nhánh, `npm run build`, `node cli/lib/versions.mjs --lock`; `npm test` phải xanh.
- **File dùng chung:** `plugins/_versions.lock.json` và `plugins/frontend/.manifest.json` có thể xung đột với P3a/P3c/P3d; nhánh merge sau cập nhật từ master rồi build và lock lại.
- **Định dạng:** UTF-8 không BOM, LF, tiếng Việt có dấu; comment code theo quality gate (ngắn, giải thích vì sao); pin test chỉ kiểm hành vi/câu khoá hữu ích, không ghim câu chữ thừa.

## Kiểm thử

| AC | Tầng | Cách kiểm |
|---|---|---|
| AC1.1, AC1.2 | Pin nội dung | `test/content/86-frontend-enrich.pin.mjs` đọc `frontend-init/SKILL.md`, reference mới, jsonc, `ARD.md`, `boundary-tooling.md`, `react-feature-based.template.md`; kiểm đường dẫn, nhánh kiến trúc, câu hỏi trước khi sửa config, không cài package, vắng câu mâu thuẫn |
| AC2.1, AC2.2 | Pin nội dung | Cùng pin: các mệnh đề form/validation, lỗi trường 400/422, submit pending, a11y |
| AC3.1, AC3.2 | Pin nội dung | Cùng pin: `security-and-auth.md` có auth/session/guard/XSS/CSP; `review-dimensions.md` có dấu hiệu; SKILL `frontend-code-review` không đổi |
| AC4.1 | Pin nội dung + contract 81 | Pin kiểm visual/axe/Figma và TOC `walkthrough.md`; `npm test` chạy contract 81 trên toàn bộ reference |
| AC5.1 | Pin nội dung | Pin kiểm `server-state-advanced.md` và con trỏ trong `frontend-data-integration/SKILL.md` |
| AC6.1 | Toàn bộ + lệnh đo | `npm test`, `npm run build`, `node scripts/floor-score.mjs`, `node scripts/skill-size.mjs`, `node scripts/routing-score.mjs`, `node cli/lib/versions.mjs --lock` |
| AC6.2 | Đọc design | Đối chiếu bảng phạm vi với `git diff --stat`; kiểm mục Park và AC4.3 |
| AC6.3 | Lệnh grep | `rg -n "workflow-output-contract" plugins/frontend` phải rỗng; ghi kết quả |

Chạy `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-30-frontend-enrich/` trên design này; mọi `WARN` còn lại (dự kiến W11 do spec `frontend-content` chưa tồn tại) ghi lại ở báo cáo.

## Để builder quyết

- Tên heading/mục và độ dài cụ thể của từng reference mới (nên ≤ 100 dòng/để khỏi mục lục; nếu dài hơn phải có mục lục).
- Mẫu code minh hoạ trong reference (flat config/legacy config ESLint, form với react-hook-form/zod, guard route, `toHaveScreenshot`/axe, optimistic update) — đọc phiên bản thật trong project đích; không cố định API chưa kiểm.
- Có thêm `jest-axe`/`vitest-axe` vào `frontend-testing` hay chỉ để trong `visual-and-a11y.md` (nếu thêm phải giữ H2/mục lục hợp lệ).
- Có thêm dòng trỏ từ `data-layer-by-architecture.md` sang `server-state-advanced.md` hay không.
- Version bump chính xác của `plugins/frontend` (đề xuất minor 1.20.0) và câu chữ changelog (nếu repo có thói quen).
- Vị trí chèn câu trong các SKILL.md (giữ ngắn, đúng bước, không làm tăng bản build quá trần).

## Rủi ro và câu hỏi mở

- [giả định] Nội dung mới chỉ trong `references/`/asset nên floor không đổi, routing không đổi, các lock không phải nâng; nếu phát sinh sửa description/phải thêm skill thì phải so lại ngân sách description (chỉ còn 109 ký tự) và AC6.1.
- [Unverified] `frontend-code-review` bản build 12.946 chạm trần khoá; thiết kế tránh sửa SKILL.md của nó, nhưng nếu lúc làm buộc phải sửa (vd thêm pointer) thì phải cắt tương đương hoặc báo để xin chủ trương — không được nâng khoá.
- [Unverified] `frontend-init` "cài boundary lint" trong repo aip là hướng dẫn cho agent (docs-only skill), không phải script chạy trong project đích; chưa chạy thử trên project frontend thật trong phạm vi P3b. Rủi ro: agent áp sai cú pháp flat/legacy — giảm bằng reference chi tiết và câu hỏi xác nhận trước khi ghi config.
- [Unverified] Hành vi API của TanStack Query (v4/v5), Playwright `toHaveScreenshot`, `@axe-core/playwright`/`jest-axe`, `eslint-plugin-boundaries` theo phiên bản; reference phải ghi "đọc phiên bản thật từ project" và có thể mang nhãn `[Unverified]` cho chi tiết chưa đối chiếu tài liệu/phiên bản.
- [Inference] Ảnh visual regression/axe có thể giòn giữa các máy (font rendering); quy định baseline + môi trường ổn định/container và chấp nhận `not_run` khi thiếu môi trường; không chặn workflow.
- Xung đột chưa chốt: mâu thuẫn công cụ boundary Feature-Based (`eslint-plugin-boundaries` vs `import/no-restricted-paths`) và hàng `app → pages → features` trong `ARD.md`; cần Q1 chốt trước khi sửa.
- Xung đột tiềm ẩn: `frontend-ui-inventory` bước 8 cũng có thể ghi cấu hình ESLint; thiết kế chỉ cho `frontend-init` cài boundary lint và yêu cầu `frontend-ui-inventory` giữ nguyên rule boundary khi ghi rule khác — cần ghi rõ trong reference `boundary-lint-install.md`; nếu người dùng muốn gộp hai luồng thì cân nhắc ở G1.
- Xung đột version/lock với các nhánh P3 khác chạy song song (P3a/P3c/P3d cùng đổi `.manifest.json`/`_versions.lock.json`/có thể cả `floor.lock.json`): nhánh merge sau cập nhật master rồi build + lock lại, không tự sửa file dùng chung sớm.
- Đã chạy `check-request.mjs` trên design này: 1 cảnh báo W11 (chưa có `docs/specs/frontend-content/spec.md`), không có cảnh báo cấu trúc/AC khác; chưa có `npm test` cho thay đổi nội dung vì chưa hiện thực code.
