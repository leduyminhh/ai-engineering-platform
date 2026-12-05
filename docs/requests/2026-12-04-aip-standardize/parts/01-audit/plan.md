# Part 01 — Audit prompt-audit theo tầng Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** ghi `docs/requests/2026-12-04-aip-standardize/audit-report.md`: báo cáo `/claude-api prompt-audit` chỉ đọc trên 77 file (54 SKILL.md, 16 agent, 5 WORKFLOW.md, 2 file AGENTS), có finding, diff đề xuất và nhóm duyệt `N<k>`/`B<k>`.
**Architecture:** session chính đọc từng tầng theo guide `shared/prompt-audit.md` của skill `claude-api`, mỗi task ghi thêm vào đúng một file báo cáo; không chạy code, không giao subagent để audit.
**Tech Stack:** Markdown; `git ls-files`, Grep, Read; không có code Node mới.
**Spec:** design.md
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `docs/requests/2026-12-04-aip-standardize/audit-report.md` | báo cáo audit: đầu báo cáo, finding, diff, reference đã đọc, nhóm duyệt, chi phí token | Task 1 (tạo), Task 2–7 (ghi thêm) |

Không file nào khác bị sửa (AC1.8). Nội dung được audit chỉ đọc.

## Global Constraints
- Audit do session chính làm, không giao subagent; không chạy code, script hay `npm test` của dự án trong lúc audit (`npm test` chỉ chạy sau khi báo cáo đã ghi xong; guide `prompt-audit` cấm chạy code dự án khi audit).
- Chỉ ghi `docs/requests/2026-12-04-aip-standardize/audit-report.md`. Không sửa file nào khác, kể cả 7 file của request 1: `backend-llm-integration`, `backend-implement`, `backend-code-review`, `workflows/orchestrator/WORKFLOW.md`, `core/skills/plan-execution/references/model-routing.md`, `evals/README.md`, `evals/README_VI.md`.
- Phạm vi: 54 SKILL.md, 16 agent, 5 WORKFLOW.md, `core/agents/AGENTS.template.md`, `AGENTS.md` (`calc: 54 + 16 + 5 + 2 = 77`). Reference chỉ đọc khi finding trỏ tới hoặc nó chứa dữ kiện model; mỗi file đã đọc ghi vào mục "Reference đã đọc" kèm lý do.
- Model đích giả định: `sonnet` theo Claude Sonnet 5.5, phần `opus` theo Claude Opus 5.5, `haiku` theo Claude Haiku 5.5. Ghi ở đầu báo cáo.
- Mỗi finding đủ 6 trường: Location (`file:line`), Evidence (trích nguyên văn), Pattern, Why obsolete, Confidence ∈ {High, Medium, Low}, Action ∈ {`remove`, `rewrite`, `move`, `replace-with-API-feature`, `add`, `flag`}. Sắp theo Confidence giảm dần.
- Diff đề xuất: mỗi finding High/Medium có action sửa có đúng một hunk cho mỗi file mà nó sửa; `flag` và Low không có hunk; không hunk nào xoá dòng thuộc keep list (ranh giới an toàn, bước kiểm cụ thể, ràng buộc có lý do, trùng lặp đang hoạt động và khớp nhau).
- Finding trên 7 file của request 1 có nhãn "chờ request 1 merge"; hunk của nó vào nhóm chặn `B<k>`, không lẫn với nhóm áp được `N<k>`.
- Đầu báo cáo có đủ: phạm vi, giả định target model, trạng thái git history (worktree: `.git` là file nên không đọc history thư mục chính), câu "`.env`, credential và MCP nằm ngoài audit", câu "This audit did not run your code or prompts".
- Không đọc, in hay sửa `.env`, credential, key. Commit không có dòng `Co-authored-by`.
- Dừng sớm (design, quyết định của agent 15): sau Task 1 và Task 2, nếu quá nửa finding High/Medium không qua đối chiếu Location/Evidence với file nguồn thì dừng và báo người dùng thay vì tiếp tục.

## Review Focus
- Location `file:line` lệch sau khi file được đọc theo khối: Task 7 mở lại từng finding High/Medium và đối chiếu Evidence với dòng thật (AC1.3).
- Hunk xoá nhầm dòng thuộc keep list (ranh giới an toàn, bước kiểm): reviewer của Task 7 đọc từng hunk có `remove` đối chiếu keep list (AC1.6).
- Finding trên 7 file của request 1 lẫn vào nhóm `N<k>`: Task 7 kiểm mục "Nhóm duyệt" (AC1.7, AC2.1).
- Thiếu file trong phạm vi 77: Task 7 đếm số file đã ghi nhận phủ theo 4 nhóm (AC1.4).

### Task 1: Khung báo cáo, đo phạm vi và audit hai file AGENTS
**Kind:** TOOLING
**TDD:** không — audit chỉ đọc, sản phẩm là báo cáo Markdown; kiểm bằng đối chiếu Evidence với file nguồn
**Ước lượng:** 25'
**Phủ AC:** AC1.1, AC1.4, AC1.8
**Files:**
- Create: `docs/requests/2026-12-04-aip-standardize/audit-report.md`
- Test: không có file test; kiểm bằng `git ls-files` (đếm 4 nhóm) và `git diff --name-only <hash trước part 01>..HEAD`

**Interfaces:**
- Consumes: không có
- Produces: `audit-report.md` với các mục `## Đầu báo cáo`, `## Phạm vi`, `## Finding`, `## Reference đã đọc` (mục sau của Task 2–7 ghi thêm vào đúng các mục này)

- [ ] **Step 1:** Nạp skill `claude-api` và đọc `shared/prompt-audit.md` trong session chính (nạp tay bằng Read). Ghi hash HEAD hiện tại làm mốc "ngay trước part 01" vào thân commit của task này.
- [ ] **Step 2:** Chạy `git ls-files` lấy 4 nhóm (`SKILL.md`, `plugins/*/agents/*.md`, `workflows/*/WORKFLOW.md`, hai file AGENTS). Mong đợi: 54, 16, 5, 2; lệch thì đo lại và ghi số mới kèm lý do ở mục Phạm vi (design, câu hỏi mở 6).
- [ ] **Step 3:** Tạo `audit-report.md` với mục `## Đầu báo cáo` (5 mục của Global Constraints) và `## Phạm vi` (4 nhóm kèm `calc: 54 + 16 + 5 + 2 = 77`, danh sách 7 file của request 1).
- [ ] **Step 4:** Audit `core/agents/AGENTS.template.md` và `AGENTS.md` theo guide (pattern scan, provenance); ghi mỗi finding đủ 6 trường vào `## Finding`. `AGENTS.md` giống hệt `AGENTS.template.md`: ghi finding một lần và nêu "áp cho cả hai".
- [ ] **Step 5:** Đối chiếu từng finding đã ghi: mở Location, so Evidence với dòng thật; sửa lệch. Đánh giá chất lượng mẫu trên văn bản tiếng Việt (design, rủi ro đầu) và ghi một đoạn nhận xét.
- [ ] **Step 6:** Chạy `git diff --name-only` và kiểm chỉ có `audit-report.md` thay đổi; commit qua `git-workflow`, ghi hash mốc vào thân commit.

### Task 2: Audit SKILL.md của core, ops và data
**Kind:** TOOLING
**TDD:** không — audit chỉ đọc; kiểm bằng đối chiếu Evidence với file nguồn
**Ước lượng:** 30'
**Phủ AC:** AC1.2, AC1.3, AC1.5, AC1.6
**Files:**
- Modify: `docs/requests/2026-12-04-aip-standardize/audit-report.md`
- Test: không có file test; kiểm bằng đối chiếu Location/Evidence

**Interfaces:**
- Consumes: `audit-report.md` mục `## Finding` và `## Reference đã đọc` do Task 1 tạo
- Produces: finding cho 16 SKILL.md (8 core, 3 ops, 5 data) trong `## Finding`

- [ ] **Step 1:** Liệt kê 16 SKILL.md bằng `git ls-files core plugins/ops plugins/data` (lọc `SKILL.md`); đọc từng file theo guide, ghi finding đủ 6 trường.
- [ ] **Step 2:** File nào có finding trỏ tới reference hoặc nêu dữ kiện model thì đọc đúng reference đó và ghi vào `## Reference đã đọc` kèm lý do; reference nào không đọc thì không liệt kê.
- [ ] **Step 3:** Đối chiếu Location/Evidence mọi finding mới. Áp điều kiện dừng sớm của Global Constraints: quá nửa finding High/Medium sai → dừng, báo người dùng.
- [ ] **Step 4:** Commit qua `git-workflow` với thân tiếng Việt nêu số file đã audit.

### Task 3: Audit SKILL.md của engineering
**Kind:** TOOLING
**TDD:** không — audit chỉ đọc; kiểm bằng đối chiếu Evidence với file nguồn
**Ước lượng:** 30'
**Phủ AC:** AC1.2, AC1.3, AC1.5, AC1.6
**Files:**
- Modify: `docs/requests/2026-12-04-aip-standardize/audit-report.md`
- Test: không có file test; kiểm bằng đối chiếu Location/Evidence

**Interfaces:**
- Consumes: `audit-report.md` mục `## Finding` và `## Reference đã đọc`
- Produces: finding cho 15 SKILL.md của `plugins/engineering` trong `## Finding`

- [ ] **Step 1:** Đọc 15 SKILL.md của `plugins/engineering`, ghi finding đủ 6 trường. `using-aip` thuộc core nên đã ở Task 2; nếu đã có finding cho `core/skills/using-aip/SKILL.md` thì Part 04 sẽ chạm file này sau (design, quyết định 14): ghi finding bằng chuỗi Evidence để neo, không dựa số dòng.
- [ ] **Step 2:** Reference đã đọc thì ghi kèm lý do vào `## Reference đã đọc`.
- [ ] **Step 3:** Đối chiếu Location/Evidence mọi finding mới và commit qua `git-workflow`.

### Task 4: Audit SKILL.md của backend
**Kind:** TOOLING
**TDD:** không — audit chỉ đọc; kiểm bằng đối chiếu Evidence với file nguồn
**Ước lượng:** 30'
**Phủ AC:** AC1.2, AC1.3, AC1.5, AC1.6, AC1.7
**Files:**
- Modify: `docs/requests/2026-12-04-aip-standardize/audit-report.md`
- Test: không có file test; kiểm bằng đối chiếu Location/Evidence

**Interfaces:**
- Consumes: `audit-report.md` mục `## Finding` và `## Reference đã đọc`
- Produces: finding cho 11 SKILL.md của `plugins/backend`; finding trên `backend-llm-integration`, `backend-implement`, `backend-code-review` mang nhãn "chờ request 1 merge"

- [ ] **Step 1:** Đọc 11 SKILL.md của `plugins/backend`. Với 3 file thuộc request 1 (xem Global Constraints), chỉ đọc, ghi finding kèm nhãn "chờ request 1 merge" (nội dung hiện tại có thể đã đổi trên nhánh của request 1).
- [ ] **Step 2:** Reference đã đọc thì ghi kèm lý do.
- [ ] **Step 3:** Đối chiếu Location/Evidence và commit qua `git-workflow`.

### Task 5: Audit SKILL.md của frontend
**Kind:** TOOLING
**TDD:** không — audit chỉ đọc; kiểm bằng đối chiếu Evidence với file nguồn
**Ước lượng:** 30'
**Phủ AC:** AC1.2, AC1.3, AC1.5, AC1.6
**Files:**
- Modify: `docs/requests/2026-12-04-aip-standardize/audit-report.md`
- Test: không có file test; kiểm bằng đối chiếu Location/Evidence

**Interfaces:**
- Consumes: `audit-report.md` mục `## Finding` và `## Reference đã đọc`
- Produces: finding cho 12 SKILL.md của `plugins/frontend` trong `## Finding`

- [ ] **Step 1:** Đọc 12 SKILL.md của `plugins/frontend`, ghi finding đủ 6 trường.
- [ ] **Step 2:** Reference đã đọc thì ghi kèm lý do.
- [ ] **Step 3:** Đối chiếu Location/Evidence và commit qua `git-workflow`.

### Task 6: Audit 16 agent và 5 WORKFLOW.md
**Kind:** TOOLING
**TDD:** không — audit chỉ đọc; kiểm bằng đối chiếu Evidence với file nguồn
**Ước lượng:** 30'
**Phủ AC:** AC1.2, AC1.3, AC1.5, AC1.6, AC1.7
**Files:**
- Modify: `docs/requests/2026-12-04-aip-standardize/audit-report.md`
- Test: không có file test; kiểm bằng đối chiếu Location/Evidence

**Interfaces:**
- Consumes: `audit-report.md` mục `## Finding` và `## Reference đã đọc`
- Produces: finding cho 16 file `plugins/*/agents/*.md` và 5 file `workflows/*/WORKFLOW.md`; finding trên `workflows/orchestrator/WORKFLOW.md` mang nhãn "chờ request 1 merge"

- [ ] **Step 1:** Đọc 16 agent (frontmatter `model`/`effort` cũng là dữ kiện model: đối chiếu với bảng tầng ở `AGENTS.template.md`, ghi lệch nếu có) và 5 WORKFLOW.md; ghi finding đủ 6 trường. `workflows/orchestrator/WORKFLOW.md` chỉ đọc, nhãn "chờ request 1 merge".
- [ ] **Step 2:** Ghi vào `## Reference đã đọc` mọi reference đã mở kèm lý do.
- [ ] **Step 3:** Đối chiếu Location/Evidence và commit qua `git-workflow`.

### Task 7: Gom báo cáo, nhóm duyệt và tự kiểm
**Kind:** TOOLING
**TDD:** không — chỉ tổng hợp và đối chiếu báo cáo; kiểm bằng `git diff --name-only` và mở từng finding
**Ước lượng:** 30'
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4, AC1.5, AC1.6, AC1.7, AC1.8, AC2.1, AC4.1
**Files:**
- Modify: `docs/requests/2026-12-04-aip-standardize/audit-report.md`
- Test: không có file test; kiểm bằng `git diff --name-only <hash trước part 01>..HEAD` và `npm test`

**Interfaces:**
- Consumes: `audit-report.md` mục `## Finding` và `## Reference đã đọc` do Task 1–6 ghi
- Produces: `audit-report.md` mục `## Diff đề xuất`, `## Nhóm duyệt` (id `N<k>`/`B<k>`, loại pattern, tầng, số finding, danh sách hunk), `## Chi phí token`

- [ ] **Step 1:** Sắp `## Finding` theo Confidence giảm dần (High, Medium, Low) và đánh số.
- [ ] **Step 2:** Viết `## Diff đề xuất`: một hunk cho mỗi file mà finding High/Medium có action sửa; không hunk cho `flag` và Low; hunk neo bằng chuỗi Evidence (design, quyết định 14).
- [ ] **Step 3:** Viết `## Nhóm duyệt`: gom hunk theo loại pattern rồi theo tầng; hunk trên 7 file của request 1 vào nhóm `B<k>`, còn lại vào `N<k>`; mỗi hunk đúng một nhóm, mọi hunk của một finding cùng một nhóm; ghi số finding và danh sách hunk mỗi nhóm.
- [ ] **Step 4:** Tự kiểm: mở mọi finding High/Medium và tối đa 3 finding Low đầu danh sách, so Location/Evidence với file thật (0 sai lệch); đếm phủ 77 file bằng `calc: 54 + 16 + 5 + 2 = 77`; đối chiếu mọi hunk `remove` với keep list.
- [ ] **Step 5:** Ghi `## Chi phí token` (số liệu thực tế của part 01, nếu không đo được thì ghi "không đo được" kèm lý do) và các câu bắt buộc của đầu báo cáo còn thiếu.
- [ ] **Step 6:** Chạy `npm test` (sau khi báo cáo đã ghi xong). Mong đợi: exit 0, hoặc lỗi chỉ ở nhóm test đã biết do `.claude/aip-gate.json` của máy (nêu rõ trong thân commit nếu có). Ghi lệnh, exit code và số pass/fail vào thân commit cuối; chạy `git diff --name-only <hash trước part 01>..HEAD` và kiểm chỉ có `audit-report.md`.
- [ ] **Step 7:** Commit qua `git-workflow`; dừng ở G2 cho người dùng duyệt từng nhóm.
