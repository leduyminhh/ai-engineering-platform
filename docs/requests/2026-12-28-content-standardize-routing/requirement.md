# Requirement: Chuẩn hoá nội dung mọi plugin và routing (P1 của lộ trình)

## Yêu cầu gốc

Hệ thống PHẢI đóng các lỗi nội dung cỡ S đã liệt kê ở P1 của lộ trình, áp kết luận ADR-0014 cho 5 skill, đưa routing lên ngưỡng AC2.2 và giữ floor tĩnh, cỡ skill và ngân sách `description` trong trần.

AC2.1–AC2.5 là AC của lộ trình, giữ nguyên ID và nội dung (`docs/requests/2026-12-25-aip-upgrade-roadmap/requirement.md`). AC2.6–AC2.10 là phần request này thêm, cùng nhóm R2.

## Bối cảnh

- Số đo nền ngày 2026-12-28 trên nhánh `feature/content-standardize-routing`, cắt từ master `600540e6` (đã có P0a–P0c):
  - Routing: positive 199/239 (83%), negative 165/172 (95%). Số positive trượt: `calc: 239 - 199 = 40`.
  - Floor tĩnh: 45.393 ký tự.
  - Tổng `description` của skill xuất bản: 18.493 ký tự, trần của contract 72 là 18.500. Phần còn trống: `calc: 18500 - 18493 = 7`.
  - Skill vượt 12.000 ký tự có trong `test/skill-size.lock.json`: 9 mục. Ba mục thuộc P1: `engineering-quality-gate` 17.130, `engineering-spec-writing` 16.254, `engineering-spec-backfill` 13.784.
- ADR-0014 (Accepted 2026-12-27): phương án A, bỏ câu dừng riêng ở 5 skill và trỏ về `core:git-workflow` bước 7.
- P1 chạy song song P2a (P2a sửa `cli/` và `test/` ngoài nội dung). P2b và P3 chờ P1 merge.

## Ràng buộc

- Không sửa `cli/`, `adapters/`, và `test/` ngoài `test/routing/`, `test/content/` và các file khoá nội dung (`test/skill-size.lock.json`, `test/floor/floor.lock.json`, `test/routing/rank1.lock.json`). Contract 72 nằm ở `test/contract/` nên không được sửa trong request này.
- Không chạm `evals/baseline/`, không chạy eval thật, không sửa `docs/requests/2026-12-25-aip-upgrade-roadmap/`.
- Floor: P1 tăng tối đa 600 ký tự (tổng ≤ 45.993). Vượt thì dừng và hỏi người dùng trước khi đổi `test/floor/floor.lock.json`.
- `description` của skill xuất bản: tổng ≤ 18.500 và mỗi mô tả ≤ 1.024 ký tự (contract 72). Ràng buộc này chặt hơn floor với phần `description`, xem design, mục C.
- Không nâng trần cỡ skill, không thêm ngoại lệ mới, không nới ngoại lệ hiện có.
- Không thêm runtime dependency. Không đưa tên project nguồn vào nội dung (contract 57 quét `core/`, `plugins/`, `workflows/`, `test/routing/`).
- Nhánh đổi nội dung chiếu: bump `.manifest.json` một lần mỗi plugin có nội dung đổi, `npm run build`, `node cli/lib/versions.mjs --lock`, `npm test` xanh trước G3.
- Không push, không merge khi người dùng chưa xác nhận.

## Tiêu chí chấp nhận

- [ ] **AC2.1** — Given 11 lỗi cỡ S ở mục A của `design.md`, When P1 kết thúc, Then mỗi mục có commit sửa hoặc lý do bỏ ghi ở cột Kết quả của `design.md`, và câu sai của mục đó (theo bảng A) không còn xuất hiện trong `core/`, `plugins/`, `workflows/`.

- [ ] **AC2.2** — Given fixture trong `test/routing/*.json` sau P1 (thư mục `test/routing/draft/` không tính), When chạy `node scripts/routing-score.mjs`, Then positive đạt ≥ 90% và negative đạt ≥ 95%, và `test/routing/rank1.lock.json` được nâng (không hạ). Với mẫu số hiện tại: positive tối thiểu 216/239 (`calc: 239 * 90 / 100 = 215.1`, làm tròn lên thành 216) và negative tối thiểu 164/172 (`calc: 172 * 95 / 100 = 163.4`, làm tròn lên thành 164). Nếu không đạt, `design.md` ghi số thiếu theo plugin để request P3 nhận.

- [ ] **AC2.3** — Given P1 đã merge, When chạy `node scripts/floor-score.mjs --json`, Then `total` ≤ 45.993 (`calc: 45393 + 600 = 45993`).

- [ ] **AC2.4** — Given một nhánh làm `total` vượt 45.993, When phát hiện, Then nhánh dừng, `test/floor/floor.lock.json` không đổi, và câu hỏi nêu số đo và phần vượt được gửi người dùng trước khi tiếp tục.

- [ ] **AC2.5** — Given P1 đã merge, When chạy `node scripts/skill-size.mjs`, Then ba skill của mục D có `SKILL.md` ≤ 12.000 ký tự và được gỡ khỏi `test/skill-size.lock.json`, với mức giảm tối thiểu: `engineering-quality-gate` `calc: 17130 - 12000 = 5130`, `engineering-spec-writing` `calc: 16254 - 12000 = 4254`, `engineering-spec-backfill` `calc: 13784 - 12000 = 1784`. Nếu một skill không đạt thì `design.md` ghi số còn lại và lý do. Không ngoại lệ nào tăng trần; `backend-migrate-vault-consul` (trần 19.674) không tăng (`calc: 19674 - 19674 = 0`).

- [ ] **AC2.6** — Given contract 72 (`MAX_DESCRIPTION_TOTAL = 18500`) và nền 18.493, When chạy `npm test`, Then tổng `description` ≤ 18.500 và mức tăng ròng so với nền ≤ 7 ký tự (`calc: 18500 - 18493 = 7`). Nếu phương án routing cần vượt mức này, việc nâng trần là quyết định của người dùng, agent không tự sửa contract 72 (xem design, mục C).

- [ ] **AC2.7** — Given ADR-0014 Accepted, When soát 15 chỗ trong 5 `SKILL.md` và 2 chỗ ngoài bảng (`calc: 15 + 2 = 17`), Then không còn câu dừng trước commit kiểu "DỪNG … kể cả trên feature branch" ở cả 17 chỗ; mỗi chỗ trỏ về `core:git-workflow` bước 7; và `npm test` có pin mới kiểm chuỗi trỏ đó ở đủ 5 skill.

- [ ] **AC2.8** — Given 4 skill data draft (`data-init`, `data-oltp-implement`, `data-olap-implement`, `data-olap-ingest`), When P1 kết thúc, Then mỗi skill có mục `## Verification`, và `test/routing/draft/<id>.json` có ≥ 3 câu positive và ≥ 2 câu negative cho mỗi id (tổng positive tối thiểu `calc: 4 * 3 = 12`); test nội dung kiểm hình dạng này; không id nào trong thư mục draft nằm trong tập chấm `test/routing/<id>.json`.

- [ ] **AC2.9** — Given khối bash của bước 5 `engineering-spec-backfill` (xem design, mục F), When chuyển vào `scripts/check-backfill.mjs` (Node, không dependency), Then test trong `test/content/` được viết trước và đỏ trên bản chưa có script, rồi xanh sau khi có script; script exit 0 khi cả bốn kiểm đạt, 1 khi có phát hiện, 2 khi lỗi đầu vào; tập dòng bị báo khớp khối bash gốc trên cùng bộ tài liệu mẫu; `SKILL.md` không còn khối bash đó và trỏ tới script.

- [ ] **AC2.10** — Given mọi thay đổi nội dung của P1, When chạy `npm run build`, `node cli/lib/versions.mjs --lock` và `npm test`, Then cả ba thoát 0; `.manifest.json` của mỗi plugin có nội dung đổi (core, backend, frontend, data, engineering, ops, workflows) tăng đúng một lần; plugin không đổi nội dung không bị bump.
