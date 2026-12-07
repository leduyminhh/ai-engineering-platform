# Part 01 — Tự rà soát và evol.jsonl: Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** thêm bước tự rà soát năm bước ở `finish.md` và `workflow-bugfix`, script `evol.mjs` (đo, kiểm, ghi `evol.jsonl`), hook Stop chỉ nhắc, cảnh báo `W28`, và chặn `evolution/` khỏi gói npm.
**Architecture:** một nguồn bảng phân loại (`evol-taxonomy.json`) cho script và prompt; `evol.mjs` Node thuần ba lệnh `measure`/`validate`/`append`; hook nhắc là module riêng `evol-remind.mjs` gọi từ `gate-stop.mjs`; quy trình và schema là hai reference của `plan-execution`.
**Tech Stack:** Node 20+ ESM không dependency; test theo mẫu `test/route.test.mjs` và hợp đồng `test/contract/*.mjs`, pin `test/content/*.pin.mjs`.
**Spec:** ../../design.md
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/plan-execution/references/evol-taxonomy.json` | Bảng phân loại: `version`, 3 nhóm, 13 loại, `definition`, `example` | Task 1 |
| `core/skills/plan-execution/scripts/evol.mjs` | `loadTaxonomy`, `validateLines`, `appendEvol`, `measure`, CLI ba lệnh | Task 1, Task 2 |
| `test/evol.test.mjs` | Test `evol.mjs` (validate, append, measure) | Task 1, Task 2 |
| `package.json` | Thêm `node test/evol.test.mjs` vào script `test` | Task 1 |
| `core/skills/plan-execution/references/evol-schema.md` | Schema dòng `measure` và `incident`, ràng buộc `validate`, đường dẫn ghi | Task 3 |
| `core/skills/plan-execution/references/self-review.md` | Quy trình năm bước, thẻ G3 hai câu hỏi, biến thể bugfix | Task 3 |
| `core/skills/plan-execution/references/prompts/sweep.md` | Mẫu prompt lượt quét | Task 3 |
| `core/skills/plan-execution/references/prompts/aip-grader.md` | Mẫu prompt chấm lỗi của aip | Task 3 |
| `test/content/60-aip-evolution-loop.pin.mjs` | Pin nội dung AC1.x, AC2.1, AC2.7 | Task 3, Task 4 |
| `core/skills/plan-execution/references/finish.md` | Bước `4b`, thẻ G3 ba commit, Ghi nhận | Task 4 |
| `core/skills/plan-execution/SKILL.md` | Tham chiếu tới hai reference mới (Task 3), một dòng ở bước 4 (Task 4) | Task 3, Task 4 |
| `workflows/bugfix/WORKFLOW.md` | Một cụm ở `Hành động` của Bước 9 | Task 4 |
| `workflows/bugfix/references/commit.md` | Biến thể bugfix của tự rà soát, thư mục `…-fix-<slug>/`, hai commit | Task 4 |
| `core/hooks/scripts/evol-remind.mjs` | `evolRemind(input, deps)`, `EVOL_SINCE`, dấu phiên | Task 5 |
| `core/hooks/scripts/gate-stop.mjs` | Gọi `evolRemind` sau nhánh chặn, in `systemMessage` | Task 5 |
| `test/contract/90-hooks.contract.mjs` | Test AC3.1–AC3.4, AC3.6 | Task 5 |
| `core/skills/artifact-templates/scripts/check-request.mjs` | `EVOL_SINCE`, `W28`, `onlyEvolJsonl`, bỏ qua thư mục chỉ có `evol.jsonl` | Task 6 |
| `cli/lib/status.mjs` | `listOpenRequests` bỏ qua thư mục chỉ có `evol.jsonl` (dùng `onlyEvolJsonl`) | Task 6 |
| `test/contract/35-artifact-templates.contract.mjs`, `test/status.test.mjs` | Test AC3.5, AC2.8 | Task 6 |
| `cli/lib/pack-guard.mjs`, `pack.config.json`, `test/pack-guard.test.mjs` | `^evolution/` trong `deny` ở cả hai nguồn policy | Task 7 |
| `CLAUDE.md` | Nêu W28, `evol.jsonl`, nhắc của hook Stop | Task 8 |
| `core/.manifest.json`, `workflows/.manifest.json`, `plugins/_versions.lock.json` | Bump version, khoá | Task 8 |

## Global Constraints
- Khoá JSON `incident`: `type`, `id`, `category`, `group`, `cause{kind,id}`, `evidence`, `severity`, `safety`, `proposal`, `origin`, `confirm`. Giá trị: `severity` ∈ `critical|major|minor`; `confirm` ∈ `đồng ý|sửa|bác`; `origin` ∈ `grader|sweep|eval`; `cause.kind` ∈ `skill|hook|workflow|template`; `cause.id` khớp `^[a-z0-9][a-z0-9._-]*$`; `evidence` ≤ 200 ký tự, không backtick, không xuống dòng; `safety` boolean.
- Dòng `measure`: `type`, `schema` (1), `taxonomy` (số version của bảng), `date`, `workflow` ∈ `feature|bugfix`, `request`, `part` (tuỳ chọn), `source` ∈ `ledger|diff`, `tasks`, `review2plus`, `rulings`, `outsideFiles`, `minorDeferred`, `checkWarnings` (mảng mã), `core`, `plugins`, `versionSource` ∈ `plugin-json|installed|none`, `skipped`.
- Bảng phân loại 13 loại: nhóm `quy-trinh-dac-ta`: `bo-cong`, `sai-route-skill`, `ac-phai-noi`, `tran-pham-vi`, `request-chua-dong`, `docs-lech-code`, `skill-day-sai-lenh`; nhóm `phoi-hop-agent`: `vong-sua-nhieu`, `review-bo-sot`; nhóm `kiem-chung-ket-thuc`: `test-do-sau-merge`, `eval-tut`, `hook-chan-nham`, `hook-de-lot`. Cặp bắt buộc: `origin: sweep` ↔ `review-bo-sot`, `origin: eval` ↔ `eval-tut`.
- `EVOL_SINCE = '2026-12-08'` (hai bản chép: `check-request.mjs` và `evol-remind.mjs`).
- Hook: tối đa 6 `readdir`, 10 `stat`, 10 đọc `progress.md`, 5 kiểm `evol.jsonl`; lỗi nội bộ thì không in gì; chỉ `Stop`, không `SubagentStop`; dấu phiên `aip-evol-remind-<session_id>` trong `os.tmpdir()`.
- Đường dẫn ghi: chỉ `docs/requests/<request>/evol.jsonl`, không dưới `.aip/`; `append` thoát 2 khi thiếu `--confirmed`.
- Ngân sách workflow: `SKILL.md` build của `workflow-bugfix` ≤ 14999 ký tự (hiện 14864): thêm tối đa 120 ký tự vào `WORKFLOW.md`, phần còn lại ở `references/commit.md`.
- Mỗi reference mới ≥ 100 dòng có `## Mục lục` ngay trước H2 đầu tiên (hợp đồng 81) và được `SKILL.md` nêu trực tiếp; không đánh số lại bước của `finish.md` và `WORKFLOW.md`.
- Code Node thuần, UTF-8 không BOM, LF; comment tiếng Việt có dấu, 1–2 dòng, chỉ khi giải thích lý do. Văn bản cho người đọc bằng tiếng Việt có dấu.
- Mỗi lần gọi Bash một lệnh; commit qua `git-workflow` (`git commit -F`, header tiếng Anh, body tiếng Việt, không `Co-Authored-By`); không merge, không push.

## Review Focus
1. `append` không tạo file khi thiếu `--confirmed` và từ chối đường dẫn ngoài `docs/requests/<request>/` (Task 1, `test/evol.test.mjs`).
2. `validate` từ chối `evidence` có backtick hoặc xuống dòng, và cặp `origin`/loại sai (Task 1).
3. Hook im lặng khi `deps` ném lỗi và không vượt số thao tác với 200 request (Task 5, `test/contract/90-hooks.contract.mjs`).
4. Thư mục chỉ có `evol.jsonl` không bị W1 và không là request mở, thư mục có thêm file thì hành vi cũ giữ nguyên (Task 6).
5. `SKILL.md` build của `workflow-bugfix` không vượt 14999 ký tự (Task 4, test ngân sách trong `test/contract/50-workflows.contract.mjs`).

### Task 1: Bảng phân loại, `validate` và `append`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC1.7, AC2.1, AC2.5, AC2.6
**Files:**
- Create: `core/skills/plan-execution/references/evol-taxonomy.json`
- Create: `core/skills/plan-execution/scripts/evol.mjs`
- Modify: `package.json`
- Test: `test/evol.test.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `loadTaxonomy(file?) -> { version, groups: [{ id, name }], categories: [{ id, group, definition, example }] }`; `validateLines(lines: string[], taxonomy) -> { errors: [{ line, msg }] }`; `appendEvol({ requestDir, lines, confirmed }) -> { path }` (ném `UsageError` khi thiếu `confirmed` hoặc đường dẫn sai); CLI `node evol.mjs validate <file>` (thoát 0/1) và `node evol.mjs append <requestDir> <file> --confirmed` (thoát 0/2).

- [ ] **Step 1:** Viết `test/evol.test.mjs` (theo mẫu `test/route.test.mjs`) và chạy `node test/evol.test.mjs`, thấy đỏ vì chưa có `evol.mjs`. Các ca: (a) taxonomy: `version` nguyên, 13 loại, 7/2/4 theo nhóm, `id` duy nhất, `definition` và `example` không rỗng (AC2.1); (b) `validateLines` tham số hoá một vòng `for` qua các trường hợp lỗi của AC2.5 (loại ngoài bảng, `severity` sai, `confirm` sai, `safety` không boolean, `cause.kind` sai, `cause.id` sai mẫu, `evidence` 201 ký tự, `evidence` có backtick, `evidence` có xuống dòng, dòng đầu không phải `measure`, sự cố đứng trước `measure`) mỗi ca đúng một lỗi, và một file hợp lệ trả mảng lỗi rỗng; (c) AC1.7: `origin: sweep` với `category: bo-cong` bị từ chối, với `review-bo-sot` được nhận, tương tự `eval`/`eval-tut`; (d) `appendEvol`: `confirmed: false` ném lỗi và không tạo file, `confirmed: true` ghi đúng một lần vào `docs/requests/<request>/evol.jsonl` (thư mục tạm), đường dẫn dưới `.aip/` hoặc ngoài `docs/requests/<request>/` bị từ chối; (e) CLI qua `execFileSync`: `validate` thoát 1 với file lỗi, `append` không `--confirmed` thoát 2.
- [ ] **Step 2:** Tạo `evol-taxonomy.json` với `version: 1`, ba nhóm và 13 loại theo mục Global Constraints; mỗi loại một câu `definition` và một `example` (ví dụ về lỗi của aip, không phải của project).
- [ ] **Step 3:** Tạo `evol.mjs`: `loadTaxonomy`, `validateLines`, `appendEvol` và `main` cho `validate`/`append`; `validate` đọc taxonomy cạnh `references/` của chính skill bằng đường dẫn tương đối từ `import.meta.url`; `append` kiểm `--confirmed` trước khi chạm FS và chuẩn hoá đường dẫn bằng `path.resolve` rồi so với `docs/requests/<request>/` (cùng tinh thần `inside` của `session-start.mjs`).
- [ ] **Step 4:** Thêm `node test/evol.test.mjs` vào script `test` của `package.json` (sau `route.test.mjs`); chạy `node test/evol.test.mjs`, kỳ vọng thoát 0 và đủ các ca xanh.
- [ ] **Step 5:** Commit qua `git-workflow`: `feat(core): add evol taxonomy and evol.mjs validate/append`.

### Task 2: `measure` (số đo tất định)
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC2.2, AC2.3, AC2.4
**Files:**
- Modify: `core/skills/plan-execution/scripts/evol.mjs`
- Test: `test/evol.test.mjs`

**Interfaces:**
- Consumes: `loadTaxonomy` (Task 1) để ghi `taxonomy`; `workspaceDirs(requestDir)` của `core/skills/plan-execution/scripts/workspace.mjs` để tìm `<gốc repo chính>/.aip/runs/<request>/<part>/progress.md`.
- Produces: `measure({ requestDir, workflow, base, installedPlugins?, pluginJson? }) -> object[]` (mỗi phần tử một dòng `measure`, một dòng cho mỗi part có ledger, thêm trường `part`); CLI `node evol.mjs measure <requestDir> [--workflow feature|bugfix] [--base <ref>]` in mỗi dòng một JSON.

- [ ] **Step 1:** Viết test đỏ (thêm vào `test/evol.test.mjs`): (a) ledger mẫu (dùng lại bộ dòng của `test/contract/58-ledger-metrics.contract.mjs`: task hoàn tất, review vòng 1–3, `Ruling:` thường và "ngoài Files", `minor (deferred)`) đặt trong repo git tạm dưới `.aip/runs/<request>/root/progress.md`; các số của `measure` bằng đúng `parseLedger` từ `scripts/ledger-metrics.mjs` trên cùng nội dung (import cả hai, so từng số) (AC2.2); (b) request có `root` và `01-x`, `02-y` thì ra ba dòng, hai dòng sau có `part`; (c) bugfix không ledger: `source: 'diff'`, số file và số dòng đổi lấy từ `git diff --numstat <merge-base>`, `checkWarnings: []` khi thư mục không có `design.md`/`requirement.md`, base mặc định là nhánh đầu tiên có thật trong `master`, `main`, `develop`, `--base` đổi được (AC2.3); (d) không đọc được version: `core: null`, `plugins: {}`, `versionSource: 'none'`, thoát 0 (AC2.4); có `installed_plugins.json` giả (khoá `core@ai-engineering-platform`) thì `versionSource: 'installed'` và `plugins` đúng. Chạy, thấy đỏ.
- [ ] **Step 2:** Cài `measure` trong `evol.mjs`: bản chép nhỏ của `parseLedger` (cùng cách `session-start.mjs` chép nhỏ, kèm một dòng comment vì sao không import `scripts/`); version `core` từ `.claude-plugin/plugin.json` đi ngược lên từ `import.meta.url`, rồi `core/.manifest.json` khi chạy từ source (`versionSource: 'plugin-json'`), các plugin khác từ `installed_plugins.json` dưới `CLAUDE_CONFIG_DIR` hoặc `~/.claude/plugins` với khoá `<id>@ai-engineering-platform` (`'installed'`); lỗi đọc thì `null`/`{}`. `checkWarnings` chạy `check-request.mjs` của skill `artifact-templates` qua `execFileSync` khi thư mục có `design.md` hoặc `requirement.md` và gom mã `W<n>` từ stdout; thiếu script thì `[]`.
- [ ] **Step 3:** Chạy `node test/evol.test.mjs`, kỳ vọng xanh toàn bộ (cả ca Task 1).
- [ ] **Step 4:** Commit qua `git-workflow`: `feat(core): add evol.mjs measure`.

### Task 3: Reference quy trình, schema và hai prompt
**Kind:** DOCS
**TDD:** không — nội dung tài liệu; pin nội dung giữ các chuỗi bắt buộc
**Ước lượng:** 30'
**Phủ AC:** AC1.2, AC1.3, AC1.4, AC1.5, AC1.6
**Files:**
- Create: `core/skills/plan-execution/references/evol-schema.md`
- Create: `core/skills/plan-execution/references/self-review.md`
- Create: `core/skills/plan-execution/references/prompts/sweep.md`
- Create: `core/skills/plan-execution/references/prompts/aip-grader.md`
- Modify: `core/skills/plan-execution/SKILL.md`
- Test: `test/content/60-aip-evolution-loop.pin.mjs`

**Interfaces:**
- Consumes: CLI `evol.mjs validate|append|measure` và `evol-taxonomy.json` (Task 1, Task 2).
- Produces: tên reference `references/self-review.md`, `references/evol-schema.md`, `references/prompts/sweep.md`, `references/prompts/aip-grader.md` mà Task 4 trỏ tới.

- [ ] **Step 1:** Tạo `test/content/60-aip-evolution-loop.pin.mjs` (theo mẫu `test/content/58-llm-app-guidance.pin.mjs`) với các khẳng định đỏ trước: (a) `self-review.md` nêu đủ năm bước đúng thứ tự (so vị trí chuỗi của năm tiêu đề bước) (AC1.1 một nửa); (b) `sweep.md` nêu đầu vào "diff cả nhánh", "AC", "danh sách file", cấm "kết luận của review cuối", "đúng một lượt", "file:line" và "cách tái hiện" (AC1.2); (c) `self-review.md` nêu `backend-fixer`/`frontend-fixer`, "test hồi quy", "nghi ngờ", "tối đa một vòng", "không quay lại" (AC1.3); (d) nêu "không gọi model", "`eval-baseline compare`", "`evals/`", `--max-cost-usd` (AC1.4); (e) `aip-grader.md` nêu "chỉ chấm lỗi của aip", `evol-taxonomy.json`, `evol-schema.md`, và không chấm "lỗi nghiệp vụ" (AC1.5); (f) `self-review.md` nêu thẻ hai câu hỏi, mặc định "đồng ý", "bỏ qua", `skipped: true`, "không chặn merge" (AC1.6). Chạy `node test/validate.mjs --only 60-aip` (hoặc tên module tương ứng), thấy đỏ.
- [ ] **Step 2:** Viết `evol-schema.md` (có `## Mục lục` nếu ≥ 100 dòng): hai dạng dòng với bảng khoá và ràng buộc đúng mục Global Constraints, thứ tự dòng (mọi `measure` trước mọi `incident`), đường dẫn ghi, ba lệnh của `evol.mjs`; không chép danh sách 13 loại (trỏ `evol-taxonomy.json`).
- [ ] **Step 3:** Viết `self-review.md`: năm bước với giới hạn từng bước như `design.md` (một lượt; chỉ bug tái hiện được; một vòng review diff sửa; eval không gọi model; chấm chỉ lỗi aip), thứ tự sau bước sửa (chạy lại full suite), thẻ G3 hai câu hỏi (Duyệt/Sửa thêm/Giữ nguyên; Đồng ý mọi sự cố/Sửa hoặc bác/Bỏ qua), ba commit khi merge local và hai commit ở bugfix, quy tắc sự cố tự động (`review-bo-sot`, `eval-tut`), cách xử lý lỗi subagent (thành `skipped: true`).
- [ ] **Step 4:** Viết hai prompt theo cấu trúc của `references/prompts/task-review.md` (đọc trước để khớp định dạng): `sweep.md` (đầu vào chỉ diff, AC, danh sách file; đầu ra danh sách bug nghi ngờ kèm `file:line` và cách tái hiện; cấm đọc kết luận review cuối) và `aip-grader.md` (đầu vào diff, ledger, cảnh báo `check-request`, kết quả bước 1–4, bảng phân loại; đầu ra JSON sự cố đúng `evol-schema.md`; chỉ lỗi của aip).
- [ ] **Step 5 (đối chiếu khẳng định với code):** liệt kê từng tên hàm, lệnh, cờ, đường dẫn, số trong bốn file vừa viết (`evol.mjs validate|append|measure`, `--confirmed`, `--base`, `--max-cost-usd`, `eval-baseline compare`, `backend-fixer`, `frontend-fixer`, `finish.md`, đường dẫn reference); grep từng khẳng định trong `core/`, `scripts/`, `plugins/`; ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo task; dòng `lệch` thì sửa docs cho đúng code.
- [ ] **Step 6:** Thêm hai dòng vào mục Tham chiếu của `core/skills/plan-execution/SKILL.md` cho `references/self-review.md` và `references/evol-schema.md` (hợp đồng 81 đòi mọi reference được `SKILL.md` nêu trực tiếp); chạy `npm run build` rồi `node test/validate.mjs --build`, kỳ vọng pin và hợp đồng 81 xanh, chỉ còn lỗi version/lock (xử lý ở Task 8).
- [ ] **Step 7:** Commit qua `git-workflow`: `docs(plan-execution): add self-review procedure, evol schema and prompts`.

### Task 4: Nối tự rà soát vào `finish.md`, `SKILL.md` và `workflow-bugfix`
**Kind:** DOCS
**TDD:** không — nội dung tài liệu; pin nội dung giữ các chuỗi bắt buộc
**Ước lượng:** 30'
**Phủ AC:** AC1.1, AC2.7
**Files:**
- Modify: `core/skills/plan-execution/references/finish.md`
- Modify: `core/skills/plan-execution/SKILL.md`
- Modify: `workflows/bugfix/WORKFLOW.md`
- Modify: `workflows/bugfix/references/commit.md`
- Test: `test/content/60-aip-evolution-loop.pin.mjs`

**Interfaces:**
- Consumes: `references/self-review.md`, `references/evol-schema.md` (Task 3).
- Produces: bước `4b` của `finish.md`, câu G3 ba commit, tham chiếu của `SKILL.md`, cụm Bước 9 của bugfix.

- [ ] **Step 1:** Mở rộng pin `60-aip-evolution-loop.pin.mjs` (đỏ trước): (a) `finish.md` có dòng bắt đầu `4b.` đứng giữa bước `4.` và `5.` của "Thứ tự", nhắc `self-review.md`, và các số `7`, `6`, `5` của bước G3, chọn nhánh gốc, gom Ruling không đổi (AC1.1); (b) mục G3 của `finish.md` nêu "ba commit" kèm `docs(evolution)` đứng trước commit merge và có lời "giữ nguyên"/"push + PR" chỉ có commit `evol.jsonl` và commit trạng thái (AC2.7); (c) `workflows/bugfix/WORKFLOW.md` Bước 9 `Hành động` nhắc tự rà soát, số `### Bước` vẫn 9 và `graph.json` vẫn 9 bước (AC1.1); (d) `workflows/bugfix/references/commit.md` nêu `docs/requests/<yyyy-mm-dd>-fix-<slug>/`, "hai commit", `evol.mjs append --confirmed` (AC2.7); (e) `SKILL.md` bước 4 của Quy trình nêu `4b`. Chạy, thấy đỏ.
- [ ] **Step 2:** Sửa `finish.md`: chèn bước `4b. Tự rà soát` sau bước 4 (trỏ `self-review.md`, nêu "nếu bước sửa có commit thì chạy lại full suite"), sửa G3 (bước 7) thêm câu hỏi thứ hai và ba commit (`docs(evolution)` → merge → docs `merged`), sửa mục Ghi nhận cho `skipped`; không đánh số lại bước nào. Chỉ thêm đoạn trong mục có sẵn nên Mục lục không đổi.
- [ ] **Step 3:** Sửa `SKILL.md` của `plan-execution`: thêm một câu ở bước 4 của Quy trình nêu bước `4b` tự rà soát (hai dòng Tham chiếu đã thêm ở Task 3).
- [ ] **Step 4:** Sửa `workflows/bugfix/WORKFLOW.md`: chỉ thêm tối đa 120 ký tự vào `Hành động` của Bước 9 (vd "chạy tự rà soát (`references/commit.md`), rồi tóm tắt bug…"); phần chi tiết nằm trong `references/commit.md` (mục mới "Tự rà soát"): thư mục `docs/requests/<yyyy-mm-dd>-fix-<slug>/`, thẻ có câu hỏi thứ hai, hai commit sau duyệt (commit sửa rồi `docs(evolution)`), `measure` với `--base`, không có ledger nên không có nhắc của hook.
- [ ] **Step 5:** Chạy `npm run build` rồi `node test/validate.mjs --build`; kỳ vọng: pin xanh, hợp đồng 81 xanh, ngân sách `workflow-bugfix` xanh (`SKILL.md` build ≤ 14999 ký tự; in số đo bằng `node -e` đọc `build/claude/plugins/workflows/skills/workflow-bugfix/SKILL.md`). Chỉ còn lỗi version/lock (xử lý ở Task 8).
- [ ] **Step 6 (đối chiếu khẳng định với code):** liệt kê số bước (`4b`, `5`, `6`, `7`), mã commit (`docs(evolution)`), đường dẫn và tên tham chiếu trong phần vừa sửa; grep đối chiếu với `finish.md`, `task-loop.md`, `workflows/bugfix/graph.json`; ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo; sửa dòng `lệch`.
- [ ] **Step 7:** Commit qua `git-workflow`: `docs(plan-execution): wire self-review into finish and workflow-bugfix`.

### Task 5: Hook Stop chỉ nhắc
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC3.1, AC3.2, AC3.3, AC3.4, AC3.6
**Files:**
- Create: `core/hooks/scripts/evol-remind.mjs`
- Modify: `core/hooks/scripts/gate-stop.mjs`
- Test: `test/contract/90-hooks.contract.mjs`

**Interfaces:**
- Consumes: `resolveGate(cwd)` của `gate-config.mjs` (đã được `gate-stop.mjs` import) để lấy `roots` và `config.handoffMaxAgeHours`; `LEDGER_DONE_RE` copy từ `session-start.mjs` (`/^(?:Plan: complete\s*$|Part: complete\b)/m`).
- Produces: `export const EVOL_SINCE = '2026-12-08'`; `evolRemind(input, deps) -> { systemMessage } | null` với `deps = { roots, maxAgeHours, readdir, stat, readFile, exists, tmpdir, marker: { has, set }, now, env }`; `gate-stop.mjs` in `{"systemMessage": …}` khi không có quyết định chặn và `evolRemind` trả giá trị.

- [ ] **Step 1:** Viết test đỏ trong `test/contract/90-hooks.contract.mjs` (khối mới cạnh khối `gate-stop`), với `deps` tiêm và đếm lời gọi: (a) AC3.1: ledger `root` có `Plan: complete` của request `2026-12-08-x`, thiếu `docs/requests/2026-12-08-x/evol.jsonl` → trả `systemMessage` chứa tên request, không có khoá `decision`; ledger part có `Part: complete` cũng nhắc; gọi lần hai cùng `session_id` → `null`; (b) AC3.2 tham số hoá qua một mảng ca: có `evol.jsonl`, ledger chưa `complete`, request `2026-12-07-x`, ledger quá tuổi, `hook_event_name: 'SubagentStop'`, `stop_hook_active: true`, `env.AIP_STOP_GATE: 'off'`, thiếu `session_id` → đều `null`; (c) AC3.3 đếm: 200 request đều xong và thiếu `evol.jsonl` → ≤ 6 `readdir`, ≤ 10 `stat`, ≤ 10 đọc, ≤ 5 `exists`; cộng chạy tiến trình thật `node gate-stop.mjs` với stdin JSON trên thư mục tạm có 200 request, đo `Date.now()` < 5000 ms và stdout là JSON có `systemMessage`; (d) AC3.4: mỗi hàm trong `deps` ném lỗi → `null`, tiến trình thật thoát 0; (e) AC3.6: đọc text `check-request.mjs` và `evol-remind.mjs`, trích `EVOL_SINCE` bằng regex, hai giá trị bằng nhau. Chạy `node test/validate.mjs --only 90-hooks`, thấy đỏ.
- [ ] **Step 2:** Tạo `evol-remind.mjs` theo mục "Hook nhắc" của `design.md`: lọc tên request `^\d{4}-\d{2}-\d{2}-` từ `EVOL_SINCE`, sắp giảm dần, giữ 5; mỗi request một `readdir` thư mục chạy, `progress.md` của `root` và part (≤ 10 file), `stat` loại ledger quá `maxAgeHours` (mặc định 24), đọc rồi khớp `LEDGER_DONE_RE`; kiểm `docs/requests/<request>/evol.jsonl` ở từng root (worktree và repo chính); dấu phiên `aip-evol-remind-<session_id đã làm sạch ký tự lạ>` trong `tmpdir`; mọi lỗi → `null`. Một comment nêu vì sao dấu phiên nằm ngoài repo (hook không ghi vào cây làm việc).
- [ ] **Step 3:** Sửa `gate-stop.mjs`: trong `main()`, khi `decide(input)` trả `null`, gọi `evolRemind(input, depsThật)` và in `JSON.stringify({ systemMessage })`; `decide` giữ nguyên chữ ký và hành vi (các test hiện có không đổi). `depsThật` dùng `resolveGate(cwd)?.roots` cộng `cwd`.
- [ ] **Step 4:** Chạy `node test/validate.mjs --build`; kỳ vọng ca mới xanh, các ca `gate-stop` cũ không đổi. Nếu thời gian tiến trình thật vượt 5000 ms trong lần chạy đầu, ghi số đo vào báo cáo và dừng hỏi (không nới ngưỡng).
- [ ] **Step 5:** Commit qua `git-workflow`: `feat(core): remind about missing evol.jsonl in Stop hook`.

### Task 6: `W28` và thư mục chỉ có `evol.jsonl`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC2.8, AC3.5
**Files:**
- Modify: `core/skills/artifact-templates/scripts/check-request.mjs`
- Modify: `cli/lib/status.mjs`
- Test: `test/contract/35-artifact-templates.contract.mjs`
- Test: `test/status.test.mjs`

**Interfaces:**
- Consumes: `requestStatusToken`, `STATUS_LINE_RE`, `STATUSES` đã có trong `check-request.mjs`; `listOpenRequests` của `status.mjs`.
- Produces: `export const EVOL_SINCE = '2026-12-08'`; `export function onlyEvolJsonl(names: string[]) -> boolean` (đúng khi mảng tên đúng một phần tử `evol.jsonl`); tuỳ chọn mới của `checkRequest`: `requestName`, `hasEvol` (thiếu hoặc `hasEvol !== false` thì không W28, để lời gọi cũ không đổi); `main` trả 0 và in `0 cảnh báo` khi `onlyEvolJsonl`.

- [ ] **Step 1:** Viết test đỏ: (a) `test/contract/35-artifact-templates.contract.mjs`, khối mới tham số hoá W28 (AC3.5): `design.md` `merged abc` + `requestName: '2026-12-08-x'` + `hasEvol: false` → đúng một W28 tại dòng Trạng thái; các ca không W28: `hasEvol: true`, `requestName: '2026-12-07-x'`, Trạng thái `in-progress`, không có `design.md`, thiếu tuỳ chọn; (b) chạy CLI `main` trên thư mục tạm chỉ có `evol.jsonl` → thoát 0, stdout `0 cảnh báo`, không `W1`; thêm file `requirement.md` rỗng vào thư mục thì `W1` quay lại (AC2.8); (c) `test/status.test.mjs`: `listOpenRequests` với thư mục chỉ có `evol.jsonl` → không có trong danh sách, thư mục có thêm `brief.md` → vẫn có. Chạy `node test/validate.mjs --only 35-artifact` và `node test/status.test.mjs`, thấy đỏ.
- [ ] **Step 2:** Sửa `check-request.mjs`: thêm `EVOL_SINCE`, `onlyEvolJsonl`, tham số `requestName`/`hasEvol` cho `checkRequest` và W28 ngay sau khối W15/W16 (cùng điều kiện tên `^\d{4}-\d{2}-\d{2}-`, ngày ≥ `EVOL_SINCE`, token `merged`); `main` tính `requestName = path.basename(path.resolve(dir))`, `hasEvol = fs.existsSync(path.join(dir, 'evol.jsonl'))`, và trả sớm khi `onlyEvolJsonl(readdirSync(dir))`; cập nhật dòng chú thích đầu file (W28).
- [ ] **Step 3:** Sửa `status.mjs` `listOpenRequests`: import `onlyEvolJsonl` từ `check-request.mjs` và `continue` khi thư mục chỉ có `evol.jsonl`.
- [ ] **Step 4:** Chạy `node test/validate.mjs --build` và `node test/status.test.mjs`; kỳ vọng xanh, các ca W1–W24 cũ không đổi.
- [ ] **Step 5:** Commit qua `git-workflow`: `feat(core): warn W28 for merged request missing evol.jsonl`.

### Task 7: Chặn `evolution/` khỏi gói npm
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 10'
**Phủ AC:** AC6.1
**Files:**
- Modify: `cli/lib/pack-guard.mjs`
- Modify: `pack.config.json`
- Test: `test/pack-guard.test.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `^evolution/` trong `deny` của `DEFAULT_POLICY` và `pack.config.json`.

- [ ] **Step 1:** Viết test đỏ trong `test/pack-guard.test.mjs` (cạnh test `workflows/`): danh sách gói gốc cộng `evolution/clusters.md` → lỗi nêu đúng `evolution/clusters.md`; policy của repo (`loadPolicy(REPO_ROOT)`) và `DEFAULT_POLICY` đều có `^evolution/` trong `deny`. Chạy `node test/pack-guard.test.mjs`, thấy đỏ ở khẳng định `deny`.
- [ ] **Step 2:** Thêm `"^evolution/"` vào `deny` ở `pack.config.json` và `DEFAULT_POLICY` (cập nhật comment của hằng số nếu nhắc danh sách).
- [ ] **Step 3:** Chạy `node test/pack-guard.test.mjs` kỳ vọng xanh, rồi `npm run pack:verify`, kỳ vọng thoát 0.
- [ ] **Step 4:** Commit qua `git-workflow`: `feat(cli): deny evolution directory in npm pack guard`.

### Task 8: Docs cấp repo, version và khoá
**Kind:** DOCS
**TDD:** không — cập nhật tài liệu và manifest; kiểm bằng `npm test`
**Ước lượng:** 20'
**Phủ AC:** AC6.2, AC6.3
**Files:**
- Modify: `CLAUDE.md`
- Modify: `core/.manifest.json`
- Modify: `workflows/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/contract/60-versions.contract.mjs`

**Interfaces:**
- Consumes: mọi nội dung chiếu ra của Task 1–7.
- Produces: version core mới (từ `1.38.5`), version workflows mới (từ `3.20.0`) và khoá khớp build.

- [ ] **Step 1:** Sửa `CLAUDE.md` (ngoài khối baseline): dòng `check-request` nêu cảnh báo W28 (đổi "W1–W24" thành "W1–W24 và W28") và `evol.jsonl`; mục Hooks nêu `evol-remind.mjs` (Stop nhắc một lần mỗi phiên, không chặn, dấu phiên ở `os.tmpdir()`); mục Commands/Architecture nêu `evol.mjs`, `references/self-review.md`; không sửa vùng managed block.
- [ ] **Step 2:** Đọc số thật rồi bump: `core/.manifest.json` lên minor kế (`1.38.5` → `1.39.0` nếu chưa đổi), `workflows/.manifest.json` lên minor kế (`3.20.0` → `3.21.0`); chạy `npm run build`, rồi `node cli/lib/versions.mjs --lock`.
- [ ] **Step 3:** Chạy `npm test` trên clone sạch của nhánh nếu `.claude/aip-gate.json` cục bộ làm đỏ ca `P4e AC1.3` như baseline (mô tả ở `design.md`, mục Rủi ro); ghi số pass/fail và exit code vào báo cáo. Kỳ vọng thoát 0.
- [ ] **Step 4 (đối chiếu khẳng định với code):** liệt kê tên file, mã cảnh báo, tên hook và lệnh trong phần `CLAUDE.md` vừa sửa; grep đối chiếu với code; ghi bảng `khẳng định → file:line → khớp|lệch`; sửa dòng `lệch`.
- [ ] **Step 5:** Commit qua `git-workflow`: `chore(release): bump core and workflows for evolution loop part 01`.
