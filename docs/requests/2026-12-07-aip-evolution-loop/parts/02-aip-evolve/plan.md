# Part 02 — Skill aip-evolve và clusters.md: Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** thêm skill dự án `aip-evolve` (không ship) gom `evol.jsonl` của nhiều project thành `evolution/clusters.md` đã lọc, có lệnh đóng cụm kiểm được; thêm tab "Lỗi của aip" vào trang `aip status --review` (đã có từ request closure-hygiene; người dùng chốt làm tab ngày 2026-12-08).
**Architecture:** hai module Node thuần trong `.claude/skills/aip-evolve/scripts/`: `sanitize.mjs` (bộ lọc trước khi ghi) và `cluster.mjs` (đọc, gom, xếp hạng, ghi, đóng cụm); `cluster.mjs` dùng `validateLines` và `loadTaxonomy` của `core/skills/plan-execution/scripts/evol.mjs` để chỉ nhận dòng hợp lệ. Quy trình ba bước (gom cụm, tìm nguyên nhân, đề xuất sửa cục bộ) nằm ở `SKILL.md`.
**Tech Stack:** Node 20+ ESM không dependency; test theo mẫu `test/evol.test.mjs`, fixture dưới `test/fixtures/aip-evolve/`.
**Spec:** ../../design.md
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `.claude/skills/aip-evolve/scripts/cluster.mjs` | `readProjects`, `clusterIncidents`, `renderClusters`, `writeClusters`, `closeCluster`, CLI `report`/`write`/`close` | Task 1, Task 2, Task 3 |
| `.claude/skills/aip-evolve/scripts/sanitize.mjs` | `sanitizeText`, `buildRepoFiles`: bỏ tên project, đường dẫn, backtick, tên file lạ | Task 2 |
| `test/aip-evolve.test.mjs` | Test `cluster.mjs`, `sanitize.mjs`, AC4.1 | Task 1, Task 2, Task 3, Task 4 |
| `test/fixtures/aip-evolve/alpha-shop/docs/requests/*/evol.jsonl`, `test/fixtures/aip-evolve/beta-bank/docs/requests/*/evol.jsonl` | Hai project mẫu có tên project, đường dẫn, tên file trong `evidence`, backtick trong `proposal` | Task 1 |
| `package.json` | Thêm `node test/aip-evolve.test.mjs` vào script `test` | Task 1 |
| `.claude/skills/aip-evolve/SKILL.md` | Quy trình ba bước ACE, bước lọc, đóng cụm, brief nháp qua `brainstorming`, ranh giới | Task 4 |
| `test/content/60-aip-evolution-loop.pin.mjs` | Pin nội dung AC4.7 trong `SKILL.md` | Task 4 |
| `cli/lib/review.mjs` | `readClusters`, khoá `aipErrors` của model, tab "Lỗi của aip" (text và HTML) | Task 5 |
| `test/review.test.mjs` | Test tab "Lỗi của aip" (AC5.1) | Task 5 |
| `docs/requests/2026-12-07-aip-evolution-loop/design.md` | Ghi tab đã làm (AC5.1), AC5.2 không áp | Task 6 |
| `docs/specs/evolution/spec.md` | Thêm R4, R5, hàng lịch sử | Task 6 |
| `CLAUDE.md` | Nêu `.claude/skills/aip-evolve/`, `evolution/` (không ship) và tab "Lỗi của aip" | Task 6 |

## Global Constraints
- Đầu vào của `cluster.mjs` chỉ là `<project>/docs/requests/*/evol.jsonl`; không đọc file nào khác của project, không chép file nào vào repo aip; ít hơn hai `--project` thì thoát 1.
- Dòng không qua `validateLines` (kèm `loadTaxonomy`) bị bỏ qua và đếm vào `skippedFiles`; không làm lỗi cả báo cáo.
- Xếp hạng: điểm cụm = số sự cố × trọng số mức (`critical` 9, `major` 3, `minor` 1), giảm dần; cụm khoá theo cặp (`category`, `cause.id`); id cụm là `<category>:<cause.id>`.
- Tỉ lệ bác theo loại; loại có từ 4 sự cố trở lên và tỉ lệ bác trên 50% thì gắn "sửa định nghĩa trước khi tin cụm".
- Tần suất theo `core` (trường `core` của dòng `measure` cùng file); `core: null` gom vào nhóm `không rõ`.
- Bộ lọc `sanitizeText`: bỏ tên project (tên thư mục `--project`) và băm của nó, đường dẫn tuyệt đối (Windows và POSIX) và tương đối có dấu `/` hoặc `\`, đoạn trong backtick, tên file có đuôi trừ khi trùng một đường dẫn có thật trong repo aip (`buildRepoFiles`: `core/`, `plugins/`, `workflows/`, `templates/`, `.claude/skills/`).
- Ghi: chỉ `evolution/clusters.md`; mặc định in bản xem trước, chỉ ghi khi có `--yes`; từ chối mọi đường dẫn đích khác; trạng thái cụm mặc định `mở`, giữ nguyên `đóng` đã có khi ghi lại.
- Đóng cụm: cụm phải trỏ tới một ca `evals/<plugin>/<case>/prompt.md` hoặc một check tất định (file test, `check-request.mjs`, hook) có thật trong repo, và `node scripts/eval-baseline.mjs compare --plugin <id>` thoát 0 (thoát 1 hoặc 2 coi là chưa đạt); thiếu một trong hai thì thoát 1 và file giữ nguyên.
- `.claude/skills/aip-evolve/` và `evolution/` không vào build hay gói npm; không đổi file nào dưới `core/`, `plugins/`, `workflows/` nên không bump version.
- Code Node thuần, UTF-8 không BOM, LF; comment tiếng Việt có dấu, 1–2 dòng, chỉ khi giải thích lý do. Văn bản cho người đọc bằng tiếng Việt có dấu.
- Mỗi lần gọi Bash một lệnh; commit qua `git-workflow` (`git commit -F`, header tiếng Anh, body tiếng Việt, không `Co-Authored-By`); không merge, không push.

## Review Focus
1. `sanitizeText` bỏ tên project, đường dẫn tuyệt đối và tương đối, backtick, tên file lạ; giữ tên file trùng đường dẫn thật trong repo (Task 2, `test/aip-evolve.test.mjs`).
2. `report` với một project thoát 1; dòng sai schema không làm hỏng báo cáo (Task 1).
3. `write --yes` chỉ tạo hoặc sửa đúng `evolution/clusters.md`, không có tên project hay băm tên project trong file (Task 2).
4. `close` thoát 1 và file giữ nguyên khi thiếu ca eval hoặc check, hoặc `eval-baseline compare` không thoát 0 (Task 3).
5. Build và `npm run list` không chứa `aip-evolve` (Task 4).
6. Tab "Lỗi của aip" chỉ đọc `evolution/clusters.md`, không đọc `evol.jsonl`; không có file thì trang giữ bốn tab như cũ; ô lấy từ file được escape (Task 5).

### Task 1: Đọc, gom cụm, xếp hạng
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC4.2, AC4.3, AC4.6, AC6.3
**Files:**
- Create: `.claude/skills/aip-evolve/scripts/cluster.mjs`
- Create: `test/fixtures/aip-evolve/alpha-shop/docs/requests/2026-12-09-alpha/evol.jsonl`
- Create: `test/fixtures/aip-evolve/beta-bank/docs/requests/2026-12-10-beta/evol.jsonl`
- Modify: `package.json`
- Test: `test/aip-evolve.test.mjs`

**Interfaces:**
- Consumes: `loadTaxonomy`, `validateLines` của `core/skills/plan-execution/scripts/evol.mjs`
- Produces: `readProjects(dirs: string[]) -> { projects: [{ name, measures, incidents }], skippedFiles: number }`; `clusterIncidents(projects, taxonomy) -> { clusters: [{ id, category, causeId, count, score, safety, byCore }], rejectByCategory: [{ category, total, rejected, rate, suspect }] }`; CLI `node cluster.mjs report --project <dir> --project <dir>` (thoát 0, thoát 1 khi dưới hai project)

- [ ] **Step 1:** Tạo hai fixture hợp lệ theo schema v1 (mỗi file một dòng `measure` và vài `incident`; có cùng cặp `category` và `cause.id` ở cả hai project, một sự cố `confirm: bác`, hai giá trị `core` khác nhau, một dòng sai schema); viết `test/aip-evolve.test.mjs` và chạy `node test/aip-evolve.test.mjs`, thấy đỏ vì chưa có `cluster.mjs`. Các ca: (a) `report` với hai project gom đúng cụm, điểm bằng đếm × trọng số và xếp giảm dần (AC4.2); (b) một project hoặc không project thoát 1; (c) dòng sai schema vào `skippedFiles` mà báo cáo vẫn ra; (d) `rejectByCategory` đúng tỉ lệ, loại ≥ 4 sự cố và > 50% bác có `suspect: true`, loại 4 sự cố bác đúng 50% thì không (AC4.3); (e) `byCore` đếm theo `core`, `null` vào `không rõ` (AC4.6).
- [ ] **Step 2:** Tạo `cluster.mjs` với `readProjects` (chỉ đọc `docs/requests/*/evol.jsonl`), `clusterIncidents` và `main` cho `report`; trọng số và ngưỡng khai thành hằng đặt tên ở đầu file (quyết định 12 của design).
- [ ] **Step 3:** Thêm `node test/aip-evolve.test.mjs` vào script `test` của `package.json` (sau `evol.test.mjs`); chạy `node test/aip-evolve.test.mjs`, kỳ vọng thoát 0 và đủ ca xanh.
- [ ] **Step 4:** Commit qua `git-workflow`: `feat(evolution): add aip-evolve cluster report`.

### Task 2: Bộ lọc và ghi `clusters.md`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC4.4
**Files:**
- Create: `.claude/skills/aip-evolve/scripts/sanitize.mjs`
- Modify: `.claude/skills/aip-evolve/scripts/cluster.mjs`
- Test: `test/aip-evolve.test.mjs`

**Interfaces:**
- Consumes: `readProjects`, `clusterIncidents` (Task 1)
- Produces: `buildRepoFiles(root: string) -> Set<string>`; `sanitizeText(text: string, { projectNames: string[], repoFiles: Set<string> }) -> string`; `renderClusters(report, opts) -> string`; `writeClusters({ root, report, yes }) -> { path, preview }`; CLI `node cluster.mjs write --project <dir> --project <dir> [--yes]`. Bảng cụm trong `clusters.md` có đúng dòng tiêu đề `| Cụm | Điểm | Sự cố | Theo core | Trạng thái |`, mỗi cụm một dòng (`Cụm` là id `<category>:<cause.id>`, `Theo core` dạng `<core>: <n> · …`, `Trạng thái` là `mở` hoặc `đóng`); Task 3 và Task 5 đọc đúng dạng này.

- [ ] **Step 1:** Thêm vào `test/aip-evolve.test.mjs` và chạy, thấy đỏ. Các ca tham số hoá cho `sanitizeText`: tên project, băm tên project, đường dẫn Windows tuyệt đối, đường dẫn POSIX tuyệt đối, đường dẫn tương đối có `/`, đoạn trong backtick, tên file `Foo.java` bị bỏ, `finish.md` giữ khi `repoFiles` có đường dẫn kết thúc bằng `finish.md`. Ca `writeClusters` (thư mục aip tạm): không `yes` thì chỉ trả bản xem trước và không tạo file; có `yes` thì tạo đúng `evolution/clusters.md`, nội dung không chứa tên project, băm, đường dẫn hay backtick; `git status --porcelain` của thư mục tạm chỉ có file đó; đích khác `evolution/clusters.md` bị từ chối; ghi lại giữ nguyên cụm đã `đóng`.
- [ ] **Step 2:** Tạo `sanitize.mjs`: `buildRepoFiles` quét `core/`, `plugins/`, `workflows/`, `templates/`, `.claude/skills/` lấy đường dẫn tương đối chuẩn hoá `/`; `sanitizeText` áp các luật ở Global Constraints theo thứ tự backtick, đường dẫn, tên project, tên file.
- [ ] **Step 3:** Thêm `renderClusters` và `writeClusters` vào `cluster.mjs` và nhánh `write` của `main` (in xem trước, `--yes` mới ghi; đích cố định `evolution/clusters.md` dưới gốc repo aip, tạo thư mục `evolution/` khi cần). Mọi chuỗi từ `evidence`/`proposal` đi qua `sanitizeText` trước `renderClusters`.
- [ ] **Step 4:** Chạy `node test/aip-evolve.test.mjs`, kỳ vọng thoát 0; chạy `node test/pack-guard.test.mjs`, kỳ vọng thoát 0 (xác nhận `evolution/` vẫn bị chặn).
- [ ] **Step 5:** Commit qua `git-workflow`: `feat(evolution): add clusters.md writer with sanitizer`.

### Task 3: Đóng cụm kiểm được
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC4.5
**Files:**
- Modify: `.claude/skills/aip-evolve/scripts/cluster.mjs`
- Test: `test/aip-evolve.test.mjs`

**Interfaces:**
- Consumes: `writeClusters` và trạng thái cụm trong `evolution/clusters.md` (Task 2)
- Produces: `closeCluster({ root, clusterId, ref, plugin, run }) -> { closed: boolean, reason? }` với `run(cmd: string[]) -> { status: number }` tiêm được; CLI `node cluster.mjs close <clusterId> --ref <đường dẫn trong repo> --plugin <id>` (thoát 0 khi đóng, thoát 1 khi không)

- [ ] **Step 1:** Thêm ca vào `test/aip-evolve.test.mjs` và chạy, thấy đỏ. Ca (thư mục aip tạm có `evolution/clusters.md` mẫu, `run` giả): (a) `ref` trỏ `evals/<plugin>/<case>/prompt.md` có thật và `run` trả `status: 0` thì cụm thành `đóng`; (b) `ref` là file test có thật cũng được; (c) `ref` không tồn tại thì thoát 1, file `clusters.md` không đổi từng byte; (d) `ref` có thật nhưng `run` trả `status: 2` hoặc `1` thì thoát 1, file không đổi; (e) cụm không có trong file thì thoát 1.
- [ ] **Step 2:** Thêm `closeCluster` và nhánh `close` của `main`: kiểm `ref` nằm trong repo và tồn tại, gọi `node scripts/eval-baseline.mjs compare --plugin <id>` qua `run` (mặc định `execFileSync` mảng tham số, không shell), chỉ khi thoát 0 mới sửa dòng trạng thái của đúng cụm đó.
- [ ] **Step 3:** Chạy `node test/aip-evolve.test.mjs`, kỳ vọng thoát 0.
- [ ] **Step 4:** Commit qua `git-workflow`: `feat(evolution): add verifiable cluster close`.

### Task 4: Skill `SKILL.md` và kiểm không ship
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC4.1, AC4.7
**Files:**
- Create: `.claude/skills/aip-evolve/SKILL.md`
- Modify: `test/content/60-aip-evolution-loop.pin.mjs`
- Test: `test/aip-evolve.test.mjs`

**Interfaces:**
- Consumes: ba lệnh `report`, `write`, `close` của `cluster.mjs` (Task 1–3)
- Produces: skill dự án `aip-evolve` (không ship)

- [ ] **Step 1:** Viết `.claude/skills/aip-evolve/SKILL.md` (frontmatter `name`, `description` một câu hành động kèm `Dùng khi` và `Không dùng khi`): ba bước (1 gom cụm bằng `report`; 2 tìm nguyên nhân cho từng cụm đầu bảng bằng cách đọc skill, hook hoặc workflow mà `cause.id` trỏ tới; 3 đề xuất sửa cục bộ: gộp hoặc bỏ nội dung, kiểm bằng `npm run overlap`, không viết lại cả skill); bước lọc và bản xem trước trước khi `write --yes`; lệnh `close` và điều kiện; mỗi cụm người dùng chọn làm thì mở một brief nháp qua skill `brainstorming`; ranh giới: chỉ ghi `evolution/clusters.md`, không sửa skill không qua người duyệt, không gửi dữ liệu ra ngoài, project mẫu nằm trên máy người dùng.
- [ ] **Step 2:** Thêm vào `test/content/60-aip-evolution-loop.pin.mjs` các khẳng định AC4.7 (SKILL.md nêu `brainstorming`, `npm run overlap`, `evolution/clusters.md`, `--yes`); thêm vào `test/aip-evolve.test.mjs` ca AC4.1: `node cli/build.mjs --list` không in `aip-evolve` và không có đường dẫn nào chứa `aip-evolve` dưới `build/` khi thư mục này tồn tại.
- [ ] **Step 3 (đối chiếu khẳng định với code):** liệt kê mỗi lệnh, cờ và đường dẫn nêu trong `SKILL.md` (`report`, `write`, `close`, `--project`, `--yes`, `--ref`, `--plugin`, `evolution/clusters.md`, `eval-baseline.mjs compare`), đối chiếu với `cluster.mjs` và `scripts/eval-baseline.mjs` bằng grep, ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo task; sửa dòng lệch.
- [ ] **Step 4:** Chạy `node test/aip-evolve.test.mjs` và `node test/validate.mjs --build --only 60-aip`, kỳ vọng thoát 0.
- [ ] **Step 5:** Commit qua `git-workflow`: `docs(evolution): add aip-evolve skill`.

### Task 5: Tab "Lỗi của aip" trên trang review
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC5.1
**Files:**
- Modify: `cli/lib/review.mjs`
- Test: `test/review.test.mjs`

**Interfaces:**
- Consumes: `renderClusters` và dạng bảng cụm của `clusters.md` (Task 2)
- Produces: `readClusters(docsRoot: string) -> null | [{ id, score, count, byCore, status }]`; `buildReview(...)` trả thêm khoá `aipErrors` (`null` khi không có `<docsRoot>/evolution/clusters.md`)

- [ ] **Step 1:** Thêm ca vào `test/review.test.mjs` và chạy `node test/review.test.mjs`, thấy đỏ. Các ca: (a) không có `evolution/clusters.md` thì `aipErrors` là `null`, HTML giữ bốn tab, text không có dòng "Lỗi của aip"; (b) có file sinh bằng `renderClusters` của `cluster.mjs` từ hai fixture của Task 1 thì `aipErrors` đúng số cụm, id, điểm và trạng thái, HTML có tab thứ năm "Lỗi của aip" chứa các cụm đó, text có dòng `Lỗi của aip: <n>`; (c) có `docs/requests/*/evol.jsonl` mang một chuỗi đánh dấu trong `evidence` mà `clusters.md` không có thì JSON của model và HTML không chứa chuỗi đó; (d) ô lấy từ `clusters.md` có `<script>` thì HTML chỉ có bản đã escape.
- [ ] **Step 2:** Thêm `readClusters` (đọc duy nhất `<docsRoot>/evolution/clusters.md`, lấy các dòng của bảng cụm theo dòng tiêu đề của Task 2) và khoá `aipErrors` vào `buildReview`; `renderReviewText` thêm dòng khi khác `null`; `renderReviewHtml` thêm tab thứ năm chỉ khi khác `null`, lưới thẻ số theo số tab.
- [ ] **Step 3:** Chạy `node test/review.test.mjs` và `node test/aip-evolve.test.mjs`, kỳ vọng thoát 0.
- [ ] **Step 4:** Commit qua `git-workflow`: `feat(status): add aip errors tab to review page`.

### Task 6: Spec, design và CLAUDE.md
**Kind:** DOCS
**Ước lượng:** 20'
**Phủ AC:** AC5.1, AC5.2, AC6.2
**Files:**
- Modify: `docs/requests/2026-12-07-aip-evolution-loop/design.md`
- Modify: `docs/specs/evolution/spec.md`
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: kết quả Task 1–5
- Produces: không có

- [ ] **Step 1:** Sửa `design.md` mục "Part 02": ghi tab "Lỗi của aip" đã làm ở Task 5 vì `cli/lib/review.mjs` có mặt khi chạy part (AC5.1 đạt; AC5.2 không áp, theo quyết định của người dùng ngày 2026-12-08). Không sửa Bảng part (session chính sửa khi merge).
- [ ] **Step 2:** Thêm `evolution/R4` (skill `aip-evolve`: gom cụm, lọc, ghi duy nhất `evolution/clusters.md`, đóng cụm kiểm được, không ship) và `evolution/R5` (tab "Lỗi của aip" của `aip status --review` chỉ đọc `evolution/clusters.md`, chỉ hiện khi file có mặt) vào `docs/specs/evolution/spec.md`, mỗi R một hàng lịch sử; sửa mục "Không gồm" cho khớp; đặt `Cập nhật:` theo ngày thật.
- [ ] **Step 3:** Sửa `CLAUDE.md`: nêu `.claude/skills/aip-evolve/` và thư mục `evolution/` (không ship, `pack-guard` chặn) ở chỗ đã nêu `evol.jsonl`, và tab "Lỗi của aip" ở chỗ đã nêu `aip status --review`; không sửa chỗ khác.
- [ ] **Step 4 (đối chiếu khẳng định với code):** đối chiếu từng khẳng định mới ở spec và `CLAUDE.md` với code (`cluster.mjs`, `cli/lib/review.mjs`, `pack.config.json`) bằng grep, ghi bảng `khẳng định → file:line → khớp|lệch`; sửa dòng lệch.
- [ ] **Step 5:** Chạy `node cli/lib/versions.mjs` (thoát 0, lock khớp build, không bump vì part không đổi file chiếu ra) và `node test/aip-evolve.test.mjs`; commit qua `git-workflow`: `docs(evolution): add aip-evolve and review tab to spec`.
