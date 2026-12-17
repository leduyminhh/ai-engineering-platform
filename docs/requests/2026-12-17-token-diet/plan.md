# Token Diet Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Giảm token của chính aip theo `requirement.md` (hạng mục 1–5 và 7): handoff tự động, chữ nạp sẵn, thân skill, guard `model` của `Agent`, công cụ đo, Sonnet mặc định.
**Architecture:** Plan gốc chỉ là phần nền (gộp `master`, ghi số đo nền); công việc nằm ở sáu part trong `parts/` theo `## Bảng part` của `design.md`.
**Tech Stack:** Node.js 20+ ESM không dependency; test là module `test/contract/*.mjs`, `test/content/*.mjs` (chạy qua `node test/validate.mjs`) và `test/*.test.mjs`.
**Spec:** design.md
**Kiểm thử:** TDD
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `docs/requests/2026-12-17-token-diet/research/baseline.md` | Số đo nền chạy lại sau khi gộp `master`, đối chiếu với bảng "Số đo nền" của design | Task 1 |

## Global Constraints
- Khoá routing `test/routing/rank1.lock.json`: positive 83, negative 95; không hạ, không nới. Số đo hiện tại 196/234 và 160/168 (negative không còn biên).
- Mô tả skill ≤ 1024 ký tự, giữ cụm `Không dùng khi … → <id>`. Σ `description` của 55 skill xuất bản ≤ 18.500 ký tự (nền 21.967).
- `CLAUDE.md` repo ≤ 8.000 ký tự (nền 24.078). `SKILL.md` đã build ≤ 12.000 ký tự, trừ file trong `test/skill-size.lock.json` (trần = cỡ hiện tại, chỉ hạ). Mỗi file chia từ `task-loop.md` ≤ 24.000 ký tự (nền 42.156).
- Baseline `core/agents/AGENTS.template.md` ≤ 11.500 ký tự và ≤ 165 dòng; tổ hợp với mỗi `CLAUDE.md` template ≤ 13.500 ký tự và ≤ 200 dòng; không nới. Chỉ hàng `Root orchestration session` của bảng tầng model được đổi; `AGENTS.md` bằng template từng byte.
- Handoff: `handoffAutoTokens` mặc định 250.000; đọc ≤ 512 KiB cuối transcript; PostToolUse đọc transcript tối đa một lần mỗi 30 giây mỗi phiên; bản nháp ≤ 3.000 ký tự, không chứa chữ từ transcript; hook không bao giờ `decision: block`.
- Guard `Agent`: `agentModelGuard` ∈ `once` (mặc định) | `deny` | `off`; không bao giờ `permissionDecision: ask`; dấu phiên ở `os.tmpdir()`, cờ `wx`.
- Hook: zero-dependency, fail-open, chỉ ghi vào `.aip/` (đã `.gitignore`) và `os.tmpdir()`, không ghi vào cây làm việc; test hook trên cây git sạch.
- Đổi pin test nào phải ghi dòng vào bảng pin của `design.md` trước khi đổi.
- Không đụng `core/hooks/scripts/guard-bash.mjs`, `core/permissions/policy.json`, `cli/lib/permissions.mjs`, `cli/lib/mode.mjs`, `cli/lib/permissions-cli.mjs`.
- Bump version và `node cli/lib/versions.mjs --lock` chỉ ở part `06-release`; các part khác không sửa `.manifest.json`, `plugins/_versions.lock.json`, `CHANGELOG.md`, `docs/specs/**`.
- Commit qua skill `core:git-workflow` (`git commit -F`, header tiếng Anh `type(scope): summary`, body tiếng Việt có dấu), không `Co-Authored-By`, không push. Một lệnh Bash mỗi lần gọi.
- Số đo trước/sau ghi bằng số, kèm lệnh; số suy ra token gắn `[Inference]`.

## Review Focus
- Routing negative không còn biên: một lần rút mô tả có thể kéo một prompt negative qua ngưỡng. Phủ bởi: mỗi task trong `parts/02-static-text` chạy `node scripts/routing-score.mjs` và so với 196/234, 160/168.
- Hook ghi file ngoài ý muốn: `git status --porcelain` của cây làm việc phải rỗng sau khi hook chạy. Phủ bởi: test hook ở `parts/01-hooks` Task 3 (cây git tạm sạch).
- Pin `task-loop.md`/`plan-execution` mất sau khi chia file. Phủ bởi: `grep -rn 'task-loop' test` và `node test/validate.mjs --only 81-references` ở `parts/03-skill-bodies` Task 7.
- Baseline vượt trần 11.500 ký tự khi đổi hàng Root orchestration. Phủ bởi: `node test/validate.mjs --only 30-templates` ở `parts/05-default-model` Task 2.

### Task 1: Gộp master và ghi số đo nền
**Kind:** DOCS
**TDD:** không — chỉ ghi số đo, không có hành vi mới
**Phủ AC:** AC6.4
**Ước lượng:** 15'
**Files:**
- Create: `docs/requests/2026-12-17-token-diet/research/baseline.md`
- Test: `core/skills/artifact-templates/scripts/check-request.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `baseline.md` (bảng đại lượng, lệnh đo, số nền sau khi gộp `master`)

- [ ] **Step 1:** `git -C . log --oneline -1 master` và `git merge-base HEAD master`; `master` đã tiến so với `83aaa061` thì gộp bằng `git merge master` (commit merge qua `core:git-workflow`, `-F`, header `chore(merge): …`). Kết quả mong đợi: nhánh chứa đầu `master`, không conflict ở các file giao với phiên `perm-standard` (`cli/index.mjs`, `cli/lib/args.mjs`, `cli/lib/init.mjs`, `CHANGELOG.md`, `docs/aip-gate.md`); có conflict thì dừng, báo người dùng.
- [ ] **Step 2:** `npm run build`, rồi chạy lại các lệnh đo của bảng "Số đo nền" trong `design.md`: `node scripts/routing-score.mjs`, đếm `description` của skill xuất bản, đếm ký tự `CLAUDE.md` và `AGENTS.md`, đếm ký tự `SKILL.md` đã build, đếm ký tự `task-loop.md`. Kết quả mong đợi: số trùng bảng nền hoặc lệch có giải thích (gộp `master` đổi nội dung).
- [ ] **Step 3:** Ghi `baseline.md`: bảng `đại lượng → số nền → lệnh → số đo lại`, kèm commit `HEAD`. Đối chiếu khẳng định với code: bảng `khẳng định → file:line → khớp|lệch` cho từng số trong `baseline.md`; dòng `lệch` thì sửa `baseline.md` cho đúng số đo hoặc gắn `[Unverified]`.
- [ ] **Step 4:** `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-17-token-diet` không có cảnh báo mới ngoài W9/W11 đã biết. Commit `docs(requests): record token-diet baseline` qua `core:git-workflow`.
