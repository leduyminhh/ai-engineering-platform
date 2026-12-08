# Baseline Wording Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Rule 8 của baseline nêu cách đổi thư mục thay `cd X && …`; template CLAUDE.md thay pointer `principles` không thời điểm bằng dòng `git-workflow` gắn thời điểm hành động; bump core và lock.
**Architecture:** Chỉ đổi chữ ở hai file baseline (giống hệt nhau), hai template CLAUDE.md và contract test `30-templates`; không đổi hook, script, CLI.
**Tech Stack:** Markdown, Node ESM (`test/contract/30-templates.contract.mjs`), `cli/lib/versions.mjs`.
**Spec:** design.md
**Requirement:** không có

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `test/contract/30-templates.contract.mjs` | assertion rule 8 mới; assertion template CLAUDE.md đổi từ pointer `principles` sang dòng `git-workflow` gắn thời điểm | Task 1, Task 2 |
| `core/agents/AGENTS.template.md` | nguồn baseline, rule 8 | Task 1 |
| `AGENTS.md` | bản sao byte-identical của template | Task 1 |
| `templates/init/CLAUDE.md` | CLAUDE.md mẫu `--full`, dòng đầu mục `## Skill` | Task 2 |
| `templates/init-minimal/CLAUDE.md` | CLAUDE.md mẫu mặc định, dòng đầu mục `## Skill` | Task 2 |
| `core/.manifest.json` | bump version core | Task 3 |
| `plugins/_versions.lock.json` | lock phiên bản sau build | Task 3 |

## Global Constraints
- Rule 8 nguyên văn (hai dòng, dòng thứ hai thụt 3 space như các rule khác):
  ```
  8. **One Bash command per call.** No `&&` (the user reviews each step); use `git -C <dir> …`
     or an absolute path, never `cd X && …`.
  ```
- Dòng template CLAUDE.md nguyên văn, thay dòng đầu mục `## Skill` ở cả hai template:
  `- Khi commit, push, tạo/chuyển branch, chuẩn bị PR, merge, release, hotfix: gọi skill `git-workflow` (`core:git-workflow`).`
- Ngưỡng giữ nguyên, không nới: baseline ≤ 165 dòng và ≤ 11.000 ký tự (dư 1 sau rule 8 mới); tổ hợp với mỗi CLAUDE.md template ≤ 200 dòng và ≤ 12.500 ký tự; CLAUDE.md template ≤ 35 dòng; tổ hợp ≤ 3 dòng nhấn mạnh.
- `AGENTS.md` và `core/agents/AGENTS.template.md` byte-identical (sao bằng `Copy-Item` hoặc Node, kiểm bằng so chuẩn hoá xuống dòng).
- UTF-8 không BOM, LF. Không sửa file ngoài danh sách `**Files:**` của từng task; không đụng `core/skills/plan-execution/`, `core/skills/git-workflow/`, `core/hooks/`, `.claude/skills/aip-evolve/`.
- Mỗi lệnh Bash một lệnh, không `&&`; đổi thư mục bằng đường dẫn tuyệt đối hoặc `git -C`.
- Q1 đã chốt giữ ba chữ `long` không liên quan (`Long / ambiguous tasks`, `long-term memory`, `long sessions`): không viết lại.

## Review Focus
- Rule 8 mới còn ≤ 11.000 ký tự ở `AGENTS.template.md` (dư 1) và hai file baseline vẫn giống hệt.
- Assertion mới của rule 8 đỏ trước khi sửa baseline (TDD) và không ghim câu văn dài hơn các từ khoá `git -C`, `absolute path`, `cd X && …`, và không-có-`long`.
- Assertion template: không còn đòi pointer `principles`, vẫn đòi `git-workflow` ở cả hai template, và dòng đó có từ khoá thời điểm (`commit`, `push`, `branch`, `PR`, `merge`, `release`, `hotfix`).
- Bump version đúng một mức (patch) và `versions.mjs --lock` đã chạy sau `npm run build`.

### Task 1: Rule 8 của baseline
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC1.1, AC1.2, AC1.3
**Files:**
- Modify: `core/agents/AGENTS.template.md`
- Modify: `AGENTS.md`
- Test: `test/contract/30-templates.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: rule 8 mới ở cả hai file baseline; assertion rule 8 ở `30-templates.contract.mjs` (Task 2 sửa cùng file nên chạy sau Task 1)

- [ ] **Step 1:** Trong khối `5e` của `test/contract/30-templates.contract.mjs` (cạnh `const agents = norm(...)`), thêm một `ok(...)` tách rule 8 (từ dòng `8. ` đến dòng trống kế tiếp) và đòi: chứa `git -C <dir>`, chứa `absolute path`, chứa `cd X && …`, không khớp `/\blong\b/i`. Message ghi `baseline-wording AC1.1`. Chạy `node test/validate.mjs --only templates` (hoặc `node test/validate.mjs --build` nếu `--only` không khớp) và xác nhận assertion mới đỏ trên baseline cũ.
- [ ] **Step 2:** Thay rule 8 trong `core/agents/AGENTS.template.md` bằng đúng văn bản ở Global Constraints.
- [ ] **Step 3:** Sao `core/agents/AGENTS.template.md` sang `AGENTS.md` ở gốc repo (byte-identical). Chạy lại lệnh ở Step 1, xác nhận xanh, kèm assertion drift (AC1.3) và độ dài (AC1.2).
- [ ] **Step 4:** Commit qua `core:git-workflow`, header `docs(core): spell out cd-free Bash rule in baseline`.

### Task 2: Template CLAUDE.md gắn thời điểm hành động
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC2.1, AC2.2
**Files:**
- Modify: `templates/init/CLAUDE.md`
- Modify: `templates/init-minimal/CLAUDE.md`
- Test: `test/contract/30-templates.contract.mjs`

**Interfaces:**
- Consumes: assertion rule 8 ở `30-templates.contract.mjs` do Task 1 thêm (cùng file, không chạy song song)
- Produces: dòng `git-workflow` gắn thời điểm ở cả hai template CLAUDE.md

- [ ] **Step 1:** Sửa mục `5c` của `test/contract/30-templates.contract.mjs` (dòng 86–89): bỏ assertion đòi `core:principles` và `` `principles` `` ở `templates/init/CLAUDE.md`; thay bằng assertion chạy cho cả hai template: mục `## Skill` có một dòng chứa `` `git-workflow` ``, `core:git-workflow` và ít nhất các từ `commit`, `push`, `branch`, `PR`, `merge`, `release`, `hotfix`, đồng thời không còn `` `principles` ``. Chạy contract, xác nhận đỏ trên hai template cũ.
- [ ] **Step 2:** Thay dòng đầu mục `## Skill` ở cả hai template bằng đúng dòng ở Global Constraints; giữ nguyên dòng thứ hai của mục.
- [ ] **Step 3:** Chạy contract `30-templates` (hoặc `node test/validate.mjs --build`), xác nhận xanh toàn bộ ngưỡng 5e (35 dòng, nhấn mạnh ≤ 3, ngân sách tổ hợp).
- [ ] **Step 4:** Commit qua `core:git-workflow`, header `docs(templates): tie CLAUDE.md git-workflow rule to actions`.

### Task 3: Bump version, lock và kiểm toàn bộ
**Kind:** TOOLING
**TDD:** không — chỉnh version và lock, không có logic mới
**Phủ AC:** AC3.1, AC3.2
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/backend/.manifest.json` (thêm sau Ruling: `backend-init` ship `AGENTS.template.md`, hash build đổi)
- Modify: `plugins/frontend/.manifest.json` (thêm sau Ruling: `frontend-init` ship `AGENTS.template.md`, hash build đổi)
- Modify: `plugins/_versions.lock.json`

**Interfaces:**
- Consumes: nội dung baseline và template của Task 1, Task 2
- Produces: version core cao hơn master, lock khớp build

- [ ] **Step 1:** Bump `version` trong `core/.manifest.json` một mức patch (đọc version hiện tại trước, so với `master`).
- [ ] **Step 2:** `npm run build`, rồi `node cli/lib/versions.mjs --lock`; chỉ `plugins/_versions.lock.json` và `core/.manifest.json` đổi thêm.
- [ ] **Step 3:** `npm test` thoát 0 (nếu có test đỏ có sẵn từ trước, chạy lại trên `master` để chứng minh có sẵn, ghi vào báo cáo, không sửa).
- [ ] **Step 4:** Chạy `grep -n -i -w long AGENTS.md core/agents/AGENTS.template.md`; ghi output (phải không có dòng nào thuộc rule 8; chỉ còn ba dòng không liên quan của Q1) và `Select-String` hay `grep` kiểm hai file baseline giống nhau.
- [ ] **Step 5:** Commit qua `core:git-workflow`, header `chore(core): bump core version for baseline wording`.

### Task 4: Tích hợp master và sửa finding review cuối
Thêm sau review cuối (finding major: master đã bump core 1.40.3, backend 1.18.1, frontend 1.18.10 trùng số của nhánh); người dùng chọn "Merge master vào nhánh" ở G3.

**Kind:** TOOLING
**TDD:** không — siết assertion trên nội dung đã đúng, kiểm bằng cách chạy contract xanh rồi thử đảo nội dung template trong thư mục tạm
**Phủ AC:** AC1.1, AC2.1, AC3.1
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/backend/.manifest.json`
- Modify: `plugins/frontend/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/contract/30-templates.contract.mjs`

**Interfaces:**
- Consumes: đỉnh `master` hiện tại (merge vào nhánh, không đổi master)
- Produces: version core, backend, frontend cao hơn master; lock khớp build; assertion AC2.1 chặt hơn

- [ ] **Step 1:** `git merge --no-ff --no-commit master` trên `feature/baseline-wording`; conflict chỉ ở `plugins/_versions.lock.json` thì lấy bản của master rồi sinh lại ở Step 3; conflict ở file khác thì dừng và hỏi.
- [ ] **Step 2:** Bump patch một mức so với `master` (không tự cộng từ số cũ): core, backend, frontend.
- [ ] **Step 3:** `npm run build`, `node cli/lib/versions.mjs --lock`, rồi commit merge qua `core:git-workflow` với `commit -F`.
- [ ] **Step 4:** Siết assertion AC2.1 của `30-templates.contract.mjs` trong khối 5e: đọc mục `## Skill` bằng `sectionOf`, cấm `principles` (cả `core:principles`) trong mục đó; sửa comment của assertion rule 8 nêu lý do theo design (rule cũ cấm `&&` mà không nêu cách thay, báo cáo project-rules-audit C5b), không khẳng định hành vi cwd của Bash tool.
- [ ] **Step 5:** Chạy `node test/validate.mjs` (cwd là repo git trống) và 16 bước còn lại của `npm test`; commit qua `core:git-workflow`, header `test(templates): scope AC2.1 assertion to the Skill section`.
