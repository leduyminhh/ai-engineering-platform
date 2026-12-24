# Thu hẹp "Bản đồ code" của template và ghi ai làm khi ước lượng Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Thay hai bullet của mục `## Bản đồ code` ở hai template `CLAUDE.md` bằng một bullet ngắn hơn, thêm đoạn "người làm" vào `sizing.md`, ghi nội dung mới vào spec `cli-wizard/R10`, rồi bump, khoá floor và version.
**Architecture:** Chỉ sửa văn bản (hai template, một reference, một spec sống); đo floor trước và sau; bump patch các plugin mà `node cli/lib/versions.mjs` báo nội dung build đổi.
**Tech Stack:** Markdown, Node ESM, `npm test`, `node cli/lib/versions.mjs`, `node scripts/floor-score.mjs`.
**Spec:** design.md
**Kiểm thử:** không viết test — thay đổi chỉ là văn bản; AC kiểm bằng contract `30-templates`, `init.test.mjs`, `floor-score`, `versions.mjs`, `npm test` hiện có (AGENTS.md, mục Testing: không ghim văn bản tài liệu)
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `templates/init/CLAUDE.md` | thay hai bullet của `## Bản đồ code` bằng một bullet | Task 1 |
| `templates/init-minimal/CLAUDE.md` | như trên, nội dung mục giống hệt | Task 1 |
| `plugins/engineering/skills/engineering-task-breakdown/references/sizing.md` | thêm đoạn "người làm" | Task 1 |
| `docs/specs/cli-wizard/spec.md` | R10: nội dung mới của mục `## Bản đồ code` và Nguồn | Task 1 |
| `test/floor/floor.lock.json` | khoá floor mới (chỉ hạ) | Task 2 |
| `plugins/*/.manifest.json` (plugin do `versions.mjs` báo), `plugins/_versions.lock.json` | bump patch, khoá version | Task 2 |
| `docs/requests/2026-12-23-template-code-map/report.md` | số đo, bằng chứng AC, điều chưa đo | Task 2 |
| `docs/requests/2026-12-22-claude56-instructions/assessment.md` | ghi kết quả P9 | Task 2 |

## Global Constraints
- Bullet mới, nguyên văn, đặt ngay dưới dòng `## Bản đồ code`, thay cả hai bullet cũ, trong cả hai template:
  `- <điều phải đọc nhiều file mới thấy, vd luồng chính hoặc "mọi truy cập DB đi qua `src/repo`">; không ghi thư mục hay vai trò đọc được từ cây thư mục; có khối `structure` do skill `*-init` ghi thì không lặp`
  (206 ký tự sau G3; bản duyệt ở G1 dài 182 ký tự và thiếu vế "đọc được từ cây thư mục"; hai bullet cũ 238 ký tự). Tên mục, các mục khác và thứ tự mục giữ nguyên.
- Đoạn mới của `sizing.md`, đặt ngay sau câu "Size là **gợi ý** cho teamlead…", tiếng Việt có dấu, ba ý theo `design.md` mục `sizing.md`: size đo bằng ngày công của một người làm tay (không phải thời gian agent chạy); khi xin model ước lượng thời gian cho task, nêu rõ ai làm, vì không nêu thì ước lượng thường giả định chính model làm việc (hai trang what's new của Opus 5.6 và Sonnet 5.6, đọc 2026-12-23), kèm nhãn [Unverified] cho việc ghi chú tốc độ trong system prompt có xuất hiện trong Claude Code hay không (hai trang nói về API); ước lượng phút cho task do agent làm nằm ở `**Ước lượng:**` của plan (`plan-execution`), không dùng bảng này. Không đụng bảng size và các chuỗi `| S |`, `| M |`, `| L |`, "Buộc tách" (pin `13-task-breakdown.pin.mjs:28-30`).
- R10 ở `cli-wizard/spec.md`: thêm vào câu liệt kê mục rằng `## Bản đồ code` chỉ có một bullet xin điều phải đọc nhiều file mới thấy (không ghi thư mục hay vai trò), và thêm `[2026-12-23-template-code-map](../../requests/2026-12-23-template-code-map/design.md) (đổi: mục Bản đồ code còn một bullet)` vào cuối danh sách Nguồn theo mẫu hiện có; không sửa phần khác của R10.
- Không có từ nhấn mạnh viết hoa trong văn bản mới (contract `30-templates`); mỗi template ≤ 35 dòng; không đổi `core/agents/AGENTS.template.md`, `init.mjs`, contract, `SKILL.md`.
- Không chạy `node scripts/floor-score.mjs --lock` trước khi đo `--json` hai lần (trước và sau sửa); `--lock` chỉ chạy một lần ở Task 2, sau khi số đo khớp dự kiến.
- Bump `.manifest.json` đúng một lần, ở Task 2, đúng các plugin mà `node cli/lib/versions.mjs` báo "nội dung build đổi" sau `npm run build`.
- `build/` là nguồn plugin đang cài thì `build.mjs` chặn; nếu bị chặn dùng `AIP_ALLOW_INSTALLED_BUILD=1` (ghi vào ledger).
- Đường cơ sở test: master `ea81aca5` cho `npm test` exit 0 (14.366 pass, 0 fail đo ở P7/P8 trên cùng nội dung code); không chạy lại ở đầu.
- Lệnh kiểm lấy theo `CLAUDE.md` mục Commands [giả định: repo chưa có `project-knowledge/quality-bar.md`].
- `check-request.mjs` còn W7 cho các AC kiểm bằng lệnh: không thêm test chỉ để tắt cảnh báo.

## Review Focus
- Bullet mới có thật sự ngắn hơn hai bullet cũ trong cả hai file và hai file có đoạn giống hệt (floor giảm đúng 64 ký tự sau G3; 112 ở bản G1).
- Câu của `sizing.md` có nói quá nguồn (chỉ có "estimate usually assumes the model does the work") hay thiếu [Unverified].
- R10 sửa vừa đủ, Nguồn đúng mẫu; contract `30-templates`, `init.test.mjs`, `59-floor` xanh.
- Bump đúng tập plugin do `versions.mjs` báo, không thừa không thiếu.

### Task 1: Sửa hai template, sizing.md và spec R10
**Kind:** DOCS
**TDD:** không — chỉ đổi văn bản, kiểm bằng contract và đo floor
**Phủ AC:** AC1.1, AC1.2, AC2.1
**Ước lượng:** 25 phút
**Files:**
- Modify: `templates/init/CLAUDE.md`
- Modify: `templates/init-minimal/CLAUDE.md`
- Modify: `plugins/engineering/skills/engineering-task-breakdown/references/sizing.md`
- Modify: `docs/specs/cli-wizard/spec.md`

**Interfaces:**
- Consumes: không có
- Produces: hai template có mục `## Bản đồ code` giống hệt nhau, một bullet

- [ ] **Step 1:** Đo trước: `node scripts/floor-score.mjs --json` (kết quả mong đợi `claudeTemplates` 3.173, tổng 45.461; không `--lock`).
- [ ] **Step 2:** Sửa mục `## Bản đồ code` của hai template theo Global Constraints.
- [ ] **Step 3:** Thêm đoạn vào `sizing.md` và sửa R10 theo Global Constraints.
- [ ] **Step 4:** Đo sau: `node scripts/floor-score.mjs --json`; kết quả mong đợi: `claudeTemplates` 3.109, tổng 45.397 (`calc: 3173 - 64 = 3109`; bản G1: 3.061 và 45.349); nếu khác thì dừng, đối chiếu chiều dài bullet bằng script đếm code point trước khi đi tiếp.
- [ ] **Step 5:** `node test/validate.mjs --only templates` và `node test/init.test.mjs`; kết quả mong đợi: không ca đỏ. `diff` hai đoạn `## Bản đồ code` của hai template: không khác.
- [ ] **Step 6:** Commit qua `core:git-workflow`, header `docs(templates): narrow code map slot in CLAUDE.md templates`.

### Task 2: Khoá floor, bump, khoá version, kiểm toàn bộ và báo cáo
**Kind:** TOOLING
**TDD:** không — chạy lệnh khoá có sẵn và ghi tài liệu
**Phủ AC:** AC1.3, AC3.1, AC3.2, AC4.1
**Ước lượng:** 30 phút
**Files:**
- Modify: `test/floor/floor.lock.json`
- Modify: `plugins/engineering/.manifest.json` và các `.manifest.json` khác mà `versions.mjs` báo
- Modify: `plugins/_versions.lock.json`
- Create: `docs/requests/2026-12-23-template-code-map/report.md`
- Modify: `docs/requests/2026-12-22-claude56-instructions/assessment.md`

**Interfaces:**
- Consumes: hai template, `sizing.md`, spec R10 của Task 1
- Produces: không có

- [ ] **Step 1:** `node scripts/floor-score.mjs --lock` (chỉ hạ); `node scripts/floor-score.mjs --json` lại để xác nhận; kết quả mong đợi: tổng 45.349 và thoát 0 khi chạy không `--lock` (sau G3: 45.397, khoá sửa tay vì `--lock` chỉ hạ).
- [ ] **Step 2:** `npm run build`; `node cli/lib/versions.mjs` để lấy danh sách plugin cần bump (kết quả mong đợi: `engineering` vì `sizing.md`, và các plugin có skill `*-init` là `backend`, `frontend`, `data` vì `templates/init`; `core` nếu `versions.mjs` báo); bump patch từng plugin được báo một lần; `npm run build`; `node cli/lib/versions.mjs --lock`; `node cli/lib/versions.mjs` báo "versions lock khớp build".
- [ ] **Step 3:** `node scripts/skill-size.mjs` (exit 0) và `node test/validate.mjs --only templates`; kết quả mong đợi: exit 0, không ca đỏ. Lần chạy toàn bộ test để dành cho bước kết thúc nhánh (ledger ghi lần chạy thật).
- [ ] **Step 4:** Viết `report.md` (tiếng Việt có dấu): bảng AC → bằng chứng với số đo floor trước và sau; chỗ hai trang chính thức không thống nhất; điều chưa kiểm ([Unverified] đúng chỗ) và "chưa đo hành vi model" (AC4.1); ghi chú rằng bump `backend`, `data`, `frontend` có thể xung đột manifest và lock với nhánh `feature/skill-caps-trim` (cùng bump ba plugin): người merge sau bump thêm một patch rồi `--lock` lại; rút lui cần sửa tay `floor.lock.json`.
- [ ] **Step 5:** Thêm vào mục P9 của `assessment.md` một ghi chú ngắn: kết quả; ước tính "khoảng 2.900" không đạt (số đo thật); hai trang chính thức không thống nhất về bản đồ thư mục; không sửa phần khác.
- [ ] **Step 6:** Commit qua `core:git-workflow`, header `chore(templates): lock floor and bump plugin versions; docs: report for template-code-map`.
