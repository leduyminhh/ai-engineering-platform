# Part 05 — Sonnet mặc định cho phiên gốc

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Bảng tầng model đặt phiên gốc ở `sonnet`; `session-start` nhắc một dòng khi phiên mở bằng Opus; `aip init --full` ghi `"model": "sonnet"` vào `.claude/settings.json` mới.
**Architecture:** Nguồn sự thật là hàng `Root orchestration session` của bảng tầng (template, `AGENTS.md`, `model-routing.md` cùng tập); dòng nhắc nằm trong `session-start.mjs`, cùng nhóm `bootstrapInject`, trừ vào ngân sách 9.000 ký tự; mặc định project mới là một dòng ở `init.mjs`.
**Tech Stack:** Markdown, Node.js ESM; kiểm bằng `node test/validate.mjs --only <tên>` và `node test/init.test.mjs`.
**Spec:** ../../design.md
**Kiểm thử:** TDD
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `core/hooks/scripts/session-start.mjs` | Dòng nhắc khi `source: 'startup'` và `model` chứa `opus` | Task 1 |
| `core/hooks/scripts/gate-file.mjs` | Khoá `modelHint` (boolean, `trust: 'any'`) | Task 1 |
| `test/contract/90-model-hint.contract.mjs` | Ca cho AC7.3 | Task 1 |
| `core/agents/AGENTS.template.md`, `AGENTS.md` | Hàng `Root orchestration session` → `sonnet`, cắt chữ bù để không vượt trần | Task 2 |
| `core/skills/plan-execution/references/model-routing.md` | Bảng tầng trùng, cùng tập (tầng, model) | Task 2 |
| `cli/lib/init.mjs` | `{ model: 'sonnet', ...buildClaudePermissions(…) }` khi ghi `settings.json` | Task 3 |
| `test/init.test.mjs` | Ca cho AC7.4 | Task 3 |
| `docs/aip-gate.md`, `docs/aip-gate_VI.md` | Hàng khoá `modelHint` | Task 4 |

## Global Constraints
- Dòng nhắc: ≤ 220 ký tự, chỉ khi `source === 'startup'` và `input.model` chứa `opus` (không phân biệt hoa thường), `modelHint !== false`, cùng nhóm `bootstrapInject`; nêu "Sonnet cho điều phối/thực thi, đổi model chỉ ở phiên mới (đổi giữa phiên làm mất cache)"; không bao giờ chặn; thiếu `model` trong payload thì im lặng; nằm trong ngân sách 9.000 ký tự chung. Payload `model` của SessionStart là [Unverified]: không tuyên bố hiệu lực trong tài liệu.
- Bảng tầng: hàng `Root orchestration session` model `sonnet`, cột "Step up when": thiết kế, review toàn nhánh, review bảo mật, debug khó → phiên `opus` mở mới; hai bảng (template và `model-routing.md`) cùng tập (tầng, model); `AGENTS.md` bằng template từng byte; mọi mục khác của baseline không đổi một byte.
- Trần baseline: ≤ 11.500 ký tự và ≤ 165 dòng; tổ hợp với mỗi `CLAUDE.md` template ≤ 13.500 ký tự và ≤ 200 dòng; không nới. Nền 11.456 ký tự: hàng mới dài hơn ≈ 75 ký tự nên cắt chữ khác trong chính mục `Model and session routing`.
- `settings.json`: chỉ `aip init --full`, chỉ khi file chưa có; phần còn lại bằng đúng đầu ra `buildClaudePermissions`; không sửa `cli/lib/permissions.mjs`, `core/permissions/policy.json` (phiên `perm-standard` đang sửa).
- Tên ca test mới nêu ID tiêu chí (vd `AC7.3: …`) để `check-request.mjs` không báo W7.
- Không sửa `.manifest.json`, `plugins/_versions.lock.json`, `CHANGELOG.md`, `docs/specs/**` (part 06). Commit qua `core:git-workflow`, không `Co-Authored-By`, không push.

## Review Focus
- Dòng nhắc làm `session-start` vượt 9.000 ký tự khi có ledger và handoff dài: phủ bởi ca ngân sách ở Task 1.
- Cắt chữ để vừa trần làm mất token mà pin 20/21 đọc (`haiku`, `sonnet`, `opus`, `new session`, `handoff.md`, `foreground`, `[Inference]`): phủ bởi `--only 20-model-session-routing` và `--only 21-long-session-context` ở Task 2.
- `init --full` ghi đè `settings.json` đã có: phủ bởi ca "file đã có giữ nguyên" ở Task 3.

### Task 1: dòng nhắc modelHint ở session-start
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC7.3
**Ước lượng:** 30'
**Files:**
- Modify: `core/hooks/scripts/session-start.mjs`, `core/hooks/scripts/gate-file.mjs`
- Create: `test/contract/90-model-hint.contract.mjs`
- Test: `test/contract/90-model-hint.contract.mjs`, `test/contract/98-gate-file.contract.mjs`

**Interfaces:**
- Consumes: `BOOTSTRAP` và `decide(input, deps)` của `session-start.mjs` (part 04 đã xuất `BOOTSTRAP`)
- Produces: `modelHintLine(input, cfg)` trả chuỗi ≤ 220 ký tự hoặc `''`; khoá `modelHint` trong `GATE_KEYS`

- [ ] **Step 1:** Viết ca đỏ: `{source:'startup', model:'claude-opus-5-5'}` → `additionalContext` có đúng một dòng nhắc chứa `sonnet`, ≤ 220 ký tự, đứng sau dòng mode và trước `BOOTSTRAP`; `model` vắng, `claude-sonnet-5-5`, `claude-haiku-5-5`, `source` là `resume`/`fork`/`compact`/`clear`, `modelHint: false`, `bootstrapInject: false` → không có dòng; tổng `additionalContext` ≤ 9.000 ký tự khi có ledger và handoff dài; hook không bao giờ in `decision`. Ghi payload thật vào `os.tmpdir()` nếu phiên hiện tại cho phép, không thì giữ giả định [Unverified] trong chú thích. Chạy `node test/validate.mjs --only 90-model-hint`, thấy đỏ.
- [ ] **Step 2:** Viết `modelHintLine` và gọi trong `decide` cạnh `modeNote`/`baseNote` (trừ vào `room`); thêm khoá `modelHint` vào `GATE_KEYS` và `98-gate-file.contract.mjs`. Chạy lại, thấy xanh.
- [ ] **Step 3:** `node test/validate.mjs --only 90-hooks` và `--only 98-gate-file` xanh; commit `feat(hooks): hint Sonnet when a session starts on Opus` qua `core:git-workflow`.

### Task 2: bảng tầng model — hàng Root orchestration
**Kind:** DOCS
**TDD:** không — sửa tài liệu baseline; kiểm bằng contract và pin có sẵn
**Phủ AC:** AC7.1, AC7.2, AC2.5
**Ước lượng:** 25'
**Files:**
- Modify: `core/agents/AGENTS.template.md`, `AGENTS.md`, `core/skills/plan-execution/references/model-routing.md`
- Test: `test/contract/37-model-facts.contract.mjs`, `test/contract/30-templates.contract.mjs`, `test/content/20-model-session-routing.pin.mjs`, `test/content/21-long-session-context.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: hàng `Root orchestration session` với model `sonnet` ở cả hai bảng; `AGENTS.md` bằng template

- [ ] **Step 1:** Ghi số đo trước: ký tự và dòng của template, `node test/validate.mjs --only 30-templates`, `--only 37-model-facts`.
- [ ] **Step 2:** Sửa hàng ở template và `model-routing.md` (cùng tập tầng, model); nếu template vượt 11.500 ký tự hoặc 165 dòng thì rút chữ khác trong mục `Model and session routing` (không bỏ token mà pin 20/21 đọc); sao nội dung template sang `AGENTS.md` (so byte bằng `node -e` hoặc `git diff --no-index`).
- [ ] **Step 3:** Đối chiếu khẳng định với code: bảng `khẳng định → file:line → khớp|lệch` cho mọi con số, tên model, alias trong phần đã sửa (so với `cli/lib/conventions.mjs` `MODEL_ALIASES`) và cho câu "đổi model giữa phiên làm mất cache" (so với mục ghi trong `model-routing.md`); dòng `lệch` thì sửa hoặc gắn `[Unverified]`.
- [ ] **Step 4:** `node test/validate.mjs --only 37-model-facts`, `--only 30-templates`, `--only 20-model-session-routing`, `--only 21-long-session-context`, `--only 48-ask-execution-mode`, `--only 33-request-parts`, `--only 99-hook-popup` xanh; `git diff --stat -- core/agents/AGENTS.template.md` chỉ chạm mục Model and session routing; commit `docs(baseline): default orchestration session to sonnet` qua `core:git-workflow`.

### Task 3: init --full ghi model sonnet
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC7.4
**Ước lượng:** 15'
**Files:**
- Modify: `cli/lib/init.mjs`
- Test: `test/init.test.mjs`

**Interfaces:**
- Consumes: `buildClaudePermissions(loadPolicy(), { allowEnvFiles })` từ `cli/lib/permissions.mjs` (không sửa)
- Produces: `.claude/settings.json` có khoá `model: 'sonnet'` trước `permissions`

- [ ] **Step 1:** Viết ca đỏ trong `init.test.mjs`: `init({ full: true })` ở thư mục tạm → `settings.json` có `"model": "sonnet"` và phần còn lại sâu-bằng `buildClaudePermissions` đầu ra; `settings.json` đã có sẵn → giữ nguyên byte, cảnh báo cũ; chạy không `--full` → không có `settings.json`. Chạy `node test/init.test.mjs`, thấy đỏ.
- [ ] **Step 2:** Sửa đúng dòng ghi `settings.json` ở `init.mjs` (một dòng; phiên `perm-standard` cũng làm việc quanh `init`/`permissions`: kiểm `git diff master -- cli/lib/init.mjs` trước khi sửa); chạy lại, thấy xanh; commit `feat(init): default model sonnet in generated settings` qua `core:git-workflow`.

### Task 4: tài liệu khoá modelHint
**Kind:** DOCS
**TDD:** không — tài liệu
**Phủ AC:** AC6.3
**Ước lượng:** 10'
**Files:**
- Modify: `docs/aip-gate.md`, `docs/aip-gate_VI.md`
- Test: `test/contract/98-gate-file.contract.mjs`

**Interfaces:**
- Consumes: khoá `modelHint` từ Task 1
- Produces: một hàng trong bảng khoá của hai file docs

- [ ] **Step 1:** Thêm hàng `modelHint` (boolean, mặc định bật, `false` tắt dòng nhắc Opus ở `session-start`) vào hai file, cùng định dạng hàng `bootstrapInject`; nêu rõ payload `model` là [Unverified].
- [ ] **Step 2:** Bảng `khẳng định → file:line → khớp|lệch` cho tên khoá và mặc định (so với `gate-file.mjs`, `session-start.mjs`); sửa dòng `lệch`; `--only 98-gate-file` xanh; commit `docs(aip-gate): document modelHint key` qua `core:git-workflow`.
