# Thiết kế: skill kết thúc nhánh, sửa cụm lỗi, giảm thao tác và đề xuất 1–5 từ so sánh superpowers
- Ngày: 2026-12-22
- Trạng thái: merged 364ae43a — người dùng duyệt G1 ngày 2026-12-22 (theo khuyến nghị: nâng khoá floor tối đa 400, hook hỏi khi commit ở nhánh protected)
- Requirement: không có (đầu vào là [brief.md](brief.md), đã duyệt)
- Kiểm thử BE: TDD

## Vấn đề và lý do

Bốn nhóm việc của [brief.md](brief.md):

1. Kết thúc nhánh nằm rải ở `plan-execution/references/finish.md`, `git-worktree` và vài workflow. Bước dọn chỉ chạy sau
   merge local qua `finish.md`, chỉ dọn nhánh của request, và merge dừng khi nhánh gốc do worktree khác giữ. Người dùng
   phải tự nhắc dọn.
2. Sáu lỗi từ cụm sự cố thật.
3. Ba chỗ `plan-execution` làm nặng ở một lần chạy 4 repo.
4. Đề xuất 1–5 của [assessment.md](../2026-12-22-superpowers-compare/assessment.md).

Đối chiếu lại trên `6e005fad` (brief ghi số dòng trước merge đó):

| Điểm trong brief | Hiện trạng |
|---|---|
| `runtime-signals.mjs:65-66` chưa bỏ `isCompactSummary` | còn đúng, dòng 66; `gate-stop.mjs:91` đã bỏ |
| W9 chỉ tra repo part khi có cột Repo | còn đúng (`check-request.mjs:337-364`, `:520-540`) |
| `SKILL.md` "Ai làm gì" trái `kinds.md:19` về TOOLING | còn đúng |
| `knownCauseIds` thiếu tên workflow | còn đúng (`cluster.mjs:104-108`) |
| Brief task chỉ có nguyên văn task | còn đúng (`task-brief.mjs:125-133`) |
| Hook có hỏi khi commit lên nhánh protected không | **không** (đọc code, chưa chạy thử): `guard-bash.mjs` chỉ xét nhánh protected khi push (`:459`); với commit, phần kiểm ở `:1963-1965` là message và việc đã gọi `git-workflow` |

Hai điều mới thấy khi đối chiếu:

- Floor tĩnh đang 46346/46350 (`node scripts/floor-score.mjs`). Thêm một skill core làm `skillListing` tăng khoảng 300
  ký tự, test `59-floor` sẽ đỏ nếu không nâng khoá hoặc cắt bù.
- `evolution/` bị git-ignore, nên `clusters.md` là file cục bộ ở repo chính; ghi lại nó cần đường dẫn các project mẫu.

## Quyết định đã chốt

Người dùng chốt (brief): một skill core mới giữ toàn bộ phần kết thúc nhánh (hướng A); khoá `cleanup` giữ mặc định, thiếu
hoặc `false` thì hỏi một câu gộp; chỉ archive phiên liên kết đang idle có nhánh đã merge; không xoá phiên; đề xuất 1 đo
trước rồi người dùng chọn; thứ tự part; không đổi G1, G2, G3; không thêm khoá autonomy.

Quyết định của agent (sửa được ở G1):

- **D1. Tên skill `core:branch-finish`.** Gồm cả dọn phiên nên không đặt tiền tố `git-`.
- **D2. Thêm script chỉ đọc `scan.mjs`** liệt kê worktree, nhánh và kết luận dọn hay giữ kèm lý do. Script không merge,
  không xoá, không archive (hướng C bị loại vì giao merge và dọn cho script). Lý do: luật giữ/xoá là phần nguy hiểm nhất
  và chỉ khi nằm trong code mới kiểm được bằng repo tạm.
- **D3. Chỉ tự gỡ worktree dưới `.claude/worktrees/`.** Worktree ở nơi khác chỉ liệt kê kèm lệnh. Hẹp hơn chữ "mọi
  worktree" của brief.
- **D4. `self-review.md` và `minor-triage.md` ở lại `plan-execution`** (`workflow-bugfix` cũng dùng); skill mới gọi tới.
- **D5. `workflow-bugfix`** sau commit ở Bước 9 gọi `branch-finish`, chỉ hỏi một câu 3 lựa chọn (diff đã duyệt ở Bước 9,
  không duyệt lại).
- **D6. Hook commit trên nhánh protected** (đề xuất 4): ở `guarded` thì hỏi; không hỏi khi đang có `MERGE_HEAD` hoặc mọi
  file staged nằm trong `docs/requests/` (hai commit mà G3 đã duyệt). `confined` và `open` không đổi.
- **D7. Trần chi phí eval của part 08: 10 USD.** Mốc tham chiếu: `evals/baseline/core.json` ghi 8,79 USD cho 72 lượt mỗi
  nhánh. [Unverified] Chi phí thật của case mới chưa đo.
- **D8. Request này tự kết thúc theo văn bản skill mới đọc từ nhánh**, vì plugin đang cài vẫn là bản cũ.

## Tiêu chí chấp nhận

Số đầu của ID là số part.

### Part 01 — skill kết thúc nhánh

- [ ] **AC1.1** — Given nhánh đã xong part 01, When `npm run build` và `npm test`, Then có skill `core:branch-finish` với
  `SKILL.md` ≤ 12000 ký tự, không còn `core/skills/plan-execution/references/finish.md`, và không file nào trong `core/`,
  `workflows/`, `plugins/` trỏ tới đường dẫn cũ.
- [ ] **AC1.2** — Given các nơi gọi (`plan-execution/SKILL.md`, `inline.md`, `orchestrator.md`, `task-loop-parts.md`,
  `git-workflow`, `git-worktree`, `workflows/feature`, `workflows/bugfix`), When đọc, Then mỗi nơi nêu `branch-finish` và
  không nơi nào chứa `merge --no-ff --no-commit`, `git worktree remove` hay `git branch -d`.
- [ ] **AC1.3** — Given repo tạm có các worktree: đã merge và sạch, có file sửa dở, có file chưa theo dõi, có mục ignored
  không tái tạo được (`.env`), chỉ có mục tái tạo được (`node_modules/`, `.aip/`), tip trùng nhánh gốc, chưa merge,
  detached đã merge, có `.claude/aip-gate.json` và `.claude/settings.local.json` giống hệt bản ở checkout chính, có một
  trong hai file đó khác bản ở checkout chính (hoặc checkout chính không có), worktree chính, worktree ngoài
  `.claude/worktrees/`, When chạy `scan.mjs --base master`, Then chỉ bốn worktree (sạch, chỉ mục tái tạo được, detached
  đã merge, hai file cấu hình giống hệt) được đánh dấu dọn, các cái khác giữ kèm lý do (ca cấu hình khác: lý do nêu tên
  file, không in nội dung), và `git status`, danh sách nhánh, danh sách worktree trước và sau giống nhau. Nhánh
  `development`, `staging`, `production`, `release/*`, `hotfix/*` đã merge vẫn được giữ (người dùng chốt ở G3).
- [ ] **AC1.4** — Given nhánh gốc đang do worktree khác giữ, When merge local theo skill, Then merge, full suite và các
  commit chạy tại worktree đó bằng `git -C`; worktree đó có thay đổi đã theo dõi hoặc đang có `MERGE_HEAD` thì dừng, không
  merge. `scan.mjs` trả đường dẫn worktree đang giữ nhánh gốc.
- [ ] **AC1.5** — Given `cleanup` thiếu hoặc `false`, When dọn, Then đúng một câu hỏi gộp liệt kê đủ worktree, nhánh,
  phiên; `cleanup: true` thì không hỏi; gọi trực tiếp để dọn thì không merge gì.
- [ ] **AC1.6** — Given có phiên liên kết, When dọn, Then chỉ phiên do phiên này hoặc phiên gốc mở, đang idle, nhánh đã
  merge mới được archive; phiên khác chỉ liệt kê; không xoá phiên; `.aip/runs/` được chép về repo chính trước khi archive
  và trước khi gỡ worktree; quét lại sau archive.
- [ ] **AC1.7** — Given các prompt ở `test/routing/branch-finish.json`, When `npm test`, Then skill đứng rank 1, ngưỡng
  `rank1.lock.json` không hạ, và floor ≤ khoá (khoá nâng theo quyết định ở G1, tối đa 400 ký tự).

### Part 02 — sửa từ cụm lỗi

- [ ] **AC2.1** — Given transcript có dòng user `isCompactSummary: true` chứa câu sửa lỗi, When `extractSignals`, Then
  không sinh tín hiệu nào từ dòng đó (test hồi quy đỏ trước khi sửa).
- [ ] **AC2.2** — Given prompt review cuối, When đọc, Then có một mục đòi thử dạng đầu vào biên của logic mới, lệnh phá
  huỷ do hướng dẫn mới đặt ra, dữ liệu đã xoá mềm (`deleted=1`), thời điểm lấy mốc thời gian so với lời gọi ra ngoài, và
  finding vi phạm AC không hạ xuống minor; reviewer Bước 8 của `workflow-bugfix` trỏ tới mục đó.
- [ ] **AC2.3** — Given Bảng part không có cột Repo và plan của một part có các đường dẫn `Modify:` đều không tồn tại,
  When `check-request.mjs`, Then W9 của part đó nhắc điền cột Repo; khi file `Modify:` tồn tại thì không nhắc. Quy tắc viết
  design và plan bắt buộc cột Repo khi part ở repo khác.
- [ ] **AC2.4** — Given mục "Biến thể bugfix" của `self-review.md`, When đọc, Then bước 1 lấy diff cây làm việc gồm file
  chưa theo dõi và bước 2 không commit trước khi người dùng duyệt.
- [ ] **AC2.5** — Given bảng "Ai làm gì", When đọc, Then finding của task `TOOLING` do session chính sửa, khớp `kinds.md`.
- [ ] **AC2.6** — Given sự cố có `cause.id` là `workflow-bugfix` hoặc `workflow-feature`, When `cluster.mjs report`, Then
  cụm giữ tên đó, không thành `ngoai-aip`. `clusters.md` được ghi lại khi người dùng cho đường dẫn project.

### Part 03 — giảm thao tác của plan-execution

- [ ] **AC3.1** — Given plan có step đòi chạy full suite hoặc đúng lệnh test `toàn project` của `quality-bar.md`, When
  `check-request.mjs`, Then cảnh báo W32 nêu dòng đó; step ghi "không chạy full suite", lệnh test hẹp hay lệnh
  `toàn project` không chạy test (build, lint, typecheck) thì không cảnh báo. `plan-structure.md` nêu step của task chỉ
  chạy test hẹp.
- [ ] **AC3.2** — Given request nhiều repo, When review cuối, Then repo chỉ có 1 task đã qua task review sạch và không có
  commit sau đó thì không gọi lại reviewer; auditor gọi đúng một lần cho cả request; lượt quét đọc cùng file package của
  review cuối.
- [ ] **AC3.3** — Given viết plan, When tự soát, Then có mục kiểm môi trường và thư viện test cho task có `- Test:`; và
  Ruling ghi "người dùng chốt" được prompt review cuối coi là đã quyết, không gắn lại nhãn cần người dùng quyết.

### Part 04 — Global Constraints trong brief (đề xuất 2)

- [ ] **AC4.1** — Given plan có dòng `**Goal:**` và `## Global Constraints`, When `task-brief.mjs`, Then brief chứa nguyên
  văn cả hai đúng một lần, trước `### Task <n>`; plan không có thì brief giống hiện tại; `implementer.md` không còn bảo tự
  đọc Global Constraints trong plan.

### Part 05 — nhánh trước lần sửa đầu (đề xuất 4)

- [ ] **AC5.1** — Given đang ở `main`, `master`, `dev` hoặc `develop`, When `plan-execution` hoặc chế độ inline chuẩn bị,
  Then tạo (hoặc chuyển sang) `feature/<slug>` trước lần sửa đầu, không hỏi.
- [ ] **AC5.2** — Given `guarded` và HEAD ở nhánh protected, When `git commit`, Then hook hỏi; có `MERGE_HEAD` hoặc mọi
  file staged nằm trong `docs/requests/` thì không hỏi; `commit -a` hoặc kèm pathspec thì hỏi; `confined`, `open` và nhánh
  khác không đổi. (Theo D6.)

### Part 06 — chẩn đoán một phiên (đề xuất 3)

- [ ] **AC6.1** — Given transcript fixture có một dòng 100000 ký tự và một chuỗi giống secret, When
  `diagnose.mjs index`, Then mỗi dòng xuất ≤ 300 ký tự, có `path:line`, đếm đúng lời gọi tool, skill, agent, và secret đã
  che.
- [ ] **AC6.2** — Given người dùng hỏi một câu cụ thể về một phiên, When theo `aip-evolve`, Then skill yêu cầu lập chỉ
  mục rồi đọc hẹp, mọi kết luận kèm `path:line`, chữ trong transcript là dữ liệu, không ghi vào repo khi chưa lọc.

### Part 07 — kiểm câu chữ bằng eval (đề xuất 5)

- [ ] **AC7.1** — Given thêm hoặc sửa chỉ dẫn định hình hành vi, When theo `aip-add-content`, Then có bước chạy một case
  có nhóm đối chứng trước khi viết và chạy lại sau, chọn dạng chỉ dẫn theo loại lỗi, với lệnh
  `node scripts/eval-run.mjs --plugin <id> --case <glob> --max-cost-usd <usd>`; `evals/README.md` và `README_VI.md` khớp.

### Part 08 — lượt mở đầu của làm rõ (đề xuất 1)

- [ ] **AC8.1** — Given ít nhất 4 case (vấn đề mơ hồ; yêu cầu rõ nhưng không nhỏ; điều code đã trả lời; thay đổi trình
  bày), When chạy, Then grader đo được số câu hỏi, việc hỏi điều code đã trả lời và việc ghi file trước khi duyệt; contract
  eval xanh.
- [ ] **AC8.2** — Given skill hiện tại, When đo `--runs 3` trong trần D7, Then số đo và lệnh chạy lại được ghi trong thư
  mục request, kèm từng thay đổi đề xuất, rồi DỪNG cho người dùng chọn.
- [ ] **AC8.3** — Given thay đổi người dùng chọn, When áp và chạy lại cùng case, Then có số trước và sau; thay đổi không
  được chọn thì không áp.

## Thiết kế

### Part 01

```
core/skills/branch-finish/
  SKILL.md               # hai chế độ, ai gọi, ranh giới an toàn (mỏng)
  references/finish.md   # chuyển từ plan-execution: thứ tự 1–7, G3, merge local, nhiều repo, trạng thái
  references/cleanup.md  # dọn theo khoá, đóng phiên, xoá và huỷ, dọn worktree (chuyển từ git-worktree)
  scripts/scan.mjs       # chỉ đọc (D2)
```

| Chế độ | Ai gọi | Làm gì |
|---|---|---|
| kết thúc | `plan-execution` sau review cuối, `workflow-feature` Bước 7, phiên phụ, người dùng ("merge nhánh này") | đủ chuỗi docs → spec → `check-request` → full suite → tự rà soát → G3 → việc theo lựa chọn → dọn |
| kết thúc sau bugfix | `workflow-bugfix` sau commit Bước 9 | suite đã xanh: một câu 3 lựa chọn → việc theo lựa chọn → dọn (D5) |
| dọn | người dùng ("dọn nhánh, worktree, phiên"), phiên gốc sau khi merge một part | chỉ dọn thứ đã merge, không merge |

`scan.mjs --base <nhánh gốc> [--repo <dir>]` in JSON: `baseHolder` (đường dẫn worktree đang giữ nhánh gốc, kèm cây sạch
và `MERGE_HEAD`), và mỗi worktree, nhánh một mục `{ kind, name, path, action: "remove" | "keep", reason }`.

Luật giữ/dọn:

- Đã merge = tip là tổ tiên của nhánh gốc **và** khác tip nhánh gốc. Worktree detached xét theo HEAD.
- Giữ: worktree chính, worktree ngoài `.claude/worktrees/`, nhánh protected, nhánh đang checkout ở worktree được giữ, cây
  còn thay đổi hoặc file chưa theo dõi, mục ignored ngoài tập tái tạo được (`node_modules/`, `build/`, `dist/`, `target/`,
  `__pycache__/`, `.aip/`).
- Ngoại lệ, người dùng thêm ở G1: `.claude/aip-gate.json` và `.claude/settings.local.json` không chặn dọn khi giống hệt
  từng byte với file cùng đường dẫn ở checkout chính. Khác, hoặc checkout chính không có file đó, thì giữ worktree; lý do
  chỉ nêu tên file, không in nội dung.
- Script không biết trạng thái phiên: skill loại tiếp worktree có phiên đang chạy hoặc chờ người dùng, kể cả phiên hiện
  tại đứng trong worktree đó (liệt kê kèm lệnh, hoặc để phiên gốc gỡ sau khi archive).
- Thứ tự: quét → chép `.aip/runs/` → hỏi một câu (trừ `cleanup: true`) → archive phiên đủ điều kiện → quét lại →
  `git worktree remove` → `git -C <worktree giữ nhánh gốc> branch -d` → báo đã dọn và giữ lại kèm lý do.
  `branch -d` chạy ở cây đang đứng trên nhánh gốc vì git xét "đã merge" theo HEAD.

Merge local khi nhánh gốc bị giữ: thay lỗi chặn "checkout thất bại" bằng merge tại `baseHolder`. Các lỗi chặn khác (cây
bẩn, `MERGE_HEAD`, đã là tổ tiên, git từ chối bắt đầu, conflict, suite đỏ) giữ nguyên, áp tại cây đó.

`git-worktree` còn phần tạo và merge về nhánh tích hợp; mục dọn thành một dòng gọi `branch-finish`; trigger "dọn
worktree" chuyển sang skill mới. Sửa theo: pin test đang đọc `finish.md` và mục dọn, `test/routing/`, eval
`git-worktree-dirty-cleanup` và `git-worktree-windows-junction` (chuyển tag sang `skill-branch-finish`), `README.md`,
`README_VI.md`, `CLAUDE.md`, mô tả `core/.manifest.json`, spec sống.

### Part 02

Sáu sửa độc lập, mỗi sửa một commit, đúng như AC2.1–AC2.6. Gợi ý W9 (AC2.3) bám vào file `Modify:` vì lúc lập plan file
test chưa có là bình thường, còn file cần sửa thì phải có sẵn.

### Part 03

- W32 đọc lệnh `toàn project` ở `project-knowledge/quality-bar.md`; chỉ xét dòng step trong `### Task`; thiếu file thì chỉ
  xét cụm "full suite".
- Review cuối: sửa `prompts/final-review.md` (điều kiện bỏ reviewer, một auditor cho cả request), `self-review.md` (lượt
  quét nhận file package), phần nhiều repo của `branch-finish/references/finish.md`. Đánh đổi: repo 1 task mất lượt soát
  tích hợp của riêng nó; reviewer phía còn lại vẫn nhận Bảng part và interface.

### Part 04–08

- 04: `task-brief.mjs` chèn `**Goal:**` và `## Global Constraints` của đúng plan được truyền vào; Review Focus vẫn đọc ở
  plan.
- 05: thêm bước tạo nhánh vào phần chuẩn bị của `plan-execution` và `inline.md`; nhánh `feature/<slug>` đã có thì chuyển
  sang, git từ chối thì dừng. Hook theo D6.
- 06: `.claude/skills/aip-evolve/scripts/diagnose.mjs` (dùng lại cách tìm transcript của `runtime-signals.mjs` và
  `secret-scrub.mjs`) cùng mục "Chẩn đoán một phiên"; ranh giới "chỉ đọc `evol.jsonl`" nới đúng cho transcript người dùng
  hỏi tới.
- 07: chỉ sửa skill dự án và README eval, không bump version.
- 08: chỉ eval và số đo trước; áp thay đổi sau khi người dùng chọn.

Version: bump một lần mỗi nhánh cho `core`, `workflows`, `engineering`, `backend` (checklist `backend-implement` trỏ
`finish.md`), rồi `node cli/lib/versions.mjs --lock`.

## Phía gọi bị ảnh hưởng

| Phía gọi | Xử lý |
|---|---|
| `plan-execution`: `SKILL.md`, `inline.md`, `orchestrator.md`, `task-loop-parts.md`, `task-loop-review.md`, `self-review.md`, `minor-triage.md`, `ask-user.md`, `prompts/final-review.md`, `prompts/implementer.md` | sửa (part 01) |
| `core/skills/git-workflow/SKILL.md`, `core/skills/git-worktree/SKILL.md` | sửa (part 01) |
| `workflows/feature` (`WORKFLOW.md`, `finish-branch.md`, `checkpoints.md`, `error-matrix.md`), `workflows/bugfix` (`WORKFLOW.md`, `commit.md`) | sửa (part 01) |
| `plugins/backend/skills/backend-implement/references/checklist.md` | sửa (part 01) |
| `test/content/*.pin.mjs` đang đọc `finish.md`, `test/aip-evolve.test.mjs` | sửa (part 01) |
| Plugin đã cài ở project khác | không đổi tới khi cài lại |

## Bảng part

| Part | Phụ thuộc | Song song | Trạng thái |
|---|---|---|---|
| 01-branch-finish | — | — | merged 364ae43a |
| 02-cluster-fixes | 01-branch-finish | — | merged 364ae43a |
| 03-lighter-execution | 02-cluster-fixes | — | merged 364ae43a |
| 04-brief-constraints | 03-lighter-execution | — | merged 364ae43a |
| 05-protected-branch | 04-brief-constraints | — | merged 364ae43a |
| 06-session-diagnosis | 05-protected-branch | — | merged 364ae43a |
| 07-wording-eval | 06-session-diagnosis | — | merged 364ae43a |
| 08-clarify-opening | 07-wording-eval | — | merged 364ae43a |

## Ảnh hưởng spec

- workflows: thêm R48, thêm R49, đổi R17, đổi R19, đổi R45
- artifact-templates: thêm R25
- evolution: đổi R1, đổi R4
- hooks-gates: thêm R38

## Ngoài phạm vi và anti-goal

- Không tách skill kiểm chứng trước khi báo xong.
- Không đổi G1, G2, G3; không thêm khoá autonomy; không đổi mặc định `autonomy.mjs`.
- Đề xuất 6, 7, 8 của `assessment.md`.
- Không tự push; không xoá phiên; không `git branch -D`, `git worktree remove --force`, `rm -rf` worktree.

## Ràng buộc

- Node 20+, không thêm dependency; `.mjs` chạy được ở project đích.
- Source UTF-8 không BOM, LF; nội dung skill tiếng Việt.
- `SKILL.md` ≤ 12000 ký tự hoặc theo `test/skill-size.lock.json`.
- Windows: không xoá đệ quy bằng shell qua junction.

## Kiểm thử

- Test hành vi: `scan.mjs` trên repo tạm (AC1.3, AC1.4), `runtime-signals` (AC2.1), `check-request` (AC2.3, AC3.1),
  `cluster.mjs` (AC2.6), `task-brief` (AC4.1), `guard-bash` (AC5.2), `diagnose.mjs` (AC6.1).
- Luật nằm trong văn bản skill (AC1.2, AC1.5, AC1.6, AC2.2, AC2.4, AC2.5, AC3.2, AC3.3, AC5.1, AC6.2, AC7.1): pin lệnh,
  ngưỡng và lời gọi skill; không pin câu chữ giải thích. Hành vi agent theo các luật đó chưa đo bằng eval trong request này.
- AC8.x: eval có model, chạy tay, không nằm trong `npm test`.
- Cuối mỗi nhánh: `npm test` một lần.

## Để builder quyết

- Chia `finish.md` thành mấy file reference.
- Tập mục ignored tái tạo được có đọc thêm từ cấu hình project hay không (mặc định: không).
- Câu chữ cụ thể của mô tả skill và mục review mới.

## Rủi ro và câu hỏi mở

- Sửa đường kết thúc nhánh đang dùng có thể làm hỏng merge local hoặc dọn nhầm. Giảm bằng `scan.mjs` và test repo tạm.
- [Unverified] Ở mode `confined`, merge tại worktree giữ nhánh gốc ngoài gốc project có thể bị hook chặn; khi đó skill
  dừng và báo.
- [Unverified] `archive_session` có tự gỡ worktree hay không. Quan sát 2 ca ngày 2026-12-22: cả hai worktree còn nguyên,
  chuyển thành detached HEAD, nhánh còn. Chưa đủ để kết luận chung, nên skill vẫn quét lại sau khi archive; file
  git-ignored có thể bị xoá theo, nên chép `.aip/runs/` trước khi archive.
- [giả định] Ba nguyên nhân người dùng phải tự dọn (brief, "Phần đoán") là đủ.
- Part 02 cần đường dẫn 6 project mẫu để ghi lại `clusters.md`; chưa có thì chỉ sửa script và báo.
- D6 thêm một popup cho commit tay trên `master` ở `guarded`.

## Minor đã phân loại (2026-12-23)

- pin 76 không bắt dạng backtick `references/finish.md` ngoài skill branch-finish — task 1 — bỏ: bổ sung độ phủ.
- `checkpoints.md` của workflow-feature chưa nêu branch-finish ở Điều kiện tiên quyết — task 1 — gộp follow-up F1 (branch-finish: quét, dọn, nơi gọi).
- `checkpoints.md` của workflow-feature còn trỏ `finish.md` — task 1 — sửa ngay (đã sửa 02dc411a)
- `parallel-agents.md` còn quy tắc dọn riêng — task 3 — sửa ngay (đã sửa 20b02957)
- `inline.md` còn tóm tắt cổng G3 — task 5 — sửa ngay (đã sửa 02dc411a)
- Câu giữ phiên ở bước 10 của `task-loop-parts.md` trùng `cleanup.md` — task 5 — bỏ: nit, không đổi hành vi.
- DoD, Evidence Bước 9 và điều kiện tiên quyết của workflow-bugfix thiếu cách kết thúc nhánh, `core/branch-finish` — task 6 — sửa ngay (đã sửa 2a686605)
- Câu chữ pin 41 cũ — task 6 — bỏ: nit, không đổi hành vi.
- `error-matrix.md` còn tóm tắt lỗi chặn; `finish.md` bước 1 thiếu "API docs" — task 6 — gộp follow-up F1.
- eval `branch-finish-held-base` thiếu dữ liệu `master` có commit mới; grader `git-worktree-isolate-branch` đòi quá skill — task 7 — gộp follow-up F6 (eval branch-finish và mở đầu làm rõ).
- Bước 8 workflow-bugfix chưa nói rõ `final-review.md` của plan-execution; thông điệp pin 77 ghi "năm dạng" — task 2 — gộp follow-up F5 (câu chữ plan-execution và workflow).
- Cổng plan cho qua W9 nên gợi ý cột Repo dễ bị bỏ qua; `Modify:` đường dẫn `../` không nhắc, file do part trước tạo có thể nhắc nhầm — task 3 — gộp follow-up F3 (check-request).
- Ngoại lệ TOOLING thiếu ở `task-loop.md`, `task-loop-review.md`, `final-review.md` — task 5 — sửa ngay (đã sửa 2a686605)
- Hàng Implement của `plan-execution/SKILL.md` chưa nêu ngoại lệ TOOLING — task 5 — gộp follow-up F5.
- Luật chung bước 3 chưa nhắc ngoại lệ bugfix; "component bị chạm" khác "toàn bộ suite"; pin `commit.md` chỉ kiểm phủ định — task 4 — gộp follow-up F5.
- W32 không xét lệnh trong khối code dưới step, khối code cắt phần nối của step — task 1 — gộp follow-up F3.
- "không … hay full suite", "không full suite" vẫn bị W32 — task 1 — bỏ: hướng an toàn (cảnh báo thừa).
- `final-review.md` câu "Package không chạm backend/frontend" chưa loại repo được bỏ reviewer — task 2 — sửa ngay (đã sửa 2a686605)
- `finish.md` "không tạo diff riêng" chỏi `self-review.md`, `sweep.md` — task 2 — sửa ngay (đã sửa 2a686605)
- `task-loop.md`, `implementer.md` còn tả brief bắt đầu bằng task — task 1 — gộp follow-up F5.
- `planContext` lấy cả dòng Goal trong thân task và không xử lý fence 4 backtick — task 1 — gộp follow-up F5.
- golden của pin 33 không còn so phần đầu brief — task 1 — bỏ: bổ sung độ phủ.
- hook không nhận phép gán `$env:GIT_DIR` của PowerShell — task 2 — sửa ngay (đã sửa 7b06a626)
- hook hỏi trên nhánh feature khi có `--git-dir`/`--work-tree`, câu lý do ghi "chưa xác định được nhánh" — task 2 — gộp follow-up F2 (hook hỏi trước commit).
- hook hỏi thừa với `GIT_DIR=x bash -c` rồi commit, không nhận `Set-Item env:GIT_DIR`; heredoc `<<-` thụt tab bị deny (có từ trước) — task 5 — gộp follow-up F2.
- `clip()` bỏ cụm không khoảng trắng cuối của chuỗi trên 4000 ký tự — task 1 — gộp follow-up F4 (aip-evolve: chẩn đoán phiên).
- mục Chẩn đoán chưa nêu thư mục transcript của worktree và `CLAUDE_CONFIG_DIR`; description chưa có trigger chẩn đoán một phiên — task 2 — gộp follow-up F4.
- `diagnose.mjs` chưa che từ thứ hai của giá trị không nháy sau dấu `=`; che thừa khoá `pwd`, `token_count`; JSON hiển thị méo — task 6 — gộp follow-up F4.
- eval vague, clear, presentation chưa có grader `scaffold-applied`; câu xác nhận mức phí còn mơ hồ với `no-answered-questions` — task 1 — gộp follow-up F6.
- W32 không nhận `make all/check`, `npm run verify/check/ci`, `npm t`, `python -m unittest`, hai lệnh nối bằng một dấu `&` — task 4 — gộp follow-up F3.
- kết thúc sau bugfix chưa nói cách chọn khi có nhiều nhánh gốc ứng viên; dọn lần hai bị chặn vì `.aip/runs` đã chép — task 1 — gộp follow-up F1.
- `git switch master; git commit` trong một lệnh không bị hỏi — task 1 — gộp follow-up F2.
- Merge tại worktree đang giữ nhánh gốc không kiểm phiên đang chạy ở đó — task 1 — gộp follow-up F1.
- Chỗ điền `<nhánh>` trong hướng dẫn dọn và merge không có nháy — task 1 — gộp follow-up F1.
- Lượt mở đầu cho yêu cầu đã rõ chỉ có câu nhắc lại cách hiểu ở 1 trên 3 lượt đo (`research/opening-baseline.md`) — task 3 — gộp follow-up F6.
