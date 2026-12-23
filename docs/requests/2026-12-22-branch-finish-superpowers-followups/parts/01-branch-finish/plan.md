# Skill kết thúc nhánh Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Một skill core `branch-finish` giữ toàn bộ việc kết thúc nhánh và dọn worktree, nhánh, phiên; nơi khác chỉ gọi.
**Architecture:** Chuyển `finish.md` sang skill mới; luật giữ/dọn nằm trong `scan.mjs` chỉ đọc; merge, gỡ, archive do agent làm theo văn bản skill.
**Tech Stack:** Node.js 20, ESM thuần, không dependency.
**Spec:** ../../design.md
**Kiểm thử BE:** TDD

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/branch-finish/SKILL.md` | Ba chế độ, ai gọi, ranh giới an toàn | 1, 3, 4 |
| `core/skills/branch-finish/references/finish.md` | Thứ tự 1–7, G3, merge local, nhiều repo | 1, 3, 4 |
| `core/skills/branch-finish/references/cleanup.md` | Luật dọn, đóng phiên, xoá và huỷ | 3 |
| `core/skills/branch-finish/scripts/scan.mjs` | Liệt kê dọn hay giữ (chỉ đọc) | 2 |
| `core/skills/git-worktree/SKILL.md` | Còn tạo và merge về nhánh tích hợp | 1, 3 |
| `core/skills/plan-execution/`, `core/skills/git-workflow/SKILL.md` | Trỏ và gọi skill | 1, 5 |
| `workflows/feature/`, `workflows/bugfix/` | Gọi skill | 1, 6 |
| `test/content/76-branch-finish.pin.mjs` | Test của part (mới) | 1–7 |
| `evals/`, `test/routing/`, `README*.md`, `CLAUDE.md`, manifest, lock | Định tuyến, eval, tài liệu, version | 1, 7 |

## Global Constraints

- Tên skill `branch-finish` (`core:branch-finish`). `scan.mjs` không merge, không xoá, không archive.
- Chỉ tự gỡ worktree dưới `.claude/worktrees/`; không `git branch -D`, không `git worktree remove --force`, không `rm -rf` worktree; phiên chỉ archive, không xoá.
- Đã merge = tip là tổ tiên của nhánh gốc **và** khác tip nhánh gốc; worktree detached xét theo HEAD.
- Mục ignored tái tạo được: `node_modules/`, `build/`, `dist/`, `target/`, `__pycache__/`, `.aip/`.
- `.claude/aip-gate.json` và `.claude/settings.local.json` không chặn dọn khi giống hệt từng byte với file cùng đường dẫn ở checkout chính; khác hoặc checkout chính không có thì giữ. Lý do chỉ nêu tên file, không in nội dung.
- Khoá `cleanup` giữ mặc định: thiếu hoặc `false` thì một câu hỏi gộp. Không đổi G1, G2, G3; không thêm khoá autonomy.
- `SKILL.md` build ≤ 12000 ký tự; `plan-execution` còn 12 ký tự, `workflow-feature` còn 2: hai file này không được dài thêm.
- Floor: khoá được nâng tối đa 400 ký tự (46350 → ≤ 46750), đã duyệt ở G1.
- Hai skill script không import nhau. Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF; reference dài hơn 100 dòng giữ `## Mục lục` khớp H2.
- Commit qua `core:git-workflow`, không `Co-Authored-By`; một lệnh Bash mỗi call. Không push, không merge.

## Review Focus

- Nhánh vừa tạo, tip trùng nhánh gốc, bị coi là đã merge rồi bị xoá: ca ở task 2.
- File ignored không tái tạo được (`.env`), kể cả khi git gộp `.claude/` thành một mục vì không file nào trong đó được theo dõi: ca ở task 2.
- Đường dẫn Windows: dấu `\`, hoa thường của ổ đĩa khi so với `.claude/worktrees/`: ca ở task 2.
- Phiên hiện tại đang đứng trong worktree được đánh dấu dọn: pin câu loại trừ ở task 3.
- Merge local tại worktree khác nhưng full suite lại chạy ở cây cũ: pin lệnh `git -C` ở task 4.

### Task 1: Khung skill và chuyển finish.md
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC1.1, AC1.7
**Files:**
- Create: `core/skills/branch-finish/SKILL.md`
- Create: `core/skills/branch-finish/references/finish.md`
- Modify: `core/skills/plan-execution/references/finish.md` (xoá, `git mv` sang file trên)
- Modify: `core/skills/plan-execution/SKILL.md`
- Modify: `core/skills/plan-execution/references/inline.md`
- Modify: `core/skills/plan-execution/references/orchestrator.md`
- Modify: `core/skills/plan-execution/references/minor-triage.md`
- Modify: `core/skills/plan-execution/references/self-review.md`
- Modify: `core/skills/plan-execution/references/ask-user.md`
- Modify: `core/skills/plan-execution/references/task-loop.md`
- Modify: `core/skills/plan-execution/references/task-loop-review.md`
- Modify: `core/skills/plan-execution/references/task-loop-parts.md`
- Modify: `core/skills/plan-execution/references/prompts/implementer.md`
- Modify: `core/skills/plan-execution/references/prompts/final-review.md`
- Modify: `core/skills/git-workflow/SKILL.md`
- Modify: `core/skills/git-worktree/SKILL.md`
- Modify: `plugins/backend/skills/backend-implement/references/checklist.md`
- Modify: `plugins/engineering/skills/engineering-plan-writing/references/self-review.md`
- Modify: `plugins/engineering/skills/engineering-spec-writing/references/spec-structure.md`
- Modify: `workflows/feature/WORKFLOW.md`
- Modify: `workflows/feature/references/finish-branch.md`
- Modify: `workflows/feature/references/checkpoints.md`
- Modify: `workflows/feature/graph.json`
- Modify: `core/.manifest.json`
- Modify: `test/routing/git-worktree.json`
- Modify: `test/floor/floor.lock.json`
- Modify: `evals/core/git-worktree-dirty-cleanup/prompt.md`
- Modify: `evals/core/git-worktree-dirty-cleanup/graders/skill-used.md`
- Modify: `evals/core/git-worktree-windows-junction/prompt.md`
- Modify: `evals/core/git-worktree-windows-junction/graders/skill-used.md`
- Modify: `evals/coverage-pending.json`
- Create: `test/routing/branch-finish.json`
- Test: `test/content/76-branch-finish.pin.mjs`
- Test: `test/content/31-workflow-self-sufficient.pin.mjs`
- Test: `test/content/33-request-parts.pin.mjs`
- Test: `test/content/36-brainstorming-routing.pin.mjs`
- Test: `test/content/38-scope-discipline.pin.mjs`
- Test: `test/content/40-finish-manual-merge.pin.mjs`
- Test: `test/content/41-finish-merge-edge-cases.pin.mjs`
- Test: `test/content/43-progress-plan-quality.pin.mjs`
- Test: `test/content/53-reasoning-review.pin.mjs`
- Test: `test/content/59-request-closure-hygiene.pin.mjs`
- Test: `test/content/60-aip-evolution-loop.pin.mjs`
- Test: `test/content/61-quality-bar-setup.pin.mjs`
- Test: `test/content/62-engineering-standardize.pin.mjs`
- Test: `test/content/62-minor-triage.pin.mjs`
- Test: `test/content/63-next-step.pin.mjs`
- Test: `test/content/68-execution-weight-cut.pin.mjs`
- Test: `test/content/72-part-agents-cross-repo.pin.mjs`
- Test: `test/content/73-part-repo-followup.pin.mjs`
- Test: `test/aip-evolve.test.mjs`

Vượt trần 5 file: chuyển một file có nhiều nơi trỏ, tách ra thì build và test đỏ giữa chừng; phần lớn là đổi đường dẫn.

**Interfaces:**
- Consumes: không có
- Produces: skill `core:branch-finish`; `references/finish.md` của skill đó.

- [ ] **Step 1:** Viết test `AC1.1`: có `branch-finish/SKILL.md`; không còn `plan-execution/references/finish.md`; không file `.md` nào trong `core/`, `workflows/`, `plugins/` trỏ đường dẫn cũ. `AC1.7`: routing `branch-finish.json` tồn tại.
- [ ] **Step 2:** `node test/validate.mjs --only branch-finish` → đỏ vì assertion.
- [ ] **Step 3:** `git mv` `finish.md`; trong file đã chuyển, mọi tham chiếu `references/…` và script của `plan-execution` ghi rõ "của skill `plan-execution`". Viết `SKILL.md` với description: `Kết thúc nhánh đã xong: full suite, cổng G3, merge local, dọn worktree, nhánh, phiên. Dùng khi người dùng muốn "merge nhánh này", "kết thúc nhánh", "dọn worktree", "dọn nhánh và phiên". Không dùng khi chỉ commit → git-workflow.` Bỏ "dọn worktree" và chữ "dọn" khỏi description `git-worktree`.
- [ ] **Step 4:** Sửa các nơi trỏ; ở pin chỉ đổi đường dẫn, không nới assertion.
- [ ] **Step 5:** Routing: chuyển hai câu "dọn worktree" và "junction" sang `branch-finish.json` (≥ 3 positive, ≥ 2 negative), thay bằng hai câu tạo/merge ở `git-worktree.json`. Eval: hai case dọn đổi tag `skill-branch-finish` và `input_match` sang `core:branch-finish`; `coverage-pending.json` thêm `branch-finish`, `git-worktree` (task 7 rút).
- [ ] **Step 6:** `npm run build`; `node scripts/floor-score.mjs` → sửa `floor.lock.json` đúng số đo (`total` ≤ 46750).
- [ ] **Step 7:** `node test/validate.mjs` → chỉ còn đỏ ở module `versions` (bump ở task 7); `node test/aip-evolve.test.mjs` → exit 0; `node scripts/skill-size.mjs` → không file mới vượt trần.
- [ ] **Step 8:** Commit.

### Task 2: scan.mjs
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC1.3, AC1.4
**Files:**
- Create: `core/skills/branch-finish/scripts/scan.mjs`
- Test: `test/content/76-branch-finish.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `node scan.mjs --base <nhánh gốc> [--repo <dir>]` in JSON `{ base, baseHolder: { path, dirty, merging } | null, items: [{ kind: 'worktree'|'branch', name, path, action: 'remove'|'keep', reason }] }`; exit 2 khi sai tham số hoặc nhánh gốc không tồn tại.

- [ ] **Step 1:** Test trên repo tạm, một ca cho mỗi worktree của `AC1.3` (12 ca: chỉ bốn được `remove`; ca cấu hình giữ tham số hoá "khác" và "checkout chính không có"; `reason` không chứa nội dung file), kèm `git status`, danh sách nhánh và worktree trước và sau giống nhau; `AC1.4`: `baseHolder` trỏ đúng worktree giữ nhánh gốc, `dirty` và `merging` đúng.
- [ ] **Step 2:** `node test/validate.mjs --only branch-finish` → đỏ.
- [ ] **Step 3:** Hiện thực theo Global Constraints. Giữ: worktree chính, ngoài `.claude/worktrees/`, nhánh protected (`main`/`master`/`dev`/`develop`), nhánh checkout ở worktree được giữ, cây có thay đổi hoặc file chưa theo dõi. Gọi git không qua shell, môi trường cứng hoá như `hardenGit` (chép, không import skill khác).
- [ ] **Step 4:** Chạy lại → xanh; thêm `--only hook-bare-repo` nếu test dùng repo tạm lồng nhau.
- [ ] **Step 5:** Commit test đỏ rồi commit code.

### Task 3: cleanup.md và chế độ dọn
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC1.2, AC1.5, AC1.6
**Files:**
- Create: `core/skills/branch-finish/references/cleanup.md`
- Modify: `core/skills/branch-finish/references/finish.md`
- Modify: `core/skills/branch-finish/SKILL.md`
- Modify: `core/skills/git-worktree/SKILL.md`
- Modify: `core/skills/plan-execution/references/task-loop-parts.md`
- Test: `test/content/76-branch-finish.pin.mjs`
- Test: `test/content/32-superpowers-gap.pin.mjs`
- Test: `test/content/33-request-parts.pin.mjs`
- Test: `test/content/36-brainstorming-routing.pin.mjs`
- Test: `test/content/72-part-agents-cross-repo.pin.mjs`

**Interfaces:**
- Consumes: `node scan.mjs --base <nhánh gốc> [--repo <dir>]`
- Produces: `references/cleanup.md` (chế độ dọn).

- [ ] **Step 1:** Pin `AC1.5`: khoá `cleanup`, đúng một câu gộp, gọi trực tiếp không merge. `AC1.6`: chỉ phiên do phiên này hoặc phiên gốc mở, idle, nhánh đã merge; không xoá phiên; chép `.aip/runs` trước archive và trước `git worktree remove`; quét lại sau archive. `AC1.2`: `git-worktree/SKILL.md` không chứa `git worktree remove`, `git branch -d`.
- [ ] **Step 2:** `node test/validate.mjs --only branch-finish` → đỏ.
- [ ] **Step 3:** Viết `cleanup.md`, thứ tự: quét → chép `.aip/runs/` → hỏi (trừ `cleanup: true`) → archive → quét lại → `git worktree remove` → `git -C <worktree giữ nhánh gốc> branch -d` → báo đã dọn và giữ kèm lý do. Loại worktree có phiên đang chạy hoặc chờ, kể cả phiên hiện tại đứng trong đó. Worktree ngoài `.claude/worktrees/` chỉ liệt kê kèm lệnh. Chuyển lệnh chép `errorOnExist` và lưu ý junction Windows từ `git-worktree`; chuyển ba mục "Xoá và huỷ", "Dọn theo khoá", "Đóng phiên con" khỏi `finish.md`.
- [ ] **Step 4:** `git-worktree`: mục dọn còn một dòng gọi `branch-finish`; dòng ranh giới an toàn viết lại thành "không gỡ worktree bằng `--force`", giữ cấm `rm -rf`, `Remove-Item -Recurse`, `git branch -D`. Pin 32 và 33 trỏ sang `cleanup.md`, giữ đủ assertion cũ.
- [ ] **Step 5:** `node test/validate.mjs --only branch-finish`, rồi `--only superpowers-gap`, `--only request-parts`, `--only part-agents`, `--only references` → xanh.
- [ ] **Step 6:** Commit.

### Task 4: Merge khi nhánh gốc bị giữ, chế độ sau bugfix
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC1.4
**Files:**
- Modify: `core/skills/branch-finish/references/finish.md`
- Modify: `core/skills/branch-finish/SKILL.md`
- Test: `test/content/76-branch-finish.pin.mjs`
- Test: `test/content/41-finish-merge-edge-cases.pin.mjs`

**Interfaces:**
- Consumes: `baseHolder` của `scan.mjs`
- Produces: chế độ "kết thúc sau bugfix" trong `SKILL.md`: một câu 3 lựa chọn (merge local / push + PR / giữ nguyên), không duyệt lại diff.

- [ ] **Step 1:** Pin `AC1.4`: nhánh gốc bị giữ thì merge, full suite, commit bằng `git -C <baseHolder>`; dừng khi cây đó có thay đổi đã theo dõi hoặc có `MERGE_HEAD`.
- [ ] **Step 2:** `node test/validate.mjs --only branch-finish` → đỏ.
- [ ] **Step 3:** Thay nhánh "checkout thất bại là lỗi chặn" ở bước 2 của "Merge local theo khoá" bằng merge tại `baseHolder`; các lỗi chặn khác giữ nguyên, áp tại cây đó; bước commit docs cũng ở cây đó. Thêm chế độ sau bugfix vào `SKILL.md`.
- [ ] **Step 4:** Chạy lại, thêm `--only finish` → xanh.
- [ ] **Step 5:** Commit.

### Task 5: plan-execution và git-workflow gọi skill
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC1.2
**Files:**
- Modify: `core/skills/plan-execution/SKILL.md`
- Modify: `core/skills/plan-execution/references/inline.md`
- Modify: `core/skills/plan-execution/references/orchestrator.md`
- Modify: `core/skills/plan-execution/references/task-loop-parts.md`
- Modify: `core/skills/git-workflow/SKILL.md`
- Modify: `core/skills/git-worktree/references/parallel-agents.md`
- Test: `test/content/31-workflow-self-sufficient.pin.mjs`
- Test: `test/content/76-branch-finish.pin.mjs`

**Interfaces:**
- Consumes: skill `core:branch-finish`
- Produces: không có

- [ ] **Step 1:** Pin `AC1.2`: năm file nêu `branch-finish`; không file nào chứa `merge --no-ff --no-commit`, `git worktree remove`, `git branch -d`.
- [ ] **Step 2:** `node test/validate.mjs --only branch-finish` → đỏ.
- [ ] **Step 3:** Mỗi nơi gọi skill, không chép bước; bước 10 của "Chế độ part" gọi chế độ dọn. `SKILL.md` của `plan-execution` không dài thêm.
- [ ] **Step 4:** Chạy lại, thêm `--only request-parts`, `npm run build`, `node scripts/skill-size.mjs` → xanh.
- [ ] **Step 5:** Commit.

### Task 6: workflow gọi skill
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC1.2
**Files:**
- Modify: `workflows/feature/WORKFLOW.md`
- Modify: `workflows/feature/references/finish-branch.md`
- Modify: `workflows/feature/references/checkpoints.md`
- Modify: `workflows/feature/references/error-matrix.md`
- Modify: `workflows/bugfix/WORKFLOW.md`
- Modify: `workflows/bugfix/references/commit.md`
- Modify: `workflows/bugfix/graph.json`
- Modify: `core/skills/plan-execution/references/inline.md`
- Test: `test/content/41-finish-merge-edge-cases.pin.mjs`
- Test: `test/content/60-aip-evolution-loop.pin.mjs`
- Test: `test/content/73-part-repo-followup.pin.mjs`
- Test: `test/content/76-branch-finish.pin.mjs`

Sáu file: cùng một đổi câu trỏ sang lời gọi skill.

**Interfaces:**
- Consumes: skill `core:branch-finish`, chế độ "kết thúc sau bugfix"
- Produces: không có

- [ ] **Step 1:** Pin `AC1.2` cho `workflows/feature` và `workflows/bugfix`; bugfix gọi skill sau commit Bước 9.
- [ ] **Step 2:** `node test/validate.mjs --only branch-finish` → đỏ.
- [ ] **Step 3:** Sửa câu chữ; `workflows/bugfix` khai `core/branch-finish` ở `requires` cạnh `core/git-workflow`; `WORKFLOW.md` của feature không dài thêm.
- [ ] **Step 4:** Chạy lại, thêm `--only workflows`, `--only bugfix`, `npm run build`, `node scripts/skill-size.mjs` → xanh.
- [ ] **Step 5:** Commit.

### Task 7: Eval, tài liệu, version
**Kind:** TOOLING
**TDD:** không — case eval, mô tả, version và lock
**Ước lượng:** 25'
**Phủ AC:** AC1.1, AC1.7
**Files:**
- Create: `evals/core/branch-finish-held-base/prompt.md` (cùng `graders/`)
- Create: `evals/core/git-worktree-merge-part/prompt.md` (cùng `graders/`)
- Create: `evals/core/git-worktree-isolate-branch/prompt.md` (cùng `graders/`)
- Create: `evals/core/branch-finish-held-base/case.yaml` (cùng `scaffold.sh`)
- Create: `evals/core/git-worktree-merge-part/case.yaml` (cùng `scaffold.sh`)
- Create: `evals/core/git-worktree-isolate-branch/case.yaml` (cùng `scaffold.sh`)
- Modify: `evals/coverage-pending.json`
- Modify: `README.md`
- Modify: `README_VI.md`
- Modify: `CLAUDE.md`
- Modify: `docs/architecture.md`
- Modify: `test/floor/floor.lock.json`
- Modify: `core/.manifest.json`
- Modify: `workflows/.manifest.json`
- Modify: `plugins/engineering/.manifest.json`
- Modify: `plugins/backend/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/content/76-branch-finish.pin.mjs`

Vượt trần 5 file: sửa cơ học.

**Interfaces:**
- Consumes: kết quả Task 1–6
- Produces: không có

- [ ] **Step 1:** Thêm ba case (`runs: 3`, tag `routing`, một `skill-<id>`, có grader tính điểm ngoài `tool_used: Skill`); `coverage-pending.json` về `pending: []`.
- [ ] **Step 2:** `README.md`, `README_VI.md`, `CLAUDE.md`, `docs/architecture.md`, mô tả `core/.manifest.json`: thêm `branch-finish`.
- [ ] **Step 3:** Bump `core` 1.61.0, `workflows` 3.29.0, `engineering` 2.26.0, `backend` patch; `npm run build`; `node cli/lib/versions.mjs --lock` (báo đơn vị nào còn cần bump thì bump).
- [ ] **Step 4:** `node scripts/floor-score.mjs` → `total` ≤ 46750, cập nhật `floor.lock.json`.
- [ ] **Step 5:** `node test/validate.mjs` → 0 fail.
- [ ] **Step 6:** Commit.
