# Rút gọn CLAUDE.md Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Thay đoạn `CLAUDE.md:44` (1.725 ký tự, danh sách skill kèm số) bằng đoạn ngắn, chuyển bản liệt kê sang `docs/architecture.md`, hạ khoá floor, ghi quyết định P4-0.
**Architecture:** Chỉ đổi tài liệu của repo và hai pin nội dung; không đổi nội dung chiếu ra provider.
**Tech Stack:** Markdown, Node ESM (`scripts/floor-score.mjs`, `test/validate.mjs`).
**Spec:** design.md
**Kiểm thử:** không viết test — request chỉ đổi chữ tài liệu và bỏ assertion chữ trùng với assertion `_published.json` đã có; kiểm bằng pin, contract và `floor-score` hiện có
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `test/content/11-db-change.pin.mjs` | bỏ assertion chữ `CLAUDE.md` (dòng 55-56) | Task 1 |
| `test/content/12-frontend-performance.pin.mjs` | bỏ hai assertion chữ `CLAUDE.md` (dòng 169-172) | Task 1 |
| `CLAUDE.md` | thay đoạn dòng 44 bằng đoạn ngắn có con trỏ | Task 2 |
| `docs/architecture.md` | thêm mục `Content inventory` dựng từ nguồn thật | Task 2 |
| `test/floor/floor.lock.json` | hạ `claudeMd` và `total` qua `--lock` | Task 3 |
| `docs/requests/2026-12-22-claude-md-trim/report.md` | số đo trước/sau, quyết định P4-0, danh sách ca đỏ cơ sở | Task 3 |
| `docs/requests/2026-12-22-claude56-instructions/assessment.md` | ghi chú P4 không áp dụng nguyên bản, trỏ về request | Task 3 |

## Global Constraints
- Không đổi `AGENTS.md`, `core/agents/AGENTS.template.md`, `templates/init*/CLAUDE.md`, bootstrap hay mô tả skill; không bump `.manifest.json` (không có nội dung chiếu ra đổi).
- `CLAUDE.md` giữ nguyên các mục khác, nhất là dòng 31 `Version gate:` (pin `68-execution-weight-cut`), mục `## Workflow defaults` (pin `31-workflow-self-sufficient`) và `@AGENTS.md`.
- Trần `claudeMd` ≤ 4.900 ký tự (code point); `baseline` giữ 11.436.
- Ngôn ngữ: `CLAUDE.md` giữ tiếng Anh như hiện có; `docs/architecture.md` mục mới viết tiếng Anh cho khớp các mục quanh nó; `report.md` tiếng Việt có dấu, UTF-8 không BOM, LF.
- `node scripts/floor-score.mjs --lock` chạy đúng một lần, ở Task 3, và `git diff test/floor/floor.lock.json` chỉ có `claudeMd` và `total` giảm.
- Lệnh kiểm lấy theo `CLAUDE.md` mục Commands [giả định: repo chưa có `project-knowledge/quality-bar.md`].

## Review Focus
- Mục `Content inventory` thiếu hoặc thừa skill so với thư mục thật (đối chiếu bằng bảng ở step đối chiếu của Task 2).
- `--lock` kéo theo thay đổi ở thành phần khác ngoài `claudeMd` và `total` (đọc `git diff` ở Task 3).
- Pin khác đọc `CLAUDE.md` đỏ sau khi cắt đoạn (chạy `node test/validate.mjs` toàn bộ ở Task 2 và `npm test` ở Task 3).

### Task 1: Bỏ assertion chữ CLAUDE.md ở hai pin
**Kind:** TOOLING
**TDD:** không — assertion `_published.json` cùng sự thật đã có sẵn ở `11-db-change.pin.mjs:10` và `12-frontend-performance.pin.mjs:79`; bỏ assertion trùng không có hành vi mới để đỏ
**Phủ AC:** AC1.4
**Ước lượng:** 10 phút
**Files:**
- Modify: `test/content/11-db-change.pin.mjs`
- Modify: `test/content/12-frontend-performance.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Chạy `npm test` trên nhánh khi chưa sửa gì; ghi vào ledger `.aip/runs/2026-12-22-claude-md-trim/root/progress.md` danh sách ca đỏ (nếu có) làm đường cơ sở cho AC1.6. Kết quả mong đợi: danh sách tên ca đỏ (có thể rỗng).
- [ ] **Step 2:** Trong `11-db-change.pin.mjs` xoá assertion dòng 55-56 (`CLAUDE.md: data có data-db-migration published…`); giữ nguyên dòng 10-11 đọc `_published.json`. Chạy `node test/validate.mjs --only db-change`; kết quả mong đợi: 0 fail.
- [ ] **Step 3:** Trong `12-frontend-performance.pin.mjs` xoá hai assertion dòng 169-172 (`` `frontend` (12 skills published `` và `` `frontend-performance` `` trong `CLAUDE.md`); giữ dòng 78-79. Chạy `node test/validate.mjs --only frontend-performance`; kết quả mong đợi: 0 fail.
- [ ] **Step 4:** Commit qua skill `core:git-workflow`, header `test(content): drop CLAUDE.md text pins covered by _published.json`.

### Task 2: Cắt đoạn CLAUDE.md và dựng Content inventory
**Kind:** DOCS
**Phủ AC:** AC1.1, AC1.2, AC1.3
**Ước lượng:** 25 phút
**Files:**
- Modify: `CLAUDE.md`
- Modify: `docs/architecture.md`

**Interfaces:**
- Consumes: không có
- Produces: mục `### Content inventory` của `docs/architecture.md` (con trỏ từ `CLAUDE.md` dòng 44)

- [ ] **Step 1:** Dựng bản liệt kê từ nguồn thật bằng `node -e` (không ghi file): đọc `plugins/_published.json` (`published`: phần tử `plugin` là cả plugin, `plugin/skill` là một skill), liệt kê thư mục `core/skills/` và `plugins/<id>/skills/`, tách published/draft. Kết quả mong đợi: core 8; backend 11 published; frontend 12; engineering 15; ops 3; data 1 published (`data-db-migration`) và 4 draft (`data-init`, `data-olap-implement`, `data-olap-ingest`, `data-oltp-implement`).
- [ ] **Step 2:** Thêm vào `docs/architecture.md` trước `### Adding capability content` mục `### Content inventory`: đoạn mở nói đây là ảnh chụp 2026-12-22, nguồn thật là `plugins/_published.json`; bảng `Nhóm | Published | Draft` với tên skill từ Step 1; chuyển sang mục này các ý của đoạn cũ không suy ra được từ code (workflows 4 pipeline, agent ở `plugins/<id>/agents/`).
- [ ] **Step 3:** Thay `CLAUDE.md:44` bằng đoạn của `design.md` mục "P3 — phương án đã cân nhắc", sửa phần draft cho đủ bốn skill của `data` (theo Step 1). Đo `node scripts/floor-score.mjs --json` (không `--lock`); kết quả mong đợi: `claudeMd` ≤ 4.900. Vượt thì rút chữ trong đoạn mới, không đụng dòng khác.
- [ ] **Step 4:** Đối chiếu khẳng định với code: lập bảng `khẳng định → file:line → khớp|lệch` cho mỗi khẳng định kiểm được của đoạn mới và mục mới (số skill từng nhóm, "npm package ships core only" so với `pack.config.json` `shipPlugins`, `workflows/` có 4 pipeline, `plugins/<id>/agents/` tồn tại, `data-oltp-*`/`data-olap-*` draft). Dòng `lệch` thì sửa chữ cho đúng code hoặc gắn `[Unverified]`; ghi bảng vào báo cáo task.
- [ ] **Step 5:** Tìm số skill hard-code còn lại: grep `CLAUDE.md` mẫu `[0-9]+ skills` và `\(\d+ skills`; kết quả mong đợi: không khớp (AC1.2). Chạy `node test/validate.mjs` (toàn bộ); kết quả mong đợi: 0 fail ngoài ca đỏ cơ sở của Task 1.
- [ ] **Step 6:** Commit qua `core:git-workflow`, header `docs: trim CLAUDE.md content list, add Content inventory`.

### Task 3: Hạ khoá floor, báo cáo và ghi chú assessment
**Kind:** TOOLING
**TDD:** không — chạy lệnh có sẵn và ghi tài liệu, không có hành vi mới
**Phủ AC:** AC1.5, AC1.6, AC2.1
**Ước lượng:** 20 phút
**Files:**
- Modify: `test/floor/floor.lock.json`
- Create: `docs/requests/2026-12-22-claude-md-trim/report.md`
- Modify: `docs/requests/2026-12-22-claude56-instructions/assessment.md`

**Interfaces:**
- Consumes: số đo `claudeMd` của Task 2
- Produces: không có

- [ ] **Step 1:** Chạy `node scripts/floor-score.mjs --json` rồi `node scripts/floor-score.mjs --lock` đúng một lần. Chạy `git diff test/floor/floor.lock.json`; kết quả mong đợi: chỉ `claudeMd` và `total` giảm, năm thành phần còn lại không tăng (khoá cũ lệch sẵn 4 ký tự nên `baseline` có thể không đổi; nêu rõ mọi dòng khác). Có thành phần tăng thì dừng, báo lỗi.
- [ ] **Step 2:** Chạy `node test/validate.mjs --only versions` và `node test/validate.mjs --only floor`; kết quả mong đợi: 0 fail, không cần bump (không đổi nội dung chiếu).
- [ ] **Step 3:** Chạy `npm test`; so danh sách ca đỏ với đường cơ sở ở ledger (Task 1 Step 1); kết quả mong đợi: không ca đỏ mới.
- [ ] **Step 4:** Viết `report.md` (tiếng Việt có dấu): bảng trước/sau `claudeMd`, `baseline`, tổng; kết quả `npm test` so với đường cơ sở; quyết định P4-0 kèm lý do (đối chiếu ở requirement, mục Bối cảnh) và việc P4 nguyên bản cần phép đo chạy model đang bị chặn đăng nhập eval; điều chưa đo (tác động lên chất lượng trả lời) ghi `[Inference]`.
- [ ] **Step 5:** Thêm vào mục P4 của `assessment.md` một ghi chú ngắn: P4 nguyên bản không áp dụng, ước tính −1.800 ký tự quá lạc quan, quyết định ở request `2026-12-22-claude-md-trim`. Không sửa phần khác của assessment.
- [ ] **Step 6:** Commit qua `core:git-workflow`, header `chore(floor): lower claudeMd floor lock; docs: report for claude-md-trim`.
