# Requirement: rút gọn `CLAUDE.md` của repo (P3) và xử lý đề xuất P4

- Ngày: 2026-12-22
- Trạng thái: approved — G1 và G2 duyệt 2026-12-22, G3 duyệt 2026-12-23 (giữ nguyên nhánh, chưa merge)
- Nguồn: đề xuất P3 và P4 của [assessment.md](../2026-12-22-claude56-instructions/assessment.md)

## Yêu cầu gốc

`CLAUDE.md` của repo PHẢI không còn đoạn liệt kê skill từng plugin kèm số skill (suy ra được từ `plugins/_published.json` và từ code, dễ cũ), và
mọi sự thật không suy ra được từ code (chính sách published/draft, gói npm chỉ có core, vị trí `workflows/` và agent, không có pipeline bắt buộc)
PHẢI còn lại trong file hoặc đã chuyển sang `docs/architecture.md`. Đề xuất P4 (chuyển bảng điều phối model ra khỏi baseline) PHẢI được quyết
định rõ ở G1 sau khi đối chiếu với các ràng buộc hiện có của repo; request này không đổi `AGENTS.md` trừ khi người dùng chọn phương án P4 nhỏ ở design.

## Bối cảnh

- `CLAUDE.md:44` dài 1.725 ký tự, gồm danh sách skill từng plugin kèm số ("12 skills published", "15 skills"). Tài liệu chính thức khuyên không mô tả
  kiến trúc suy ra được từ code, giữ dưới 200 dòng, dòng cụ thể kiểm được (S9, S10 trong assessment). `docs/architecture.md` đã là nơi cho kiến trúc.
- `node scripts/floor-score.mjs --json` (2026-12-22): `claudeMd` 5.739, `baseline` 11.436, tổng 46.346; khoá `test/floor/floor.lock.json` ghi 46.350 và chỉ hạ.
- Hai test ghim chữ ở `CLAUDE.md:44`: `test/content/11-db-change.pin.mjs:55` (`data-db-migration` published) và `test/content/12-frontend-performance.pin.mjs:169-171`
  (`frontend` (12 skills published, `frontend-performance`) [Unverified: chưa quét hết `test/` tìm pin thứ ba ghim cùng đoạn; plan phải grep lại]. Các pin khác đọc `CLAUDE.md` cùng `docs/architecture.md` nên không lệch khi chuyển nội dung sang đó.
- P4 viết ở assessment ước −1.800 ký tự cho `baseline` [Inference]. Đối chiếu repo ngày 2026-12-22 cho thấy ước tính đó quá lạc quan:
  - hai mục `Agents in CI and Parallel agents` (452 ký tự) đã là dòng trỏ, `test/contract/30-templates.contract.mjs:48-50` ghim từ khoá an toàn ở đó;
  - bảng tầng model (1.095 ký tự) là nguồn sự thật theo ADR-0002 và `test/contract/37-model-facts.contract.mjs` đòi bảng khớp từng hàng với `model-routing.md`; hàng "Root orchestration session" là nền của hạng mục 7 request `token-diet`;
  - bốn pin `20-model-session-routing`, `21-long-session-context`, `23-agent-permissions`, `25-parallel-agents-docs` ghim vị trí và chữ của mục; năm dòng bullet còn lại 863 ký tự và Codex, Cursor không có skill nên chỉ có baseline làm nguồn.
  Số tiết kiệm có thể đạt mà không phá các ràng buộc ấy chỉ cỡ vài trăm ký tự (design, mục "P4").

## Quyết định đã chốt

Của người dùng (chat, 2026-12-22): chọn làm P3 và P4 (cắt chữ) sau khi P1 tạm dừng đo; ở G1 chọn "P4: không làm" (P4-0 của design).

Của agent (người dùng sửa ở G1):

- P3 làm trọn: thay đoạn 1.725 ký tự bằng đoạn ngắn, chuyển danh sách skill sang `docs/architecture.md` dưới dạng ảnh chụp có ngày.
- P4 không chuyển cả mục ra khỏi baseline. Lý do ở Bối cảnh. Mặc định: không đổi `AGENTS.md` trong request này; P4 nhỏ (rút chữ bullet) là lựa chọn của người dùng ở G1.
- Hai pin 11 và 12 đổi sang đối chiếu `plugins/_published.json`, nguồn thật của "published".

## Ràng buộc

- Không đổi `AGENTS.md` và `core/agents/AGENTS.template.md` (khớp từng byte, trần 165 dòng) khi chưa chọn P4 nhỏ.
- `CLAUDE.md` giữ: các lệnh ở mục Commands, quy ước ngôn ngữ và UTF-8, mục Workflow defaults, `@AGENTS.md`; pin `68-execution-weight-cut` đòi dòng `Version gate:`.
- `CLAUDE.md` và `docs/architecture.md` không phải nội dung chiếu ra provider nên không bump `.manifest.json`; nếu chọn P4 nhỏ thì sửa `AGENTS.md` làm đổi `core`, khi đó bump một lần và chạy `node cli/lib/versions.mjs --lock`.
- Đổi pin phải ghi vào bảng pin của `design.md` trước khi đổi.
- Nhận định về mức tuân thủ của model ghi [Inference] hoặc [Unverified]; không báo "đã giảm" khi chưa có số đo trước/sau.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given nhánh sau khi sửa When chạy `node scripts/floor-score.mjs --json` Then `claudeMd` ≤ 4.900 (nền 5.739; đoạn mới khoảng 800 ký tự: `calc: 5739 - 1725 + 800 = 4814`) và `baseline` không đổi (11.436) khi không chọn P4 nhỏ.
- [ ] **AC1.2** — Given `CLAUDE.md` mới When tìm số skill hard-code Then không còn mẫu `\d+ skills` hay danh sách tên skill theo plugin trong `CLAUDE.md`; còn nguyên tên 5 plugin, `workflows/`, `plugins/<id>/agents/`, chính sách published/draft, "npm package ships core only" và câu "không có pipeline bắt buộc".
- [ ] **AC1.3** — Given `docs/architecture.md` When đọc mục `Content inventory` mới Then liệt kê mọi skill đang có của `core` và từng plugin, dựng từ `plugins/_published.json` và các thư mục `core/skills/`, `plugins/<id>/skills/` (không chép từ đoạn cũ, vì đoạn cũ đã lệch: ghi backend 10 skill trong khi `_published.json` có 11, thêm `backend-llm-integration`), tách published và draft, ghi "ảnh chụp 2026-12-22, nguồn thật là `plugins/_published.json`"; số skill từng nhóm khớp script đếm ở plan.
- [ ] **AC1.4** — Given pin 11 và 12 đã sửa (bỏ ba assertion chữ `CLAUDE.md`: `11-db-change.pin.mjs:55-56`, `12-frontend-performance.pin.mjs:169-172`) When chạy `node test/validate.mjs --only db-change` và `--only frontend-performance` Then xanh, và hai pin vẫn giữ assertion đọc `plugins/_published.json` đã có sẵn (`11-db-change.pin.mjs:10` cho `data/data-db-migration`, `12-frontend-performance.pin.mjs:79` cho `frontend/frontend-performance`), nên sự thật "published" không mất chỗ kiểm; không thêm test mới vì hai assertion đó đã là ca đỏ khi `_published.json` đổi.
- [ ] **AC1.5** — Given khoá floor (đang lệch sẵn 4 ký tự: `claudeMd` khoá 5.743, đo 5.739; `--lock` ghi lại cả sáu thành phần) When chạy `node scripts/floor-score.mjs --lock` một lần ở task cuối Then `git diff test/floor/floor.lock.json` chỉ có `claudeMd` và `total` giảm, không thành phần nào tăng.
- [ ] **AC1.6** — Given nhánh hoàn tất When chạy `npm test` Then danh sách ca đỏ không có ca nào ngoài danh sách đường cơ sở; đường cơ sở là kết quả `npm test` chạy ở task đầu của plan, trước khi sửa, ghi vào ledger.
- [ ] **AC2.1** — Given người dùng đã chọn "P4: không làm" ở G1 (2026-12-22) When request hoàn tất Then `report.md` ghi quyết định và lý do, `AGENTS.md`, `core/agents/AGENTS.template.md` và `baseline` (11.436) giữ nguyên (`git diff --stat` không có hai file đó), và `assessment.md` có ghi chú P4 nguyên bản không áp dụng.
