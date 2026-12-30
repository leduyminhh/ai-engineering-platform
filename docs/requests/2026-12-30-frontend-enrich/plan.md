# Frontend Enrich (P3b) Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Bổ sung năm phần còn thiếu của plugin `frontend` theo P3b: cài boundary lint ở `frontend-init`, form/validation, auth/route guard/XSS/CSP, screenshot/axe/visual regression, server-state nâng cao; Storybook park; giữ floor Δ 0, không thêm skill/description/fixture.
**Architecture:** Chỉ đổi nội dung Markdown/JSONC trong `plugins/frontend/` (SKILL.md, references, `templates/architecture/`) và thêm pin nội dung `test/content/86-frontend-enrich.pin.mjs`; không đổi CLI, adapter, core, workflows, hook. Không sửa `plugins/frontend/skills/frontend-code-review/SKILL.md` (bản build chạm trần khoá 12.946).
**Tech Stack:** Markdown, JSONC, Node ESM (pin `test/content/*.pin.mjs`, `node test/validate.mjs --only <substr>`), `npm test`, `npm run build`, `scripts/floor-score.mjs`, `scripts/routing-score.mjs`, `scripts/skill-size.mjs`, `cli/lib/versions.mjs`.
**Spec:** design.md
**Kiểm thử:** TDD
**Requirement:** không có — AC khai trong design.md

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `plugins/frontend/skills/frontend-init/references/boundary-lint-install.md` | Luồng cài boundary lint từ `eslint-boundaries.*.jsonc` cho 3 kiến trúc, hỏi trước khi sửa config, không tự cài package | Task 1 |
| `plugins/frontend/skills/frontend-init/SKILL.md` | Trỏ reference cài boundary lint và tài liệu bảo mật; không đổi description | Task 1, Task 4 |
| `plugins/frontend/templates/architecture/references/eslint-boundaries.feature-based.jsonc` | `eslint-plugin-boundaries` là khuyến nghị chính; `import/no-restricted-paths` là thay thế | Task 2 |
| `plugins/frontend/templates/architecture/ARD.md` | Sửa hàng Feature-Based (`shared → features → app`), khớp công cụ, trỏ `security-and-auth.md` | Task 2, Task 4 |
| `plugins/frontend/skills/frontend-migrate-architecture/references/boundary-tooling.md` | Đồng bộ công cụ boundary chính theo Q1 | Task 2 |
| `plugins/frontend/templates/architecture/react-feature-based.template.md` | Đổi nhãn khuyến nghị `eslint-plugin-boundaries`, giữ `import/no-restricted-paths` là thay thế | Task 2 |
| `plugins/frontend/skills/frontend-implement/references/forms-and-validation.md` | Form/validation client, lỗi trường, a11y, submit pending | Task 3 |
| `plugins/frontend/skills/frontend-implement/SKILL.md` | Trỏ `references/forms-and-validation.md` và `architecture/references/security-and-auth.md`; giữ pointer ngắn | Task 3, Task 4 |
| `plugins/frontend/skills/frontend-implement/references/interaction-tiers.md` | Trỏ form reference thay mô tả một dòng | Task 3 |
| `plugins/frontend/templates/architecture/references/security-and-auth.md` | Auth/session, route guard, XSS, CSP cho 3 kiến trúc | Task 4 |
| `plugins/frontend/skills/frontend-data-integration/SKILL.md` | Trỏ `security-and-auth.md` và `server-state-advanced.md` | Task 4, Task 5 |
| `plugins/frontend/skills/frontend-code-review/references/review-dimensions.md` | Thêm dấu hiệu auth/XSS/CSP, form, server-state nâng cao; không sửa SKILL.md của skill này | Task 4, Task 5 |
| `plugins/frontend/skills/frontend-data-integration/references/server-state-advanced.md` | Server-state nâng cao và test msw | Task 5 |
| `plugins/frontend/skills/frontend-data-integration/references/states-and-errors.md` | Map lỗi trường 400/422 vào form, khoá submit khi pending | Task 5 |
| `plugins/frontend/skills/frontend-e2e-testing/references/visual-and-a11y.md` | Đối chiếu Figma bằng screenshot, axe, visual regression (tuỳ chọn theo stack/E-r7) | Task 6 |
| `plugins/frontend/skills/frontend-e2e-testing/SKILL.md` | Trỏ `references/visual-and-a11y.md` | Task 6 |
| `plugins/frontend/skills/frontend-manual-check/references/walkthrough.md` | Thêm mục đối chiếu Figma/axe và `## Mục lục` (file vượt 100 dòng) | Task 6 |
| `plugins/frontend/skills/frontend-implement/references/fidelity-checklist.md` | Dẫn chứng screenshot/axe/visual regression hoặc `chưa kiểm` | Task 6 |
| `plugins/frontend/skills/frontend-testing/references/test-strategy.md` | Gợi ý test validation và axe component (giữ H2) | Task 3, Task 6 |
| `test/content/86-frontend-enrich.pin.mjs` | Pin nội dung AC1.1–AC6.3, quét cấm `workflow-output-contract` | Task 1–Task 7 |
| `plugins/frontend/.manifest.json`, `plugins/_versions.lock.json` | Bump/lock — **session chính**, không task con nào sửa | Ghi chú |
| `docs/specs/frontend-content/spec.md`, `docs/specs/README.md` | Tạo spec sống `frontend-content` và dòng bảng — **session chính** | Ghi chú |

Không sửa: `plugins/frontend/skills/frontend-code-review/SKILL.md`, `test/floor/floor.lock.json`, `plugins/_published.json`, `docs/requests/2026-12-25-aip-upgrade-roadmap/design.md`, `core/`, `workflows/`, `cli/`, `adapters/`.

## Global Constraints

- G1 ngày 2026-12-30 đã duyệt: Q1 `eslint-plugin-boundaries` cho cả 3 kiến trúc (sửa nhãn jsonc/ARD/template cho khớp); Q2 phát hiện ESLint flat/legacy + hỏi trước khi sửa config, không tự cài package; Q3 không sửa description, không thêm fixture routing; Q4 frontend hướng dẫn cài đặt + dấu hiệu review, quét sâu vẫn `engineering-quality-gate`; Q5 axe/visual regression tuỳ chọn theo stack có sẵn/E-r7, thiếu thì `not_run`/`chưa kiểm`; Q6 năng lực spec sống `frontend-content`; Storybook park.
- Floor nền 45.139 ký tự; phần P3b 250 ký tự → tối đa 45.389 (`calc: 45139 + 250 = 45389`), thiết kế chọn Δ 0 (`calc: 45139 + 0 = 45139`). Không sửa description/agent, không thêm skill; không sửa `test/floor/floor.lock.json`.
- Ngân sách description 18.391/18.500, còn 109 ký tự (`calc: 18500 - 18391 = 109`); không đổi description skill nào.
- Routing hiện 226/251 (90%) positive, 175/184 (95%) negative; không thêm/sửa fixture, `test/routing/rank1.lock.json` giữ nguyên.
- Trần `SKILL.md` build: 12.000 mặc định; `frontend/frontend-code-review` đang 12.946 trong `test/skill-size.lock.json` nên không được tăng (không sửa file SKILL.md của nó). Các SKILL còn lại không vượt 12.000.
- Contract 81: reference mới dưới `skills/*/references/` phải được `SKILL.md` cùng skill nêu đúng đường dẫn `references/<tên>`; file > 100 dòng phải có `## Mục lục` là H2 đầu tiên, liệt kê đúng mọi H2 còn lại theo thứ tự (đặc biệt `walkthrough.md` sau khi thêm mục; `review-dimensions.md` đã có mục lục — nếu thêm H2 phải cập nhật).
- `frontend-code-review/references/review-dimensions.md` hiện có `## Mục lục`; chỉ thêm bullet/dưới mục sẵn có hoặc cập nhật mục lục đúng H2. Không thêm H2 cho `test-strategy.md` nếu không cập nhật mục lục.
- Không thêm dependency vào repo aip; trong nội dung skill không tự cài package của project đích (luôn hỏi/đề xuất; tham chiếu E-r7 cho Playwright/axe).
- Tiếng Việt có dấu, UTF-8 không BOM, LF; pin đọc file qua `ctx.PLUGINS_DIR`/`ctx.REPO_ROOT` như `test/content/51-enrich-frontend.pin.mjs`.
- Commit từng task qua `core:git-workflow` (header tiếng Anh, body tiếng Việt có dấu, không Co-Authored-By), không push/merge; nhánh `worktree-frontend-enrich-p3b`.
- Session chính sở hữu file dùng chung (xem cuối plan): không task nào tự sửa `plugins/frontend/.manifest.json`, `plugins/_versions.lock.json`, `docs/specs/`, `docs/architecture.md`, `README*.md`, design lộ trình.

## Review Focus

- Reference mới không được SKILL.md nêu hoặc thiếu mục lục >100 dòng: mỗi task 1–6 thêm pointer + chạy `node test/validate.mjs --only references`; Task 7 chạy lại toàn bộ.
- `walkthrough.md` vượt 100 dòng mà mục lục thiếu/lệch: pin Task 6 kiểm `## Mục lục` và `node test/validate.mjs --only references` kiểm khớp H2.
- Sửa nhầm `frontend-code-review/SKILL.md` làm vỡ trần khoá 12.946: pin Task 7 kiểm độ dài ký tự source bằng 12243 và `scripts/skill-size.mjs` sau build ở Task 7.
- Mâu thuẫn công cụ boundary còn sót (`import/no-restricted-paths` là chính, `app → pages → features`): grep toàn `plugins/frontend/templates/architecture` + `boundary-tooling.md` ở Task 2 step 2 và pin AC1.2.
- Vô tình đổi description/thêm skill/thêm fixture làm routing tụt hoặc floor tăng: pin Task 7 kiểm đủ 12 skill frontend, không có file test/routing đổi; Task 7 chạy `floor-score`/`routing-score` và ghi số thật.

### Task 1: Cài boundary lint cho `frontend-init`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC1.1
**Files:**
- Create: `plugins/frontend/skills/frontend-init/references/boundary-lint-install.md`
- Modify: `plugins/frontend/skills/frontend-init/SKILL.md`
- Test: `test/content/86-frontend-enrich.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `test/content/86-frontend-enrich.pin.mjs`, `plugins/frontend/skills/frontend-init/references/boundary-lint-install.md`

- [ ] **Step 1:** Tạo pin `test/content/86-frontend-enrich.pin.mjs` (mẫu `51-enrich-frontend.pin.mjs`: `export default async function run({ ok, ctx })`, đọc file qua `ctx.REPO_ROOT`/`ctx.PLUGINS_DIR`, message mang ID `AC1.1`). Assert: `frontend-init/SKILL.md` có `references/boundary-lint-install.md`; reference tồn tại, không quá 100 dòng (hoặc có `## Mục lục` nếu dài hơn), chứa `eslint-boundaries.feature-based.jsonc`, `eslint-boundaries.fsd.jsonc`, `Feature-Based`, `FSD`, `Micro-FE`, `eslint.config`, `.eslintrc`, `package.json`, nêu hỏi/đồng ý người dùng trước khi sửa config, cụm `không tự cài` (hoặc tương đương), nhắc `project-knowledge/tech-stack.yml`; reference nêu `eslint-plugin-boundaries` (Q1) và ghi rõ `frontend-ui-inventory` giữ nguyên rule của nó. Chạy `node test/validate.mjs --only frontend-enrich`; mong đợi: đỏ ở các khẳng định mới.
- [ ] **Step 2:** Viết `boundary-lint-install.md` theo design mục 1 (6 bước: chọn file nguồn theo kiến trúc; dò ESLint config/plugin/alias; không tự cài package; hỏi trước khi tạo/sửa ESLint config và giữ rule `ui-inventory`; chuyển khối `settings`/`plugins`/`rules` sang cú pháp flat/legacy; ghi file đã đổi + lệnh kiểm + plugin thiếu vào báo cáo và `project-knowledge/tech-stack.yml`; Micro-FE áp FSD cho từng `apps/<remote>`). Thêm câu trỏ reference trong bước 3 hoặc 4 của `frontend-init/SKILL.md` (điều kiện đọc khi project dùng ESLint; không đổi description/frontmatter).
- [ ] **Step 3:** Chạy `node test/validate.mjs --only frontend-enrich`, `node test/validate.mjs --only references`; mong đợi: xanh. Commit qua `core:git-workflow` (gợi ý header `docs(frontend): install boundary lint from frontend-init`).

### Task 2: Thống nhất công cụ boundary giữa ARD, template và jsonc
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC1.2
**Files:**
- Modify: `plugins/frontend/templates/architecture/references/eslint-boundaries.feature-based.jsonc`
- Modify: `plugins/frontend/templates/architecture/ARD.md`
- Modify: `plugins/frontend/skills/frontend-migrate-architecture/references/boundary-tooling.md`
- Modify: `plugins/frontend/templates/architecture/react-feature-based.template.md`
- Test: `test/content/86-frontend-enrich.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-frontend-enrich.pin.mjs`
- Produces: không có

- [ ] **Step 1:** Thêm khẳng định `AC1.2` vào pin: `eslint-boundaries.feature-based.jsonc` đánh dấu `eslint-plugin-boundaries` là khuyến nghị chính (khối biến thể B không bị comment hoặc nhãn RECOMMENDED thuộc B) và `import/no-restricted-paths` là thay thế; `ARD.md`, `boundary-tooling.md`, `react-feature-based.template.md` đều nêu `eslint-plugin-boundaries` cho Feature-Based và không còn chuỗi `app → pages → features`; template/ARD không gọi `import/no-restricted-paths` là khuyến nghị chính (kiểm chuỗi mâu thuẫn cụ thể, vd `RECOMMENDED` cạnh Variant A). Chạy `node test/validate.mjs --only frontend-enrich`; mong đợi: đỏ.
- [ ] **Step 2:** Sửa 4 file: jsonc đổi nhãn/khối khuyến nghị sang `eslint-plugin-boundaries` (giữ `import/no-restricted-paths` làm thay thế, ghi chú flat config); `ARD.md` sửa hàng Feature-Based thành `shared → features → app` (bỏ `pages`) và khớp công cụ; `boundary-tooling.md` giữ `eslint-plugin-boundaries` là chính, bỏ mâu thuẫn nếu có; `react-feature-based.template.md` đổi các câu "ép bằng `import/no-restricted-paths`" / checklist / References sang `eslint-plugin-boundaries` theo jsonc, giữ ghi chú thay thế `import/no-restricted-paths` (bulletproof-react). Thêm link tới `references/security-and-auth.md` trong `ARD.md` mục boundary tooling/nguồn (file sẽ có ở Task 4; link markdown không bị test nội dung).
- [ ] **Step 3:** `grep -rn "app → pages → features\|import/no-restricted-paths.*khuyến nghị\|RECOMMENDED" plugins/frontend/templates/architecture plugins/frontend/skills/frontend-migrate-architecture/references/boundary-tooling.md` không còn dòng mâu thuẫn; chạy `node test/validate.mjs --only frontend-enrich`, `--only references`, `--only frontend-ui-inventory` (pin cũ đọc `ui-inventory`); mong đợi xanh. Commit qua `core:git-workflow` (gợi ý header `docs(frontend): align boundary lint tool recommendation`).

### Task 3: Form và validation phía client
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC2.1
**Files:**
- Create: `plugins/frontend/skills/frontend-implement/references/forms-and-validation.md`
- Modify: `plugins/frontend/skills/frontend-implement/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-implement/references/interaction-tiers.md`
- Modify: `plugins/frontend/skills/frontend-testing/references/test-strategy.md`
- Test: `test/content/86-frontend-enrich.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-frontend-enrich.pin.mjs`
- Produces: `plugins/frontend/skills/frontend-implement/references/forms-and-validation.md`

- [ ] **Step 1:** Thêm khẳng định `AC2.1` vào pin: `frontend-implement/SKILL.md` nêu `references/forms-and-validation.md`; file mới tồn tại (≤ 100 dòng hoặc có `## Mục lục`); `interaction-tiers.md` trỏ file mới; nội dung bắt các mục: schema validate ở `model`/hook hoặc hàm thuần, không tự thêm dependency (hỏi/đề xuất), `aria-invalid`, `aria-describedby`, focus trường lỗi đầu tiên, trạng thái pending/disabled chống double-submit, test bằng `userEvent`/msw theo trường; `test-strategy.md` có gợi ý test validation form. Chạy `node test/validate.mjs --only frontend-enrich`; mong đợi: đỏ.
- [ ] **Step 2:** Viết `forms-and-validation.md` theo design mục 2 (schema/tầng đặt theo 3 kiến trúc, trạng thái form + submit, lỗi trường client/server, a11y, test); thay bullet form trong `interaction-tiers.md` bằng câu trỏ reference; thêm pointer ngắn trong `frontend-implement/SKILL.md` (bước 2 hoặc 3); thêm bullet gợi ý test validation vào mục 3 hoặc 6 của `test-strategy.md` (không thêm H2 mới nếu không cập nhật mục lục).
- [ ] **Step 3:** Chạy `node test/validate.mjs --only frontend-enrich`, `--only references`, `--only frontend-testing` (pin cũ của skill testing nếu có); mong đợi xanh. Commit qua `core:git-workflow` (gợi ý header `docs(frontend): add form and validation guidance`).

### Task 4: Auth, route guard, XSS/CSP
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC3.1, AC3.2
**Files:**
- Create: `plugins/frontend/templates/architecture/references/security-and-auth.md`
- Modify: `plugins/frontend/skills/frontend-init/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-implement/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-data-integration/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-code-review/references/review-dimensions.md`
- Test: `test/content/86-frontend-enrich.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-frontend-enrich.pin.mjs`, `plugins/frontend/skills/frontend-implement/references/forms-and-validation.md`
- Produces: `plugins/frontend/templates/architecture/references/security-and-auth.md`

- [ ] **Step 1:** Thêm khẳng định `AC3.1`, `AC3.2` vào pin: file `security-and-auth.md` tồn tại và nêu chủ sở hữu auth/session theo Feature-Based/FSD/Micro-FE (host giữ session), quy tắc lưu token (`httpOnly` ưu tiên, cảnh báo `localStorage`), route guard (`checking`/`allowed`/`redirect`, `returnTo` chặn open redirect, role/permission, server là biên quyết định, 401/403, logout xoá cache), XSS (`dangerouslySetInnerHTML`, sanitize, protocol URL, `noopener noreferrer`), CSP (header/meta, nonce/hash, report-only, tránh `unsafe-inline`/`unsafe-eval`); `frontend-init/SKILL.md`, `frontend-implement/SKILL.md`, `frontend-data-integration/SKILL.md` đều nêu `architecture/references/security-and-auth.md`; `review-dimensions.md` có dấu hiệu auth/XSS/CSP (dangerouslySetInnerHTML, token localStorage, return URL ngoài, CSP); `frontend-code-review/SKILL.md` không được sửa (kiểm độ dài source bằng 12243 ký tự). Chạy `node test/validate.mjs --only frontend-enrich`; mong đợi: đỏ.
- [ ] **Step 2:** Viết `security-and-auth.md` (≤ 100 dòng hoặc có `## Mục lục`; dùng làm shared asset, không đặt dưới `skills/*/references/`) theo design mục 3, ghi rõ ranh giới quét sâu → `engineering-quality-gate`; thêm pointer 1 dòng vào 3 SKILL.md (giữ ngắn, không đổi description); thêm bullet dấu hiệu vào Trục 1/2 của `review-dimensions.md`, nếu thêm H2 cập nhật `## Mục lục` đúng H2.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only frontend-enrich`, `--only references`, `--only enrich-frontend` (pin cũ đọc review-dimensions/fidelity), `--only frontend-ui-verify`; mong đợi xanh. Commit qua `core:git-workflow` (gợi ý header `docs(frontend): add auth, route guard and XSS/CSP guidance`).

### Task 5: Server-state nâng cao và lỗi trường từ server
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC2.2, AC5.1
**Files:**
- Create: `plugins/frontend/skills/frontend-data-integration/references/server-state-advanced.md`
- Modify: `plugins/frontend/skills/frontend-data-integration/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-data-integration/references/states-and-errors.md`
- Modify: `plugins/frontend/skills/frontend-code-review/references/review-dimensions.md`
- Test: `test/content/86-frontend-enrich.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-frontend-enrich.pin.mjs`
- Produces: `plugins/frontend/skills/frontend-data-integration/references/server-state-advanced.md`

- [ ] **Step 1:** Thêm khẳng định `AC2.2`, `AC5.1` vào pin: `frontend-data-integration/SKILL.md` nêu `references/server-state-advanced.md`; file mới tồn tại (≤ 100 dòng hoặc có `## Mục lục`) và chứa query key convention, `staleTime`, `gcTime`, `invalidateQueries`, optimistic + rollback, phân trang/infinite/`prefetchQuery`, cache gắn phiên + xoá khi logout, huỷ request/`AbortSignal`, khác biệt v4/v5, test bằng msw không soi cache; `states-and-errors.md` nêu map lỗi trường 400/422 vào form, khoá submit khi mutation pending, test msw lỗi trường; `review-dimensions.md` có dấu hiệu server-state nâng cao (query key thiếu phạm vi, invalidation sai, optimistic không rollback, cache không xoá khi logout). Chạy `node test/validate.mjs --only frontend-enrich`; mong đợi: đỏ.
- [ ] **Step 2:** Viết `server-state-advanced.md` theo design mục 5; thêm pointer ngắn (~150 ký tự) vào mục I4/I5 của `frontend-data-integration/SKILL.md`; mở rộng `states-and-errors.md` mục map lỗi 4xx + mục test msw; thêm bullet vào `review-dimensions.md` (không thêm H2 nếu không cập nhật mục lục).
- [ ] **Step 3:** Chạy `node test/validate.mjs --only frontend-enrich`, `--only references`, `--only enrich-frontend`; mong đợi xanh. Commit qua `core:git-workflow` (gợi ý header `docs(frontend): add advanced server-state and field error guidance`).

### Task 6: Screenshot, axe và visual regression
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC4.1
**Files:**
- Create: `plugins/frontend/skills/frontend-e2e-testing/references/visual-and-a11y.md`
- Modify: `plugins/frontend/skills/frontend-e2e-testing/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-manual-check/references/walkthrough.md`
- Modify: `plugins/frontend/skills/frontend-implement/references/fidelity-checklist.md`
- Modify: `plugins/frontend/skills/frontend-testing/references/test-strategy.md`
- Test: `test/content/86-frontend-enrich.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-frontend-enrich.pin.mjs`
- Produces: `plugins/frontend/skills/frontend-e2e-testing/references/visual-and-a11y.md`

- [ ] **Step 1:** Thêm khẳng định `AC4.1` vào pin: `frontend-e2e-testing/SKILL.md` nêu `references/visual-and-a11y.md`; file mới tồn tại (≤ 100 dòng hoặc có `## Mục lục`) và chứa: đối chiếu Figma bằng screenshot (viewport/trạng thái, `[ước lượng]`), axe (`@axe-core/playwright`, tuỳ chọn `jest-axe`/`vitest-axe`), visual regression (`toHaveScreenshot`, baseline được duyệt, tắt animation, local/test, E-r7 hỏi trước khi cài, `not_run`/`chưa kiểm`); `walkthrough.md` có `## Mục lục` là H2 đầu tiên và mục đối chiếu Figma/axe; `fidelity-checklist.md` có dẫn chứng screenshot/axe/visual regression hoặc `chưa kiểm`; `test-strategy.md` có gợi ý axe component (giữ H2). Chạy `node test/validate.mjs --only frontend-enrich`; mong đợi: đỏ.
- [ ] **Step 2:** Viết `visual-and-a11y.md` theo design mục 4; thêm pointer vào `frontend-e2e-testing/SKILL.md` bước 0 (kèm điều kiện đọc); thêm mục `## Đối chiếu Figma và axe` vào `walkthrough.md` và `## Mục lục` liệt kê đúng mọi H2 hiện có theo thứ tự; bổ sung dòng dẫn chứng vào `fidelity-checklist.md`; thêm bullet axe tuỳ chọn vào `test-strategy.md` (không đổi H2).
- [ ] **Step 3:** Chạy `node test/validate.mjs --only frontend-enrich`, `--only references` (bắt buộc xanh vì `walkthrough.md` >100 dòng), `--only frontend-ui-verify`, `--only enrich-frontend`; mong đợi xanh. Commit qua `core:git-workflow` (gợi ý header `docs(frontend): add screenshot, axe and visual regression checks`).

### Task 7: Kiểm nhất quán, bất biến floor/routing/skill-size và AC6
**Kind:** TOOLING
**TDD:** không — chỉ thêm assertion bất biến vào pin và chạy các lệnh đo; nội dung đã được pin ở Task 1–6
**Ước lượng:** 20'
**Phủ AC:** AC6.1, AC6.2, AC6.3
**Files:**
- Test: `test/content/86-frontend-enrich.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-frontend-enrich.pin.mjs`, `plugins/frontend/skills/frontend-implement/references/forms-and-validation.md`, `plugins/frontend/templates/architecture/references/security-and-auth.md`, `plugins/frontend/skills/frontend-data-integration/references/server-state-advanced.md`, `plugins/frontend/skills/frontend-e2e-testing/references/visual-and-a11y.md`
- Produces: không có

- [ ] **Step 1:** Thêm vào pin các assertion bất biến, mỗi message mang ID tương ứng:
  - `AC6.1`: đúng 12 thư mục skill frontend (`frontend-init` … `frontend-ui-inventory`); không có thư mục skill mới; `plugins/frontend/skills/frontend-code-review/SKILL.md` đúng 12243 ký tự; không có file `test/routing/*.json` mới cho P3b (kiểm danh sách không chứa `frontend-enrich`); các file reference/asset mới tồn tại.
  - `AC6.2`: `docs/requests/2026-12-30-frontend-enrich/design.md` chứa mục `## Park Storybook` (hoặc tiêu đề tương đương có `Storybook` và `Park`) và câu `không thêm skill mới`/`AC4.3 không áp dụng`.
  - `AC6.3`: quét toàn bộ file `.md`/`.jsonc`/`.js`/`.ts` dưới `plugins/frontend/` không chứa chuỗi `workflow-output-contract`; ít nhất một file frontend còn `core:principles`.
  Chạy `node test/validate.mjs --only frontend-enrich`; mong đợi: xanh (bất biến giữ từ Task 1–6; nếu đỏ nghĩa là Task trước vi phạm — dừng, quay lại sửa task đó, không nới assertion).
- [ ] **Step 2:** Chạy `node test/validate.mjs --only references`, `--only conventions`, `--only frontend-enrich`, `--only enrich-frontend`, `--only frontend-ui-verify`; mong đợi xanh. Chạy `npm run build` (nếu bị chặn vì `build/` là nguồn plugin đang cài thì đặt `AIP_ALLOW_INSTALLED_BUILD=1` theo CLAUDE.md), rồi `node scripts/skill-size.mjs`, `node scripts/floor-score.mjs`, `node scripts/routing-score.mjs`; mong đợi: floor tổng 45.139 (không tăng so nền; nếu tăng là vi phạm Q3 — dừng và báo), routing positive 226/251 (90%), negative 175/184 (95%), skill-size không file vượt trần/khoá mới (`frontend/frontend-code-review` ≤ 12946).
- [ ] **Step 3:** Chạy `node test/validate.mjs --build`; mong đợi exit 0 (không còn module fail). Ghi chú: bộ suite toàn bộ (npm test) và `npm run pack:verify` do bước kết thúc nhánh/session chính chạy — ghi exit code và số pass/fail thật nếu chạy được ở đây. Chạy `git diff --name-status $(git merge-base HEAD master)` (hoặc `git diff --name-only master --` nếu master local ở cùng nền) đối chiếu với `## Bản đồ file`; chỉ được có file trong `plugins/frontend/`, `test/content/86-frontend-enrich.pin.mjs`, `docs/requests/2026-12-30-frontend-enrich/` (design/plan). Ghi rõ các file dùng chung còn thiếu (manifest, versions lock, docs/specs) để session chính làm theo `## Ghi chú cho session chính`. Nếu đỏ vì ca ngoài phạm vi, báo `blocked` kèm danh sách, không sửa ca ngoài phạm vi. Commit pin qua `core:git-workflow` (gợi ý header `test(frontend): pin P3b content invariants`).

## Ghi chú cho session chính (việc thuộc file dùng chung / bước gộp)

Không task con nào sửa các mục sau; session chính làm sau khi các task trên xanh:

1. Bump `plugins/frontend/.manifest.json` một lần (đề xuất `1.19.15` → `1.20.0`, minor vì thêm năng lực nội dung; thực tế theo quy ước lúc merge), chạy `npm run build`, rồi `node cli/lib/versions.mjs --lock` để cập nhật `plugins/_versions.lock.json` (file dùng chung với P3a/P3c/P3d).
2. Tạo `docs/specs/frontend-content/spec.md` theo `spec.template.md` với `frontend-content/R1`–`R5` (boundary lint, form/validation, auth/route guard/XSS/CSP, screenshot/axe/visual regression, server-state nâng cao), nguồn là design P3b này; thêm dòng `frontend-content` vào bảng `docs/specs/README.md`. Khi đó W11 của `check-request.mjs` hết.
3. Cập nhật trạng thái P3b trong `docs/requests/2026-12-25-aip-upgrade-roadmap/design.md` và `docs/architecture.md` nếu quy trình root yêu cầu (content inventory không đổi số skill nên có thể không cần).
4. Xác nhận `test/floor/floor.lock.json` giữ nguyên (kỳ vọng floor Δ 0 = 45.139); chỉ nếu floor hạ mới `--lock`; nếu floor tăng là vi phạm Q3 — dừng và hỏi người dùng.
5. Chạy lại `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-30-frontend-enrich/` sau khi tạo spec; kỳ vọng hết W11; W9 của pin chỉ còn nếu pin chưa được tạo (đã xong ở Task 1).
6. `npm test` toàn bộ nhánh lần cuối, `npm run pack:verify`, rồi để người dùng duyệt diff (G3); không tự push/merge.
