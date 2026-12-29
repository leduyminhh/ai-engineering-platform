# Lọc nội dung riêng Claude khỏi bản chiếu codex, cursor, antigravity — Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** bản chiếu codex, cursor, antigravity không còn chuỗi trong danh sách lọc ở file hướng dẫn; bản claude giữ nguyên nội dung.
**Architecture:** một module thuần `adapters/_shared/neutral.mjs` giữ danh sách lọc và quy tắc; ba adapter khai `transform`; `writeFiles` áp nó khi ghi.
**Tech Stack:** Node 20+, ESM, không dependency; test là module contract chạy bằng `test/validate.mjs`.
**Spec:** design.md
**Kiểm thử BE:** TDD
**Requirement:** requirement.md

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `adapters/_shared/neutral.mjs` | Danh sách lọc, quy tắc bỏ mục, thay câu, thay token | 1, 2, 3 |
| `cli/lib/write.mjs` | Áp `transform` lên nội dung sinh ra và file được chép | 1 |
| `cli/build.mjs` | Truyền `adapter.transform` vào `writeFiles` | 1 |
| `adapters/codex/adapter.mjs` | Khai `transform` | 1 |
| `adapters/cursor/adapter.mjs` | Khai `transform` | 3 |
| `adapters/antigravity/adapter.mjs` | Khai `transform` | 3 |
| `test/contract/61-provider-neutral.contract.mjs` | Kiểm AC3.2, AC3.9 đến AC3.13 | 1, 2, 3 |
| `core/.manifest.json`, `plugins/{backend,engineering,frontend,ops,data}/.manifest.json`, `workflows/.manifest.json` | Version | 4 |
| `plugins/_versions.lock.json` | Lock version theo build | 4 |
| `docs/architecture.md` | Một đoạn về bước lọc trong pipeline chiếu | 4 |
| `docs/specs/projection/spec.md` | R9 về bước lọc | 4 |

## Global Constraints

- Không sửa nội dung trong `core/`, `plugins/`, `workflows/` (trừ `version` trong `.manifest.json`); không sửa `test/routing/` và `docs/requests/2026-12-25-aip-upgrade-roadmap/`.
- Không thêm runtime dependency, không thêm build step. File nguồn UTF-8 không BOM, LF.
- Chữ thay thế: `haiku` / `sonnet` / `opus` / `fable` → `model nhẹ` / `model tiêu chuẩn` / `model mạnh` / `model mạnh nhất`; `AskUserQuestion` → `công cụ hỏi có lựa chọn`; `start_session` → `công cụ mở phiên`; `SendMessage` → `công cụ nhắn tin giữa phiên`; `TodoWrite` → `danh sách task`; tool `Agent` / `Skill` → `công cụ subagent` / `công cụ gọi skill`; `plugin:skill` → tên skill không tiền tố; `(bản cài dạng plugin: …)` → bỏ cả ngoặc.
- Claude adapter không khai `transform`. Nội dung bản claude không đổi ngoài `version`.
- File khuôn giữ nguyên: mọi `*.template.md` và mọi file dưới `templates/` của skill `*-init`. Script và JSON không lọc.
- Hook của aip: câu nói hook chặn, hỏi hoặc nạp gì thì bỏ hoặc viết lại, không đổi tên hook thành tên khác. Câu về hook pre-commit của repo người dùng giữ nguyên.
- Routing và floor không được xấu đi.
- Lời báo của mỗi kiểm trong test ghi ID AC nó phủ.
- Commit qua skill `git-workflow`: header tiếng Anh, body tiếng Việt có dấu, `git commit -F`, không `Co-Authored-By`. Không push, không merge.

## Review Focus

- Thay token sinh câu đọc sai (`model model`, tên tầng đứng liền số phiên bản) ở dòng test không liệt kê: Task 3, reviewer đọc diff bản lọc.
- Quy tắc tên kiểu plugin ăn nhầm chuỗi có dấu `:` không phải skill (`data:image`, `ops:` trong YAML): test ở Task 1.
- Đường chép `copyDir` làm đổi byte của script hoặc khuôn: test AC3.10 ở Task 1.
- Quy tắc bỏ mục cắt lố sang nội dung chung (mục kế tiếp, mục lục trỏ tới mục đã bỏ): Task 2, reviewer đọc diff bản lọc.
- Câu mới của request sau nói hook của aip bằng chữ khác sẽ không bị test bắt: Task 2, ghi rủi ro ở report.

### Task 1: Bước lọc và quy tắc token cho codex

**Kind:** BE
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC3.2, AC3.9, AC3.10
**Files:**
- Create: `adapters/_shared/neutral.mjs`
- Modify: `cli/lib/write.mjs`
- Modify: `cli/build.mjs`
- Modify: `adapters/codex/adapter.mjs`
- Test: `test/contract/61-provider-neutral.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces:
  - `FORBIDDEN`: mảng `{ group: 'N1'…'N5', name, re }` đúng theo mục "Danh sách lọc" của `design.md`.
  - `isInstructionFile(relPath): boolean`: đúng với `.md`, `.mdc`, `.toml` không phải file khuôn.
  - `neutralize(relPath, text): string`: trả nguyên `text` khi `isInstructionFile` sai.
  - `writeFiles(outDir, files, { transform } = {})`; adapter có thể khai thuộc tính `transform` cùng chữ ký `neutralize`.
  - `PHRASE_RULES`: `{ name, source, from, to }`, `from` là chuỗi nguyên văn có trong file `source`.

- [ ] **Step 1:** lưu mốc bản claude trước khi sửa: `node cli/build.mjs --target claude --out <thư mục tạm ngoài repo>/claude-before`. Mong đợi exit 0.
- [ ] **Step 2:** viết test đỏ trong `61-provider-neutral.contract.mjs`: (a) không file hướng dẫn nào dưới `build/codex` khớp `FORBIDDEN` nhóm N1, N2, N5, lời báo nêu file và chuỗi; (b) `neutralize` giữ nguyên `data:image/png` và khoá YAML `ops:`; (c) script `.mjs`/`.json`/`.sh`/`.ts` và file khuôn ở `build/{claude,codex,cursor,antigravity}` giống nguồn từng byte; (d) file `references/` chép vào `build/claude` giống nguồn từng byte, và mỗi nhóm N1 đến N5 có ít nhất một lần khớp trong `build/claude`; (e) claude adapter không có `transform`.
- [ ] **Step 3:** `node test/validate.mjs --build --only provider-neutral`. Mong đợi FAIL ở (a), nêu file codex.
- [ ] **Step 4:** viết `neutral.mjs` (danh sách, token N1, N2, N5 theo Global Constraints, gồm dạng `model: "haiku"` thành lời; chỗ token N2 đọc sai, như allowlist `mcp__figma__*`, dùng `PHRASE_RULES`), nối `writeFiles`, `build.mjs`, codex adapter.
- [ ] **Step 5:** chạy lại lệnh Step 3. Mong đợi 0 fail.
- [ ] **Step 6:** commit `feat(adapters): filter Claude model and tool names from codex build`.

### Task 2: Bỏ mục chỉ dành cho Claude và viết lại câu về hook, permission

**Kind:** BE
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC3.2, AC3.11, AC3.13
**Files:**
- Modify: `adapters/_shared/neutral.mjs`
- Test: `test/contract/61-provider-neutral.contract.mjs`

**Interfaces:**
- Consumes: `FORBIDDEN`, `neutralize`, `isInstructionFile`, `PHRASE_RULES`
- Produces:
  - `DROP_RULES`: `{ name, source, start, end }`, bỏ đoạn từ dòng `start` tới trước `end` (hoặc hết file).
  - `HOOK_CLAIMS`: mảng chuỗi nhận diện câu khẳng định có hook của aip.

**Đoạn bỏ cả (danh sách đủ, đường dẫn tính từ gốc repo):**

| File nguồn | Đoạn |
|---|---|
| `core/skills/plan-execution/references/ask-user.md` | mục `## Mở Claude bên cạnh`, dòng mục lục cùng tên, lựa chọn `Duyệt, mở Claude bên cạnh` ở hàng G1 và G2 |
| `core/skills/using-aip/references/mcp-context.md` | mục `## (d) Quan hệ với aip` |
| `core/skills/using-aip/references/agents-in-ci.md` | dòng `(Claude Code. Facts…)`, hai gạch đầu dòng về cờ `claude -p` và `--bare`, mục `### Refusals in CI`, câu giới thiệu trỏ tới mục đó |
| `plugins/engineering/skills/engineering-quality-gate/references/triage-and-fix.md` | mục `## Khi classifier từ chối (refusal)`, dòng mục lục cùng tên |
| `workflows/security-review/references/error-matrix.md` | hàng bảng "Worker bị classifier từ chối", khối `**Refusal**`, vế classifier ở dòng `**Điều kiện dừng:**` |
| `core/skills/plan-execution/references/model-routing.md` | ở quy tắc 4: từ `Only a human or the statusline` tới `not the percentage.` |

**Câu về hook của aip phải bỏ hoặc viết lại:**

| File nguồn | Câu nhận diện |
|---|---|
| `core/skills/artifact-templates/references/docs-conventions.md` | `(the \`session-start\` hook injects the ledger tail)` |
| `core/skills/branch-finish/references/finish.md` | `làm hook \`session-start\` ngừng nạp ledger` |
| `core/skills/git-workflow/SKILL.md` | gạch đầu dòng `Cổng hook chặn` |
| `core/skills/git-worktree/SKILL.md` | `Hook \`core\` đọc \`.claude/aip-gate.json\`` |
| `core/skills/git-worktree/references/parallel-agents.md` | `plus the \`guard-files\` hook enforce write scope` |
| `core/skills/plan-execution/references/startup-details.md` | `hook chỉ chèn phần cuối`; `hook hỏi người dùng khi ghi file đó` |
| `core/skills/plan-execution/references/task-loop-ledger.md` | `hook \`session-start\` ngừng nạp ledger` |
| `core/skills/plan-execution/references/orchestrator.md` | `Hook SessionStart tự nhận handoff` |
| `core/skills/plan-execution/references/self-review.md` | `Hook Stop không nhắc` |
| `core/skills/using-aip/SKILL.md` | `Hook \`session-start\` nạp bản tóm tắt` |
| `plugins/backend/skills/backend-migrate-vault-consul/SKILL.md` | `hook của core chặn công cụ file`; `không dựa vào bước hỏi của hook` |
| `workflows/bugfix/references/commit.md` | `nên hook Stop không nhắc` |

- [ ] **Step 1:** viết test đỏ: (a) quét `build/codex` đủ N1 đến N5; (b) không file hướng dẫn codex nào chứa chuỗi trong `HOOK_CLAIMS`; (c) mỗi `DROP_RULES` và `PHRASE_RULES` khớp file `source` của nó, lời báo nêu `name`; (d) một quy tắc giả có `from` không tồn tại làm hàm kiểm trả lỗi nêu tên.
- [ ] **Step 2:** `node test/validate.mjs --build --only provider-neutral`. Mong đợi FAIL ở (a), (b).
- [ ] **Step 3:** thêm quy tắc theo hai bảng trên, rồi thêm quy tắc câu cho phần test còn nêu (vd `gate-stop` trong `evol-schema.md` và `prompts/aip-grader.md`, `guard-bash.mjs` trong `minor-triage.md`, cờ `claude -p` trong `using-aip/SKILL.md`). Giá trị ví dụ thay vào phải vẫn hợp lệ theo schema của file đó.
- [ ] **Step 4:** chạy lại lệnh Step 2. Mong đợi 0 fail.
- [ ] **Step 5:** commit `feat(adapters): drop Claude-only passages and hook claims`.

### Task 3: Bật cho cursor, antigravity và kiểm câu đọc sai

**Kind:** BE
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC3.2, AC3.12, AC3.13
**Files:**
- Modify: `adapters/cursor/adapter.mjs`
- Modify: `adapters/antigravity/adapter.mjs`
- Modify: `adapters/_shared/neutral.mjs`
- Test: `test/contract/61-provider-neutral.contract.mjs`

**Interfaces:**
- Consumes: `neutralize`, `FORBIDDEN`, `DROP_RULES`, `PHRASE_RULES`, `HOOK_CLAIMS`
- Produces: không có

- [ ] **Step 1:** viết test đỏ: (a) mở rộng quét `FORBIDDEN` và `HOOK_CLAIMS` sang `build/cursor`, `build/antigravity`; (b) ở ba bản chiếu không có `model model`, tên tầng model đứng liền số phiên bản (vd `model mạnh 5.6`), `model:` kèm tên tầng; (c) mỗi bảng markdown còn lại có số ô mỗi dòng bằng số ô tương ứng ở nguồn; (d) số rào ``` trong mỗi file hướng dẫn là số chẵn.
- [ ] **Step 2:** `node test/validate.mjs --build --only provider-neutral`. Mong đợi FAIL ở (a), (b).
- [ ] **Step 3:** khai `transform` ở hai adapter; thêm quy tắc câu cho phần test nêu. Đọc diff giữa bản codex có lọc và không lọc (build master vào thư mục tạm) để sửa câu đọc sai.
- [ ] **Step 4:** chạy lại lệnh Step 2. Mong đợi 0 fail.
- [ ] **Step 5:** `node test/validate.mjs --build`. Mong đợi 0 fail.
- [ ] **Step 6:** commit `feat(adapters): filter Claude content from cursor and antigravity builds`.

### Task 4: Bump version, lock và mô tả pipeline

**Kind:** TOOLING
**Ước lượng:** 10'
**Phủ AC:** AC3.9
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/backend/.manifest.json`
- Modify: `plugins/engineering/.manifest.json`
- Modify: `plugins/frontend/.manifest.json`
- Modify: `plugins/ops/.manifest.json`
- Modify: `plugins/data/.manifest.json`
- Modify: `workflows/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Modify: `docs/architecture.md`
- Modify: `docs/specs/projection/spec.md`
- Test: `test/contract/61-provider-neutral.contract.mjs`

**Interfaces:**
- Consumes: bản lọc của Task 3
- Produces: không có

Vượt trần 5 file vì bảy manifest và lock phải đổi trong cùng một commit để lock khớp.

- [ ] **Step 1:** bump patch bảy manifest (chỉ nguồn có bản chiếu đổi); thêm vào `docs/architecture.md` một đoạn ngắn về `transform` ở bước ghi file; thêm R9 (bản chiếu khác Claude được lọc ở adapter) và một dòng lịch sử vào `docs/specs/projection/spec.md`.
- [ ] **Step 2:** `npm run build`, rồi `node cli/lib/versions.mjs --lock`. Mong đợi exit 0.
- [ ] **Step 3:** `node cli/build.mjs --target claude --out <thư mục tạm ngoài repo>/claude-after`, so với `claude-before` của Task 1. Mong đợi chỉ file chứa `version` khác nhau.
- [ ] **Step 4:** `node scripts/routing-score.mjs` và `node scripts/floor-score.mjs`. Mong đợi positive ≥ 226/251, negative ≥ 175/184, floor total ≤ 45291.
- [ ] **Step 5:** commit `chore(release): bump versions for provider content filter`.
