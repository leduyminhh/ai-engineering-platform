# Part 02-frontend Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** F1–F6: error boundary, `VITE_*` và source map, lint hooks/a11y, trạng thái trên URL, a11y mức trang, hiệu năng render.
**Architecture:** chỉ sửa `references/` và template kiến trúc; `frontend-code-review/SKILL.md` không đổi.
**Tech Stack:** Markdown, Node ESM (pin test).
**Spec:** ../../design.md
**Kiểm thử:** TDD
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `plugins/frontend/skills/frontend-data-integration/references/states-and-errors.md` | error boundary, lỗi tải chunk | Task 1 |
| `plugins/frontend/skills/frontend-code-review/references/review-dimensions.md` | dấu hiệu review F1, F5, F6 | Task 1 |
| `plugins/frontend/templates/architecture/references/security-and-auth.md` | `VITE_*`, source map | Task 1 |
| `plugins/frontend/skills/frontend-implement/references/fidelity-checklist.md` | a11y mức trang | Task 1 |
| `plugins/frontend/skills/frontend-refactor/references/refactor-catalog.md` | waterfall, lazy, component lồng | Task 1 |
| `plugins/frontend/skills/frontend-init/references/boundary-lint-install.md` | lint hooks và a11y | Task 2 |
| `plugins/frontend/templates/architecture/react-feature-based.template.md` | bảng state | Task 2 |
| `plugins/frontend/templates/architecture/react-fsd.template.md` | bảng state | Task 2 |
| `plugins/frontend/templates/architecture/react-micro-frontend.template.md` | bảng state | Task 2 |
| `plugins/frontend/skills/frontend-data-integration/references/server-state-advanced.md` | `queryKey` từ URL | Task 2 |
| `test/content/89-gaps-frontend.pin.mjs` | pin AC2.1–AC2.6 | Task 1, Task 2 |

## Global Constraints
- Như mục Global Constraints của [plan gốc](../../plan.md): không chép repo ngoài, không sửa `description`, framework có link hoặc `[Unverified]`, không nới trần, không chạy `versions.mjs --lock`.
- Không sửa `frontend-code-review/SKILL.md` (pin đúng 12.243 ký tự). Không thêm skill hay thư mục skill.
- Không tự cài package: nội dung chỉ đề xuất và hỏi. Error boundary dùng thư viện project đã có hoặc class component.
- Reference trên 100 dòng phải có `## Mục lục` khớp các H2.
- Sự thật đã đối chiếu: boundary không bắt lỗi event handler, code bất đồng bộ, SSR; `lazy` ném lý do reject tới boundary gần nhất và cache promise; `vite:preloadError` trên `window`, `preventDefault()` chặn ném; `VITE_*` nằm trong bundle, `build.sourcemap` mặc định `false`, `'hidden'` bỏ comment trỏ map; `reactHooks.configs.flat.recommended` ([README của plugin](https://github.com/facebook/react/blob/main/packages/eslint-plugin-react-hooks/README.md); preset bật cả rule của React Compiler, không chỉ `rules-of-hooks` và `exhaustive-deps`; không dùng `recommended-latest`); `jsxA11y.flatConfigs.recommended`, peer ESLint của `jsx-a11y` tới 9; WCAG 2.2: 2.4.1 (A), 2.4.2 (A), 1.4.10 (AA, 320 CSS px), 2.5.8 (AA, 24×24), 2.3.3 (AAA); không khai component trong component; `useTransition` không điều khiển ô nhập.
- Chưa kiểm, giữ `[Unverified]` nếu không kiểm được: `replace` của `setSearchParams`; thử lại chunk lỗi cần tải lại trang.

## Review Focus
1. Reload lặp vô hạn khi chunk vẫn thiếu: pin Task 1 đòi nêu "một lần".
2. Lint a11y đề xuất cho ESLint ngoài dải peer: pin Task 2 đòi `peerDependencies`.
3. Store vẫn được khuyên cho bộ lọc ở một trong ba template: pin Task 2 kiểm cả ba.

### Task 1: Error boundary, biến công khai, a11y trang, hiệu năng render (F1, F2, F5, F6)
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 12'
**Phủ AC:** AC2.1, AC2.2, AC2.5, AC2.6
**Files:**
- Modify: `plugins/frontend/skills/frontend-data-integration/references/states-and-errors.md`
- Modify: `plugins/frontend/skills/frontend-code-review/references/review-dimensions.md`
- Modify: `plugins/frontend/templates/architecture/references/security-and-auth.md`
- Modify: `plugins/frontend/skills/frontend-implement/references/fidelity-checklist.md`
- Modify: `plugins/frontend/skills/frontend-refactor/references/refactor-catalog.md`
- Test: `test/content/89-gaps-frontend.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `89-gaps-frontend.pin.mjs`

- [ ] **Step 1:** Tạo pin (mẫu: `test/content/86-frontend-enrich.pin.mjs`, mỗi assert mở đầu bằng ID AC): (AC2.1) `states-and-errors.md` nêu `error boundary`, `event handler`, `lazy`, `vite:preloadError`, "một lần", link `react.dev` và `vite.dev`; `review-dimensions.md` nêu `error boundary`. (AC2.2) `security-and-auth.md` nêu `VITE_`, `build.sourcemap`, `'hidden'`, `.map`, link `vite.dev`. (AC2.5) Trục 4 của `review-dimensions.md` và `fidelity-checklist.md` nêu `2.4.1`, `2.4.2`, `1.4.10`, `2.5.8`, `prefers-reduced-motion`. (AC2.6) `review-dimensions.md` và `refactor-catalog.md` nêu `waterfall`, `lazy`, "component trong component", `useTransition`.
- [ ] **Step 2:** `node test/validate.mjs --only 89-gaps-frontend` → đỏ.
- [ ] **Step 3:** Viết nội dung theo design bảng Part 02; lỗi tải chunk reload tối đa một lần, ghi cờ để không lặp.
- [ ] **Step 4:** `node test/validate.mjs --only 89-gaps-frontend --only 86-frontend --only 54-frontend --only 57-fe --only 81-references` → xanh.
- [ ] **Step 5:** Commit `docs(frontend): add error boundary, env exposure, page a11y and render guidance`.

### Task 2: Lint hooks/a11y và trạng thái trên URL (F3, F4)
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 9'
**Phủ AC:** AC2.3, AC2.4, AC4.1, AC4.2
**Files:**
- Modify: `plugins/frontend/skills/frontend-init/references/boundary-lint-install.md`
- Modify: `plugins/frontend/templates/architecture/react-feature-based.template.md`
- Modify: `plugins/frontend/templates/architecture/react-fsd.template.md`
- Modify: `plugins/frontend/templates/architecture/react-micro-frontend.template.md`
- Modify: `plugins/frontend/skills/frontend-data-integration/references/server-state-advanced.md`
- Test: `test/content/89-gaps-frontend.pin.mjs`

**Interfaces:**
- Consumes: `89-gaps-frontend.pin.mjs`
- Produces: không có

- [ ] **Step 1:** Thêm assert: (AC2.3) `boundary-lint-install.md` nêu `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`, `reactHooks.configs.flat.recommended`, `flatConfigs.recommended`, `peerDependencies`, "không tự cài". (AC2.4) mỗi template trong 3 template có một dòng bảng "Ranh giới state" chứa `URL` và `search params` cùng chữ "lọc"; dòng "Client-state riêng feature" của Feature-Based không còn "bộ lọc"; `server-state-advanced.md` nêu `queryKey` lấy từ URL. Comment đầu file: AC4.1, AC4.2 kiểm ở bước kết thúc của plan gốc.
- [ ] **Step 2:** `node test/validate.mjs --only 89-gaps-frontend` → đỏ ở AC2.3, AC2.4.
- [ ] **Step 3:** Viết nội dung. Hai lint đặt trong mục mới, giữ cổng hỏi đồng ý sẵn có; `##` mới thì thêm mục lục khi file quá 100 dòng.
- [ ] **Step 4:** `npm run build` rồi `node test/validate.mjs --only 89-gaps-frontend --only 86-frontend --only 30-templates --only 81-references --only 71-skill-size --only 20-build` → xanh.
- [ ] **Step 5:** Commit `docs(frontend): add hooks and a11y lint and URL state guidance`.
