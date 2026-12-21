# Ba cách thực thi plan thống nhất Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Thẻ Cách thực thi có "Chạy theo part" ở desktop và CLI; "Subagent + review từng task, song song" do session gốc lái; Phiên riêng chỉ ở phiên gốc có công cụ mở phiên.
**Architecture:** Chỉ sửa tài liệu của `plan-execution` và pin. Giao thức mới là một mục riêng trong `task-loop-parts.md` để chữ của nhánh `session` và chế độ điều phối giữ nguyên.
**Tech Stack:** Markdown, pin `.pin.mjs` (Node ESM, hàm `run({ ok, ctx })`), `npm test`.
**Spec:** design.md
**Kiểm thử:** TDD
**Requirement:** requirement.md

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `test/content/69-cli-part-subagent-review.pin.mjs` | Pin mới khoá chữ AC1.1–AC4.2 | Task 1, Task 2, Task 3 |
| `test/content/48-ask-execution-mode.pin.mjs` | Đổi các khẳng định cũ về hai thẻ sang chữ mới | Task 1, Task 2 |
| `core/skills/plan-execution/SKILL.md` | Dòng chuẩn bị nói các cách chạy | Task 1 |
| `core/skills/plan-execution/references/startup-details.md` | Thẻ Cách thực thi: lựa chọn "Chạy theo part", ledger, lưu gợi ý | Task 1 |
| `core/skills/plan-execution/references/ask-user.md` | Hàng "Cách thực thi" (Task 1) và hàng "Cách chạy part" (Task 2) | Task 1, Task 2 |
| `core/skills/plan-execution/references/task-loop-parts.md` | Bước 3 và câu nhận biết CLI (Task 2); mục giao thức song song có review, bước 8 (Task 3) | Task 2, Task 3 |
| `core/skills/plan-execution/references/task-loop.md` | Câu "part chạy Subagent không đổi" ở "Cỡ task và review từng task" | Task 3 |
| `core/skills/plan-execution/references/task-size.md` | Cùng câu, dòng phạm vi | Task 3 |
| `core/.manifest.json`, `plugins/_versions.lock.json` | Bump `core` 1.55.3 → 1.56.0 và lock | Task 4 |
| `docs/specs/workflows/spec.md` | R14, R23 và bảng Lịch sử | Task 4 |

Không sửa: `orchestrator.md`, `inline.md`, `dispatch.mjs`, `autonomy.mjs`, hook, `check-partition.mjs` (AC5.1).

## Global Constraints

- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF; mỗi câu hỏi tối đa 4 lựa chọn.
- Nhãn nguyên văn: `Subagent + review từng task`, `Inline`, `Chạy theo part`, `Subagent + review từng task, song song`, `Phiên riêng`, `Tuần tự trong session gốc`, `Điều phối part`.
- Điều kiện nhận biết CLI nguyên văn: phiên gốc không có `mcp__ccd_session__start_session` (kể cả công cụ hoãn lấy qua `ToolSearch`); `ToolSearch` không dùng được hoặc mơ hồ thì coi là CLI.
- Trần song song: 3 part có việc nền cùng lúc.
- Ledger ghi `Ruling: cách chạy part`; `Ruling: cách chạy session` cũ đọc như `part`.
- Không đổi tập giá trị `partRunner`, `planRunner`, cột `Chạy`; ở CLI không chạy `autonomy.mjs --set partRunner=…`; "Chạy theo part" không có `--set`.
- Baseline: chạy `npm test` một lần trên nhánh trước Task 1 và ghi các ca đỏ có sẵn (nếu có) vào ledger `root/` bằng một dòng `Ruling:`; AC6.4 so với baseline này.
- Giữ nguyên chữ đang được pin: `orchestrator-session*.pin.mjs`, `orchestrator-wiring.pin.mjs` (gồm `open_now`, `park_until`, `SendMessage`, `thư mục cần trust` ở hàng "Cách thực thi").

## Review Focus

- Chữ còn sót "Phiên riêng mỗi part" hoặc "Cách chạy part" mâu thuẫn với thẻ mới: grep toàn `core/` ở Task 2 step 5 và Task 4 step 3.
- Câu "part chạy Subagent không đổi vì bỏ review" còn ở đâu đó ngoài hai file đã sửa: grep ở Task 3 step 4.
- Pin cũ bị sửa mất khả năng bắt lỗi: mỗi khẳng định đổi ở `48-ask-execution-mode.pin.mjs` có khẳng định chữ mới tương ứng (Task 1 step 3, Task 2 step 4).
- Ca không có nhóm Song song (part ngoài nhóm): Task 3 step 3 ghi cách xử lý, pin Task 3 khoá câu đó.
- Mâu thuẫn giữa dòng thêm và dòng gốc của nhánh `session` (AC5.1): Task 2 step 2 chỉ thêm câu, Task 4 chạy lại các pin điều phối.

### Task 1: Thẻ Cách thực thi có "Chạy theo part"
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC1.1, AC1.2, AC1.3
**Files:**
- Create: `test/content/69-cli-part-subagent-review.pin.mjs`
- Modify: `core/skills/plan-execution/references/startup-details.md`
- Modify: `core/skills/plan-execution/SKILL.md`
- Modify: `core/skills/plan-execution/references/ask-user.md`
- Test: `test/content/48-ask-execution-mode.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: lựa chọn `Chạy theo part` của thẻ Cách thực thi và giá trị ledger `cách chạy part`, Task 2 và Task 3 dựa vào

- [ ] **Step 1:** Tạo pin mới (mẫu `orchestrator-session-docs.pin.mjs`: `export default async function run({ ok, ctx })`, đọc file qua `ctx.REPO_ROOT`). Thêm các khẳng định AC1.1–AC1.3: (a) `startup-details.md` và hàng `| Cách thực thi |` của `ask-user.md` đều chứa `Chạy theo part`, không còn chuỗi `Phiên riêng mỗi part`, vẫn chứa `Điều phối part` và `thư mục cần trust`; (b) `startup-details.md` nói "Chạy theo part" chỉ hiện khi có `## Bảng part`, đứng sau hai lựa chọn gốc và không có `--set`; (c) nêu `Ruling: cách chạy part` và `cách chạy session` cũ đọc như `part`. Chạy `node test/validate.mjs --only cli-part-subagent-review`, kết quả mong đợi: đỏ.
- [ ] **Step 2:** Sửa `startup-details.md`: dòng "Request chia part có part không thuộc nhóm Song song: thẻ thêm lựa chọn "Phiên riêng mỗi part"…" thành đoạn nêu lựa chọn thứ ba "Chạy theo part" (request có `## Bảng part`), nó mở thẻ Cách chạy part theo `task-loop-parts.md` bước 3; ở (b)/(c) mẫu ledger `<subagent|inline|part>`, câu `session` cũ đọc như `part`, bỏ `--set partRunner=session` khỏi câu lưu gợi ý (chỉ `--set planRunner`); dòng cuối "`session` chạy mỗi part tuần tự…" thành `part` chạy theo `task-loop-parts.md`.
- [ ] **Step 3:** Sửa `SKILL.md` dòng chuẩn bị tương ứng (từ "`session` chạy mỗi part tuần tự trong một phiên riêng" sang "`part` (Chạy theo part) đọc `references/task-loop-parts.md`"). Sửa hàng `| Cách thực thi |` của `ask-user.md`: thay "request chia part có part ngoài nhóm Song song thêm Phiên riêng mỗi part (đứng đầu khi `partRunner: session`)" bằng "request có `## Bảng part` thêm Chạy theo part (đứng sau hai lựa chọn gốc, không lưu gợi ý)", sửa vế "lựa chọn mở phiên riêng (Phiên riêng mỗi part, Điều phối part với `session`)" cho còn đúng; giữ `Điều phối part`, `thư mục cần trust`, vế `planRunner`. Sửa `48-ask-execution-mode.pin.mjs` dòng khoá "Phiên riêng mỗi part" (khẳng định cho nhóm Song song ngoài nhóm, hiện ở các dòng 157–159) thành khẳng định `Chạy theo part` có ở `SKILL.md`/`startup-details.md`/`ask-user.md`, `use_worktree: false` vẫn có ở `task-loop-parts.md`.
- [ ] **Step 4:** Chạy `node test/validate.mjs --only cli-part-subagent-review`, `node test/validate.mjs --only ask-execution-mode` và `node test/validate.mjs --only orchestrator-session`; kết quả mong đợi: xanh. Commit qua skill `core:git-workflow`.

### Task 2: Thẻ Cách chạy part và nhận biết CLI
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC2.1, AC2.2, AC2.3, AC4.1, AC4.2
**Files:**
- Modify: `core/skills/plan-execution/references/task-loop-parts.md`
- Modify: `core/skills/plan-execution/references/ask-user.md`
- Test: `test/content/69-cli-part-subagent-review.pin.mjs`
- Test: `test/content/48-ask-execution-mode.pin.mjs`

**Interfaces:**
- Consumes: lựa chọn `Chạy theo part` (Task 1)
- Produces: định nghĩa CLI và hai thẻ `Cách chạy part` (desktop: ba lựa chọn; CLI: hai), Task 3 dựa vào

- [ ] **Step 1:** Thêm vào pin mới các khẳng định AC2.1–AC2.3, AC4.1, AC4.2 trên `taskLoopText()` (ghép `task-loop*.md`) và hàng `| Cách chạy part |`: bước 3 nêu thẻ chỉ hỏi khi đã chọn "Chạy theo part"; có định nghĩa CLI (`mcp__ccd_session__start_session`, `ToolSearch`, "mơ hồ thì coi là CLI"); hàng ask-user có hai biến thể (có công cụ mở phiên: `Subagent + review từng task, song song` / `Phiên riêng` / `Tuần tự trong session gốc`; CLI: bỏ `Phiên riêng`); nêu ở CLI `session` đọc như `subagent` và không chạy `--set partRunner`. Chạy `node test/validate.mjs --only cli-part-subagent-review`; mong đợi: đỏ ở các khẳng định mới.
- [ ] **Step 2:** Sửa `task-loop-parts.md` bước 3: thêm một câu mở đầu trỏ tới mục "Phiên riêng chỉ khi có công cụ mở phiên và CLI" (viết ngay dưới bước 3 hay ở cuối bước, builder chọn), nêu thẻ chỉ hỏi sau khi người dùng chọn "Chạy theo part"; thêm đoạn định nghĩa CLI, ánh xạ `session` → `subagent` (`partRunner`, cột `Chạy`, `Ruling: cách chạy session`), không in khối bàn giao dán tay, không `--set partRunner` ở CLI. Chỉ thêm câu; không sửa chữ của ba lựa chọn, khối bàn giao hay đoạn `use_worktree: false`.
- [ ] **Step 3:** Part ngoài nhóm Song song: thêm một câu nêu part ngoài nhóm chạy theo câu trả lời của thẻ Cách chạy part, hỏi một lần cho cả request khi không có nhóm Song song nào (`subagent` khi đó nghĩa là chạy lần lượt cùng giao thức, trần 1 part). Sửa các dòng bước 3/8 và hai chỗ khác còn nhắc "Phiên riêng mỗi part" thành "Phiên riêng cho part tuần tự" (cùng nghĩa, bỏ nhãn đã bỏ khỏi thẻ Cách thực thi).
- [ ] **Step 4:** Sửa hàng `| Cách chạy part |` của `ask-user.md` thành hai biến thể như Step 1, giữ vế `Phiên riêng thì thẻ nêu thư mục cần trust…` cho biến thể có công cụ mở phiên. Sửa các khẳng định cũ ở `48-ask-execution-mode.pin.mjs` (dòng 149–163: ba lựa chọn, `--set partRunner=`, hàng `Cách thực thi`/`Cách chạy part`) thành chữ mới tương đương, mỗi khẳng định đổi nêu ID trong thông điệp.
- [ ] **Step 5:** `grep -rn "Phiên riêng mỗi part" core/ test/` không còn dòng nào ngoài pin khẳng định "không còn". Chạy `node test/validate.mjs --only cli-part-subagent-review`, `--only ask-execution-mode`, `--only orchestrator`, `--only request-parts`, `--only autonomy-gates`; mong đợi: xanh. Commit qua `core:git-workflow`.

### Task 3: Giao thức song song có review, cỡ task, chờ nền
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC3.1, AC3.2, AC3.3, AC3.4, AC3.5
**Files:**
- Modify: `core/skills/plan-execution/references/task-loop-parts.md`
- Modify: `core/skills/plan-execution/references/task-loop.md`
- Modify: `core/skills/plan-execution/references/task-size.md`
- Test: `test/content/69-cli-part-subagent-review.pin.mjs`

**Interfaces:**
- Consumes: định nghĩa CLI và thẻ Cách chạy part (Task 2)
- Produces: mục `Subagent + review song song` ở `task-loop-parts.md` (chỉ ghi nhãn trong tài liệu, không có hàm)

- [ ] **Step 1:** Thêm vào pin mới khẳng định AC3.1–AC3.5: mục nêu worktree `.claude/worktrees/<slug>-p<nn>`, nhánh `worktree-<slug>-p<nn>`, chuỗi brief → implementer nền → review package → reviewer nền → sửa tối đa 3 vòng → commit qua `core:git-workflow` → ledger part, không giao cả part cho một subagent; trần 3 part; đọc ledger từng part và `dispatch.mjs status` khi được đánh thức, không nhắn "đang chờ"; merge theo bước 7 mỗi lần một part; câu cấm kết thúc lượt chờ subagent nền có ngoại lệ cho nhóm Song song; `task-loop.md` và `task-size.md` không còn cụm "part chạy Subagent (`partRunner: subagent`) không đổi vì vốn đã bỏ review từng task" mà nêu chỉ đúng ở chế độ điều phối hoặc `inline`. Chạy pin, mong đợi: đỏ.
- [ ] **Step 2:** Sửa `task-loop-parts.md` bước 3, nhánh `subagent`: thêm mục riêng "Subagent + review song song" (đặt sau bước 3 hoặc cuối mục "Chế độ part", không sửa bước 6, 7, 8 hiện có) với giao thức của design.md mục "Thiết kế" 3: bước 5 hiện có, vòng task từng part, ngoại lệ chờ nền, workspace `.aip/` theo plan của part, Part: complete rồi bước 7, trần 3. Câu "giao cho một subagent chạy nền (`general-purpose`…)… Không có review từng task" của nhánh cũ chỉ còn áp cho chế độ điều phối: sửa thành trỏ tới mục mới, giữ `Subagent part` của `inline.md` nguyên.
- [ ] **Step 3:** Sửa câu cấm "không kết thúc lượt chỉ để chờ subagent nền" ở bước 3 thêm ngoại lệ nhóm Song song. Part ngoài nhóm Song song chạy cùng giao thức, trần 1, như Task 2 step 3.
- [ ] **Step 4:** Sửa `task-loop.md` (đoạn "Cỡ task và review từng task") và `task-size.md` (dòng "Phạm vi"): bỏ "part chạy Subagent (`partRunner: subagent`) không đổi vì vốn đã bỏ review từng task", ghi cỡ Nhỏ, sàn review và gom task nhỏ áp cho part `subagent` có review; chế độ `inline` và part của chế độ điều phối giữ nguyên. Grep: `grep -rn "part chạy Subagent" core/skills/plan-execution` chỉ còn chỗ đã sửa đúng nghĩa.
- [ ] **Step 5:** Chạy pin mới, `--only ask-execution-mode`, `--only orchestrator`, `--only request-parts`, `--only task-size` (nếu có pin tên đó; không thì `node test/validate.mjs` toàn bộ nhóm content), mong đợi: xanh. Commit qua `core:git-workflow`.

### Task 4: Bump, lock, kiểm không đổi và full suite
**Kind:** TOOLING
**TDD:** không — chỉ bump phiên bản và chạy suite; các thay đổi hành vi đã có pin ở Task 1–3
**Ước lượng:** 15'
**Phủ AC:** AC5.1, AC6.1, AC6.2, AC6.3, AC6.4, AC6.5
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Modify: `docs/specs/workflows/spec.md`
- Test: `test/content/69-cli-part-subagent-review.pin.mjs`

**Interfaces:**
- Consumes: pin và tài liệu của Task 1–3
- Produces: không có

- [ ] **Step 0:** AC5.1 (khẳng định bằng pin): thêm vào pin mới khẳng định `orchestrator.md` vẫn chứa `open_now`, `park_until`, `start_session`, `SendMessage` và `inline.md` vẫn có mục `## Subagent part`; chạy pin, mong đợi: xanh (không phải test đỏ trước vì Task 1–3 không sửa hai file đó).
- [ ] **Step 1:** Bump `core/.manifest.json` từ `1.55.3` lên `1.56.0` (một lần cho cả nhánh). `npm run build`, rồi `node cli/lib/versions.mjs --lock`; mong đợi: lock khớp build (nếu build chặn vì `build/` là nguồn plugin đang cài, đặt `AIP_ALLOW_INSTALLED_BUILD=1` theo CLAUDE.md).
- [ ] **Step 2:** AC5.1: `git diff master --name-only` không chứa `orchestrator.md`, `inline.md`, `dispatch.mjs`, `autonomy.mjs`, `core/hooks/`, `check-partition.mjs`; chạy `node test/validate.mjs --only orchestrator`; mong đợi: xanh.
- [ ] **Step 3:** AC6.1: pin mới đã đỏ trước khi sửa tài liệu ở Task 1–3 (có trong lịch sử ledger các step 1) và xanh bây giờ. Grep chuỗi cũ còn sót ở tài liệu người dùng (`README.md`, `README_VI.md`, `docs/architecture.md`, `workflows/feature/WORKFLOW.md`): `grep -rn "Phiên riêng mỗi part" .` ngoài `docs/requests/` và `build/`; thấy thì sửa trong cùng commit.
- [ ] **Step 4:** AC6.5: sửa `docs/specs/workflows/spec.md`: R14 (thẻ Cách chạy part: `subagent` có review từng task, Phiên riêng chỉ khi có công cụ mở phiên) và R23 (thẻ Cách thực thi có `Chạy theo part`, bỏ Phiên riêng mỗi part), thêm dòng bảng Lịch sử `| 2026-12-21 | [2026-12-21-cli-part-session](../../requests/2026-12-21-cli-part-session/design.md) | workflows/R14 | đổi |` và dòng tương tự cho `workflows/R23`. Chạy `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-21-cli-part-session/`; mong đợi: không còn W11.
- [ ] **Step 5:** AC6.4: chạy `npm test` toàn bộ trên nhánh, so với baseline đo trước Task 1; nêu từng ca đỏ không thuộc request (nếu có), không sửa ca ngoài phạm vi. Commit bump, lock và spec sống qua `core:git-workflow`.
