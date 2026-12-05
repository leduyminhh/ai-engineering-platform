# Part 03 — Áp nhóm audit đã duyệt Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** áp lên nội dung projected 55 hunk của 15 nhóm audit đã được người dùng duyệt ở G2 (51 hunk của `N1`–`N13` và 4 hunk của `B1`–`B2`), bump version đúng plugin/core, khoá versions, `npm test` và routing không tụt.
**Architecture:** mỗi hunk là một khối `diff` trong `docs/requests/2026-12-04-aip-standardize/audit-report.md` (mục `## Diff đề xuất`, id `H01`–`H55`), neo bằng chuỗi dòng `-`; implementer tìm đúng chuỗi đó (phải khớp đúng một lần) rồi thay bằng chuỗi `+`. Mỗi nhóm một commit, thân commit ghi id nhóm.
**Tech Stack:** Markdown; `node test/validate.mjs --only <contract>`, `node cli/build.mjs`, `node cli/lib/versions.mjs --lock`.
**Spec:** design.md
**Requirement:** requirement.md

## Nhóm đã duyệt
Người dùng duyệt ở G2 (2026-12-04, trên thẻ trong phiên điều phối): `N1`, `N2`, `N3`, `N4`, `N5`, `N6`, `N7`, `N8`, `N9`, `N10`, `N11`, `N12`, `N13` và `B1`, `B2` (B1, B2 áp sau khi kiểm lại Evidence trên master mới). Không có nhóm nào khác được áp. `F14` và `F17` (năm skill bảo dừng duyệt diff trước mỗi commit) được ghi nhận, để request riêng: không sửa các câu đó.

| Nhóm | Hunk | Task |
|---|---|---|
| N10 | H01–H02 | Task 1 |
| N11 | H03–H04 | Task 1 |
| N1 | H05–H07 | Task 2 |
| N5 | H08–H15, H17 | Task 2 (H08–H11, H17), Task 3 (H12–H15) |
| N9 | H16 | Task 3 |
| N2 | H18–H23 | Task 4 (H18–H20), Task 5 (H21–H23) |
| N6 | H24–H28 | Task 4 (H24–H26), Task 5 (H27–H28) |
| N3 | H29–H32 | Task 6 |
| N7 | H35–H37 | Task 6 |
| N12 | H40 | Task 7 |
| N13 | H55 | Task 7 |
| B1 | H33–H34 | Task 7 |
| B2 | H38–H39 | Task 7 |
| N4 | H41–H46 | Task 8 (H41–H44), Task 9 (H45–H46) |
| N8 | H47–H54 | Task 8 (H47–H50), Task 9 (H51–H54) |

H25 (`engineering-diagram`) thuộc N6 và nằm ở Task 4.

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `core/agents/AGENTS.template.md`, `AGENTS.md` | baseline: bỏ con trỏ catalog, sửa câu review từng task (byte-identical, ≤ 200 dòng) | Task 1 |
| `plugins/ops/skills/ops-deploy-release/SKILL.md`, `ops-incident-troubleshooting/SKILL.md`, `ops-observability/SKILL.md` | bỏ nhãn BẮT BUỘC và câu phủ định chuỗi bắt buộc | Task 2 |
| `core/skills/git-workflow/SKILL.md`, `core/skills/artifact-templates/SKILL.md` | bỏ câu phủ định chuỗi bắt buộc, bỏ chữ "mới:" | Task 2 |
| `plugins/data/skills/data-olap-init/SKILL.md`, `data-oltp-init/SKILL.md`, `data-olap-implement/SKILL.md`, `data-oltp-implement/SKILL.md` | bỏ câu phủ định chuỗi bắt buộc | Task 3 |
| `core/skills/brainstorming/SKILL.md` | bỏ khẳng định "đã kiểm" | Task 3 |
| `plugins/engineering/skills/engineering-adr/SKILL.md`, `engineering-convention-enforce/SKILL.md`, `engineering-quality-gate/SKILL.md`, `engineering-diagram/SKILL.md` | N2 và N6 | Task 4 |
| `plugins/engineering/skills/engineering-release-notes/SKILL.md`, `engineering-spec-writing/SKILL.md`, `engineering-task-breakdown/SKILL.md` | N2 và N6 | Task 5 |
| `plugins/backend/skills/backend-api-contract/SKILL.md`, `backend-refactor/SKILL.md`, `backend-testing/SKILL.md`, `backend-migrate-vault-consul/SKILL.md`, `backend-init/SKILL.md` | N3 và N7 | Task 6 |
| `plugins/backend/skills/backend-migrate-architecture/SKILL.md`, `backend-code-review/SKILL.md`, `backend-implement/SKILL.md`, `plugins/backend/agents/backend-implementer.md` | N12, N13, B1, B2 | Task 7 |
| `plugins/frontend/skills/frontend-code-review/SKILL.md`, `frontend-data-integration/SKILL.md`, `frontend-e2e-testing/SKILL.md`, `frontend-implement/SKILL.md` | N4 và N8 | Task 8 |
| `plugins/frontend/skills/frontend-refactor/SKILL.md`, `frontend-testing/SKILL.md`, `frontend-migrate-architecture/SKILL.md`, `frontend-init/SKILL.md` | N4 và N8 | Task 9 |
| `core/.manifest.json`, `plugins/ops/.manifest.json`, `plugins/data/.manifest.json`, `plugins/engineering/.manifest.json`, `plugins/backend/.manifest.json`, `plugins/frontend/.manifest.json`, `plugins/_versions.lock.json` | bump version đúng đơn vị bị sửa và khoá versions | Task 10 |

## Global Constraints
- Chỉ áp hunk của nhóm đã duyệt ở mục "Nhóm đã duyệt" (15 nhóm, 55 hunk); không sửa dòng ngoài hunk; không áp finding `flag` (F14, F17, F19–F31).
- Mỗi hunk áp bằng cách tìm chuỗi dòng `-` trong file (phải khớp đúng một lần) rồi thay bằng chuỗi `+` của `audit-report.md`; không neo bằng số dòng. Chuỗi không khớp đúng một lần (file đã đổi) thì dừng task `blocked`, không đoán thay thế; hunk chưa áp thì nhóm chưa xong.
- Mỗi nhóm một commit (một task có nhiều nhóm thì nhiều commit); thân commit ghi id nhóm (`N<k>`/`B<k>`) và id hunk đã áp. Header `type(scope): summary` tiếng Anh, thân tiếng Việt có dấu, không `Co-authored-by`.
- `core/agents/AGENTS.template.md` ≤ 200 dòng và `AGENTS.md` byte-identical với nó (`cmp` không báo khác biệt); H01–H04 chỉ làm file ngắn đi hoặc giữ số dòng. Contract `30-templates` xanh.
- Không sửa `description` của skill; không đổi tiêu đề `## Quy trình`/`## Ranh giới an toàn`; không xoá dòng thuộc keep list (ranh giới an toàn, bước kiểm cụ thể, ràng buộc có lý do). Không sửa câu "dừng duyệt diff trước mỗi commit" (F14, F17).
- Không ghi model ID, giá, tham số API: số khớp `claude-[a-z]+-[0-9.]+` và `budget_tokens|per (million|MTok)` ở `plugins/`, `core/`, `workflows/` vẫn bằng 0 (`calc: 0 + 0 = 0`).
- Bump `.manifest.json` của đúng đơn vị bị sửa (core, ops, data, engineering, backend, frontend) và chạy `node cli/lib/versions.mjs --lock` sau `npm run build`; không chạy `node scripts/routing-score.mjs --lock` (ngưỡng 76/95 giữ nguyên).
- Văn bản tiếng Việt có dấu, giữ nguyên giọng của file đang sửa. Chú thích code: không thêm.

## Review Focus
- Commit chứa hunk của nhóm khác hoặc thiếu id nhóm: reviewer mỗi task đối chiếu `git show --stat` và thân commit với bảng "Nhóm đã duyệt" (AC2.2).
- Hunk trượt khỏi chuỗi Evidence hoặc làm mất câu có lý do (keep list): reviewer mở từng hunk, so `git diff` với khối `diff` của `audit-report.md` (AC1.6).
- Hai file AGENTS lệch nhau hoặc vượt 200 dòng: Task 1, `cmp` và contract `30-templates`.
- Test ghim chuỗi vừa sửa (ví dụ cụm "Nạp context", "BẮT BUỘC", "pipeline bắt buộc"): mỗi task Grep `test/` rồi chạy contract liên quan trước commit; Task 10 chạy toàn bộ `npm test`.
- B1, B2: Evidence trên `backend-code-review` và `backend-implement` đã đổi vì request 1 merge (mỗi file thêm một dòng): Task 7, kiểm khớp đúng một lần trước khi áp.

### Task 1: Áp N10 và N11 lên hai file AGENTS
**Kind:** TOOLING
**TDD:** không — chỉ áp hunk văn bản đã duyệt lên baseline; hồi quy là contract `30-templates` có sẵn
**Ước lượng:** 20'
**Phủ AC:** AC2.2, AC2.3, AC1.6
**Files:**
- Modify: `core/agents/AGENTS.template.md`
- Modify: `AGENTS.md`
- Test: `test/contract/30-templates.contract.mjs`

**Interfaces:**
- Consumes: hunk `H01`–`H04` trong `audit-report.md`
- Produces: `AGENTS.template.md` và `AGENTS.md` đã áp N10, N11, byte-identical

- [ ] **Step 1:** Grep `test/` tìm chuỗi `catalog path is` và `a review per task`: mong đợi không có test ghim hai chuỗi này (audit F1 yêu cầu kiểm trước khi áp).
- [ ] **Step 2:** Áp `H01` và `H02` (N10: xoá dòng trống và hai dòng con trỏ catalog) vào cả hai file; chạy `node test/validate.mjs --only 30-templates`. Mong đợi: xanh. Commit nhóm N10.
- [ ] **Step 3:** Áp `H03` và `H04` (N11) vào cả hai file; chạy lại contract `30-templates`, `cmp AGENTS.md core/agents/AGENTS.template.md` (không báo khác biệt) và `wc -l` (≤ 200). Commit nhóm N11.

### Task 2: Áp N1 (ops) và phần ops, git-workflow, artifact-templates của N5
**Kind:** DOCS
**TDD:** không — chỉ nội dung Markdown projected; hồi quy là các contract frontmatter, routing, conventions
**Ước lượng:** 25'
**Phủ AC:** AC2.2, AC1.6
**Files:**
- Modify: `plugins/ops/skills/ops-deploy-release/SKILL.md`
- Modify: `plugins/ops/skills/ops-incident-troubleshooting/SKILL.md`
- Modify: `plugins/ops/skills/ops-observability/SKILL.md`
- Modify: `core/skills/git-workflow/SKILL.md`
- Modify: `core/skills/artifact-templates/SKILL.md`
- Test: `test/contract/40-conventions.contract.mjs`

**Interfaces:**
- Consumes: hunk `H05`–`H07` (N1), `H08`–`H11` và `H17` (N5) trong `audit-report.md`
- Produces: năm file SKILL.md đã áp hunk

- [ ] **Step 1:** Grep `test/` và `cli/` tìm các chuỗi `Nạp context`, `chuỗi pipeline bắt buộc`, `mới:` ở vùng liên quan: mong đợi không test nào ghim chuỗi vừa nêu ở các file này.
- [ ] **Step 2:** Áp `H05`–`H07` (N1), chạy `node test/validate.mjs --only 40-conventions`, commit nhóm N1 (ghi `N1`, `H05–H07`).
- [ ] **Step 3:** Áp `H08`–`H11` và `H17` (N5, phần ops, core), chạy lại contract `40-conventions` và `55-routing`, commit nhóm N5 (ghi `N5`, `H08–H11, H17`; `H12–H15` ở Task 3).
- [ ] **Step 4 (đối chiếu khẳng định với code):** liệt kê từng khẳng định kiểm được còn lại trong các đoạn vừa sửa (tên skill, lệnh, đường dẫn), đối chiếu bằng grep, ghi bảng `khẳng định → file:line → khớp|lệch`; dòng `lệch` thì dừng và báo.

### Task 3: Áp phần data của N5 và N9
**Kind:** DOCS
**TDD:** không — chỉ nội dung Markdown projected; hồi quy là contract frontmatter, routing, conventions
**Ước lượng:** 20'
**Phủ AC:** AC2.2, AC1.6
**Files:**
- Modify: `plugins/data/skills/data-olap-init/SKILL.md`
- Modify: `plugins/data/skills/data-oltp-init/SKILL.md`
- Modify: `plugins/data/skills/data-olap-implement/SKILL.md`
- Modify: `plugins/data/skills/data-oltp-implement/SKILL.md`
- Modify: `core/skills/brainstorming/SKILL.md`
- Test: `test/contract/40-conventions.contract.mjs`

**Interfaces:**
- Consumes: hunk `H12`–`H15` (N5), `H16` (N9) trong `audit-report.md`
- Produces: năm file SKILL.md đã áp hunk

- [ ] **Step 1:** Grep `test/` tìm `KHÔNG thuộc pipeline nào`, `KHÔNG nằm trong chuỗi bắt buộc`, `đã kiểm: bản build`: mong đợi không có khớp ghim.
- [ ] **Step 2:** Áp `H12`–`H15`, chạy `node test/validate.mjs --only 40-conventions`, commit nhóm N5 (ghi `N5`, `H12–H15`).
- [ ] **Step 3:** Áp `H16`, chạy lại contract `40-conventions` và `55-routing`, commit nhóm N9 (ghi `N9`, `H16`).
- [ ] **Step 4 (đối chiếu khẳng định với code):** liệt kê khẳng định kiểm được còn lại trong đoạn vừa sửa, đối chiếu bằng grep, ghi bảng `khẳng định → file:line → khớp|lệch`; `lệch` thì dừng và báo.

### Task 4: Áp N2 và N6 cho adr, convention-enforce, quality-gate, diagram
**Kind:** DOCS
**TDD:** không — chỉ nội dung Markdown projected; hồi quy là contract frontmatter, routing, conventions
**Ước lượng:** 25'
**Phủ AC:** AC2.2, AC1.6
**Files:**
- Modify: `plugins/engineering/skills/engineering-adr/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-convention-enforce/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-quality-gate/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-diagram/SKILL.md`
- Test: `test/contract/40-conventions.contract.mjs`

**Interfaces:**
- Consumes: hunk `H18`–`H20` (N2), `H24`–`H26` (N6) trong `audit-report.md`
- Produces: bốn file SKILL.md đã áp hunk

- [ ] **Step 1:** Grep `test/` tìm `Nạp context` và cụm câu phủ định chuỗi bắt buộc trong các hunk: mong đợi không ghim.
- [ ] **Step 2:** Áp `H18`–`H20`, chạy `node test/validate.mjs --only 40-conventions`, commit nhóm N2 (ghi `N2`, `H18–H20`; `H21–H23` ở Task 5).
- [ ] **Step 3:** Áp `H24`–`H26`, chạy lại contract `40-conventions` và `55-routing`, commit nhóm N6 (ghi `N6`, `H24–H26`; `H27–H28` ở Task 5).
- [ ] **Step 4 (đối chiếu khẳng định với code):** liệt kê khẳng định kiểm được còn lại trong các đoạn vừa sửa, đối chiếu bằng grep, ghi bảng `khẳng định → file:line → khớp|lệch`; `lệch` thì dừng và báo.

### Task 5: Áp N2 và N6 cho release-notes, spec-writing, task-breakdown
**Kind:** DOCS
**TDD:** không — chỉ nội dung Markdown projected; hồi quy là contract frontmatter, routing, conventions
**Ước lượng:** 20'
**Phủ AC:** AC2.2, AC1.6
**Files:**
- Modify: `plugins/engineering/skills/engineering-release-notes/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-spec-writing/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-task-breakdown/SKILL.md`
- Test: `test/contract/40-conventions.contract.mjs`

**Interfaces:**
- Consumes: hunk `H21`–`H23` (N2), `H27`–`H28` (N6) trong `audit-report.md`
- Produces: ba file SKILL.md đã áp hunk

- [ ] **Step 1:** Grep `test/` tìm `Nạp context` và cụm câu phủ định chuỗi bắt buộc trong các hunk: mong đợi không ghim.
- [ ] **Step 2:** Áp `H21`–`H23`, chạy `node test/validate.mjs --only 40-conventions`, commit nhóm N2 (ghi `N2`, `H21–H23`).
- [ ] **Step 3:** Áp `H27`–`H28`, chạy lại contract `40-conventions` và `55-routing`, commit nhóm N6 (ghi `N6`, `H27–H28`).
- [ ] **Step 4 (đối chiếu khẳng định với code):** liệt kê khẳng định kiểm được còn lại trong các đoạn vừa sửa, đối chiếu bằng grep, ghi bảng `khẳng định → file:line → khớp|lệch`; `lệch` thì dừng và báo.

### Task 6: Áp N3 và N7 cho năm skill backend
**Kind:** DOCS
**TDD:** không — chỉ nội dung Markdown projected; hồi quy là contract frontmatter, routing, conventions
**Ước lượng:** 25'
**Phủ AC:** AC2.2, AC1.6
**Files:**
- Modify: `plugins/backend/skills/backend-api-contract/SKILL.md`
- Modify: `plugins/backend/skills/backend-refactor/SKILL.md`
- Modify: `plugins/backend/skills/backend-testing/SKILL.md`
- Modify: `plugins/backend/skills/backend-migrate-vault-consul/SKILL.md`
- Modify: `plugins/backend/skills/backend-init/SKILL.md`
- Test: `test/contract/40-conventions.contract.mjs`

**Interfaces:**
- Consumes: hunk `H29`–`H32` (N3), `H35`–`H37` (N7) trong `audit-report.md`
- Produces: năm file SKILL.md đã áp hunk

- [ ] **Step 1:** Grep `test/` tìm `Nạp context` và cụm câu phủ định chuỗi bắt buộc trong các hunk: mong đợi không ghim.
- [ ] **Step 2:** Áp `H29`–`H32` (H32 gồm ba chỗ trong một hunk), chạy `node test/validate.mjs --only 40-conventions`, commit nhóm N3 (ghi `N3`, `H29–H32`).
- [ ] **Step 3:** Áp `H35`–`H37`, chạy lại contract `40-conventions` và `55-routing`, commit nhóm N7 (ghi `N7`, `H35–H37`). Không sửa các câu "dừng duyệt diff" của `backend-testing` (F14, F17).
- [ ] **Step 4 (đối chiếu khẳng định với code):** liệt kê khẳng định kiểm được còn lại trong các đoạn vừa sửa, đối chiếu bằng grep, ghi bảng `khẳng định → file:line → khớp|lệch`; `lệch` thì dừng và báo.

### Task 7: Áp N12, N13, B1 và B2
**Kind:** DOCS
**TDD:** không — chỉ nội dung Markdown projected; hồi quy là contract frontmatter, routing, conventions, agent
**Ước lượng:** 25'
**Phủ AC:** AC2.2, AC1.6, AC4.4
**Files:**
- Modify: `plugins/backend/skills/backend-migrate-architecture/SKILL.md`
- Modify: `plugins/backend/agents/backend-implementer.md`
- Modify: `plugins/backend/skills/backend-code-review/SKILL.md`
- Modify: `plugins/backend/skills/backend-implement/SKILL.md`
- Test: `test/contract/40-conventions.contract.mjs`

**Interfaces:**
- Consumes: hunk `H40` (N12), `H55` (N13), `H33`–`H34` (B1), `H38`–`H39` (B2) trong `audit-report.md`
- Produces: bốn file đã áp hunk

- [ ] **Step 1:** Với B1 và B2, mở lại `backend-code-review/SKILL.md` và `backend-implement/SKILL.md` ở nhánh hiện tại (đã gồm request 1) và kiểm từng chuỗi `-` của `H33`, `H34`, `H38`, `H39` khớp đúng một lần; hunk nào không khớp thì không áp và dừng báo (Review Focus, ý cuối).
- [ ] **Step 2:** Áp `H40`, chạy `node test/validate.mjs --only 40-conventions`, commit nhóm N12 (ghi `N12`, `H40`); áp `H55`, chạy `node test/validate.mjs --only 35-artifact-templates` và `40-conventions`, commit nhóm N13 (ghi `N13`, `H55`).
- [ ] **Step 3:** Áp `H33`–`H34`, commit nhóm B1 (ghi `B1`, `H33–H34`); áp `H38`–`H39`, commit nhóm B2 (ghi `B2`, `H38–H39`); chạy `node test/validate.mjs --only 40-conventions` và `55-routing` trước mỗi commit.
- [ ] **Step 4:** Chạy `git diff --name-only $(git merge-base HEAD master)..HEAD` và kiểm `backend-llm-integration`, `orchestrator/WORKFLOW.md`, `model-routing.md`, `evals/README.md`, `evals/README_VI.md` không có trong kết quả (nhánh này không sửa thêm file nào của request 1 ngoài hai file B1, B2 vừa áp, AC4.4).
- [ ] **Step 5 (đối chiếu khẳng định với code):** liệt kê khẳng định kiểm được còn lại trong các đoạn vừa sửa, đối chiếu bằng grep, ghi bảng `khẳng định → file:line → khớp|lệch`; `lệch` thì dừng và báo.

### Task 8: Áp N4 và N8 cho bốn skill frontend (đợt 1)
**Kind:** DOCS
**TDD:** không — chỉ nội dung Markdown projected; hồi quy là contract frontmatter, routing, conventions
**Ước lượng:** 25'
**Phủ AC:** AC2.2, AC1.6
**Files:**
- Modify: `plugins/frontend/skills/frontend-code-review/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-data-integration/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-e2e-testing/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-implement/SKILL.md`
- Test: `test/contract/40-conventions.contract.mjs`

**Interfaces:**
- Consumes: hunk `H41`–`H44` (N4), `H47`–`H50` (N8) trong `audit-report.md`
- Produces: bốn file SKILL.md đã áp hunk

- [ ] **Step 1:** Grep `test/` tìm `Nạp context` và cụm câu phủ định chuỗi bắt buộc trong các hunk (kể cả `test/content/54-bugfix-gates.pin.mjs` và `test/install.test.mjs`): mong đợi không ghim chuỗi vừa sửa.
- [ ] **Step 2:** Áp `H41`–`H44`, chạy `node test/validate.mjs --only 40-conventions`, commit nhóm N4 (ghi `N4`, `H41–H44`; `H45–H46` ở Task 9).
- [ ] **Step 3:** Áp `H47`–`H50`, chạy lại contract `40-conventions` và `55-routing`, commit nhóm N8 (ghi `N8`, `H47–H50`; `H51–H54` ở Task 9).
- [ ] **Step 4 (đối chiếu khẳng định với code):** liệt kê khẳng định kiểm được còn lại trong các đoạn vừa sửa, đối chiếu bằng grep, ghi bảng `khẳng định → file:line → khớp|lệch`; `lệch` thì dừng và báo.

### Task 9: Áp N4 và N8 cho bốn skill frontend (đợt 2)
**Kind:** DOCS
**TDD:** không — chỉ nội dung Markdown projected; hồi quy là contract frontmatter, routing, conventions
**Ước lượng:** 25'
**Phủ AC:** AC2.2, AC1.6
**Files:**
- Modify: `plugins/frontend/skills/frontend-refactor/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-testing/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-migrate-architecture/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-init/SKILL.md`
- Test: `test/contract/40-conventions.contract.mjs`

**Interfaces:**
- Consumes: hunk `H45`–`H46` (N4), `H51`–`H54` (N8) trong `audit-report.md`
- Produces: bốn file SKILL.md đã áp hunk

- [ ] **Step 1:** Grep `test/` như Task 8 Step 1: mong đợi không ghim chuỗi vừa sửa.
- [ ] **Step 2:** Áp `H45`–`H46`, chạy `node test/validate.mjs --only 40-conventions`, commit nhóm N4 (ghi `N4`, `H45–H46`).
- [ ] **Step 3:** Áp `H51`–`H54`, chạy lại contract `40-conventions` và `55-routing`, commit nhóm N8 (ghi `N8`, `H51–H54`). Không sửa các câu "dừng duyệt diff" của `frontend-testing` và `frontend-migrate-architecture` (F14, F17).
- [ ] **Step 4 (đối chiếu khẳng định với code):** liệt kê khẳng định kiểm được còn lại trong các đoạn vừa sửa, đối chiếu bằng grep, ghi bảng `khẳng định → file:line → khớp|lệch`; `lệch` thì dừng và báo.

### Task 10: Bump version, khoá, kiểm chứng toàn bộ
**Kind:** TOOLING
**TDD:** không — chỉ bump version và khoá; kiểm bằng contract `60-versions`, `npm test` và điểm routing
**Ước lượng:** 25'
**Phủ AC:** AC4.1, AC4.2, AC4.3, AC4.4, AC3.5
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/ops/.manifest.json`
- Modify: `plugins/data/.manifest.json`
- Modify: `plugins/engineering/.manifest.json`
- Modify: `plugins/backend/.manifest.json`
- Modify: `plugins/frontend/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/contract/60-versions.contract.mjs`

**Interfaces:**
- Consumes: mọi commit của Task 1–9
- Produces: sáu `.manifest.json` có version tăng và `plugins/_versions.lock.json` khớp build

- [ ] **Step 1:** Tăng patch version trong sáu `.manifest.json` ở trên (đơn vị nào có file bị sửa; `workflows` không bị sửa nên không bump). Ghi version cũ và mới vào thân commit.
- [ ] **Step 2:** Chạy `npm run build`, rồi `node cli/lib/versions.mjs --lock`. Mong đợi: lock cập nhật, không từ chối.
- [ ] **Step 3:** Chạy `npm test`. Mong đợi: exit 0 (nếu còn lỗi chỉ ở P4e AC1.3 do `.claude/aip-gate.json` cục bộ thì nêu rõ, đối chiếu clone sạch). Chạy `node scripts/routing-score.mjs` (không `--lock`): positive ≥ 76 và negative ≥ 95.
- [ ] **Step 4:** Đếm bằng Grep `claude-[a-z]+-[0-9.]+` và `budget_tokens|per (million|MTok)` trong `plugins/`, `core/`, `workflows/`: mong đợi 0 và 0 (`calc: 0 + 0 = 0`). Chạy `git diff --name-only $(git merge-base HEAD master)..HEAD` và kiểm `backend-llm-integration`, `orchestrator/WORKFLOW.md`, `model-routing.md`, `evals/README.md`, `evals/README_VI.md` không có trong kết quả.
- [ ] **Step 5:** Commit qua `git-workflow`; thân commit ghi lệnh `npm test`, exit code, số pass/fail và điểm routing.
