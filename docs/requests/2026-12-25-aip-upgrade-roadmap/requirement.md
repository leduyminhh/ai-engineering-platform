# Requirement: Lộ trình nâng cấp, chuẩn hoá và làm giàu plugin aip

## Yêu cầu gốc

Hệ thống PHẢI được nâng cấp theo một lộ trình nhiều tầng (P0 đến P4), phủ 4 trục: ổn định nền, làm giàu mọi plugin, chuẩn hoá đa provider và đo chất lượng thật. Lộ trình gồm các request con, mỗi request con làm, duyệt và merge độc lập.

- **R1 (nền):** CI trên master PHẢI xanh; các lỗ bảo mật hook/gate đã liệt kê PHẢI được đóng hoặc bỏ có lý do; chính sách điểm dừng trước commit (F14/F17) PHẢI được chốt bằng ADR.
- **R2 (nội dung):** lỗi nội dung đã liệt kê PHẢI được đóng; routing PHẢI đạt ngưỡng ở AC2.2; floor tĩnh và cỡ skill PHẢI nằm trong trần.
- **R3 (provider):** Antigravity PHẢI cài đủ mọi skill đã build; nội dung riêng của Claude PHẢI được lọc khỏi bản chiếu sang provider khác.
- **R4 (làm giàu):** các plugin backend, frontend, ops, data, engineering, core và workflows PHẢI được bổ sung các phần còn thiếu đã liệt kê trong `design.md`.
- **R5 (đo):** chất lượng PHẢI được đo trước và sau bằng eval thật, có báo cáo chênh lệch.
- **R6 (điều phối):** `design.md` PHẢI có bảng lộ trình cho biết phạm vi, phụ thuộc và trạng thái của từng request con.

## Bối cảnh

- Theo `brief.md` (approved), khoảng 25 request gần nhất là hạ tầng (gate, part, effort, permissions); nội dung plugin ít được chăm; khoảng 58 follow-up còn mở.
- CI master đỏ từ khoảng 2026-11-16, nên các bump sau đó chỉ có kết quả local làm bằng chứng.
- Số đo nền ngày 2026-12-25, master 9734c0a7: routing positive 199/239, negative 165/172; floor tĩnh 45.393 ký tự.

## Ràng buộc

- Không thêm runtime dependency.
- Không nâng trần floor, trần cỡ skill, không hạ ngưỡng routing khi chưa ghi lý do trong design.
- Không đổi hành vi hook theo hướng nới quyền khi chưa có ADR.
- Nhánh đổi nội dung chiếu thì bump `.manifest.json` một lần mỗi nhánh và chạy `node cli/lib/versions.mjs --lock`.
- Không push hoặc merge khi người dùng chưa xác nhận.
- Không in hoặc ghi giá trị bí mật trong log, handoff hay evol.
- Chi phí model cho eval thật tổng cộng không quá 50 USD.

## Tiêu chí chấp nhận

### R1 — Nền

- [ ] **AC1.1** — Given request P0a đã merge và được push sau khi người dùng xác nhận, When xem lượt chạy workflow `CI` của commit đó trên GitHub, Then 4 job `test` (ubuntu/windows × Node 20/24) và job `claude-plugin-validate` đều kết luận success. `calc: 2 * 2 + 1 = 5`
- [ ] **AC1.2** — Given danh sách lỗ bảo mật ở mục P0b của `design.md`, When P0b kết thúc, Then mỗi mục có đúng một trong hai: commit sửa kèm test hồi quy, hoặc lý do bỏ ghi trong design của P0b.
- [ ] **AC1.3** — Given F14 và F17 chưa được chốt, When P0c kết thúc, Then có một ADR trong `docs/decisions/` với Status do người dùng chốt, nêu cách xử lý 5 skill liên quan.
- [ ] **AC1.4** — Given mốc eval có sẵn ở `evals/baseline/<plugin>.json` (7 plugin, 174 case, `ranAt` 2026-12-01/02), When P0c kết thúc và trước khi P1 sửa skill, Then design của P0c ghi danh sách case của tập đo (chọn từ mốc có sẵn, ưu tiên plugin mà P1 và P3 đổi nhiều nhất) cùng chi phí ước tính theo `costUsd` của mốc, và không ghi đè file mốc nào.

### R2 — Nội dung

- [ ] **AC2.1** — Given danh sách lỗi cỡ S ở mục P1 của `design.md`, When P1 kết thúc, Then mỗi mục có commit sửa hoặc lý do bỏ ghi trong design của P1.
- [ ] **AC2.2** — Given bộ fixture trong `test/routing/` tại thời điểm P4, When chạy `node scripts/routing-score.mjs`, Then positive đạt ≥ 90% (người dùng chốt ở G1 2026-12-25) và negative đạt ≥ 95%, `test/routing/rank1.lock.json` đã cập nhật. Với mẫu số hiện tại là ít nhất 216/239 positive `calc: 239 * 90 / 100 = 215.1` và 164/172 negative `calc: 172 * 95 / 100 = 163.4`.
- [ ] **AC2.3** — Given mọi request con đã merge, When chạy `node scripts/floor-score.mjs`, Then tổng ≤ 48.000 ký tự (dư địa so với nền `calc: 48000 - 45393 = 2607` ký tự).
- [ ] **AC2.4** — Given một nhánh làm floor vượt 48.000 ký tự, When phát hiện, Then nhánh dừng và hỏi người dùng trước khi đổi `test/floor/floor.lock.json`.
- [ ] **AC2.5** — Given mọi request con đã merge, When chạy `node scripts/skill-size.mjs`, Then không skill mới nào vượt 12.000 ký tự mà thiếu ngoại lệ trong `test/skill-size.lock.json`, và không ngoại lệ hiện có nào tăng.

### R3 — Provider

- [ ] **AC3.1** — Given bản build Antigravity có skill không kèm asset (dạng file `.md` phẳng), When cài vào thư mục tạm, Then mọi skill được chọn đều có mặt ở đích, và `npm test` có một test đỏ nếu một skill phẳng bị bỏ.
- [ ] **AC3.2** — Given danh sách nội dung riêng Claude được lọc (chốt trong design của P2), When build cho codex, cursor, antigravity, Then có test chứng minh các chuỗi trong danh sách không xuất hiện ở bản chiếu đó và bản chiếu claude giữ nguyên chúng.
- [ ] **AC3.3** — Given cài riêng plugin core cho Cursor, When xem đích cài, Then có rule mang nội dung principles của core.
- [ ] **AC3.4** — Given transcript có model Anthropic ghi bằng id không bắt đầu bằng `claude-` (dạng cụ thể do design của P2 liệt kê), When tính usage, Then model đó được xếp vào chi phí Anthropic, có test.

### R4 — Làm giàu

- [ ] **AC4.1** — Given phạm vi P3a, P3b, P3c, P3e ở `design.md`, When từng request kết thúc, Then mỗi mục phạm vi có file trong repo hoặc lý do park/bỏ ghi trong design của request con.
- [ ] **AC4.2** — Given 4 skill data draft (`data-init`, `data-oltp-implement`, `data-olap-implement`, `data-olap-ingest`), When P3d kết thúc, Then mỗi skill hoặc có tên trong `plugins/_published.json`, hoặc được park kèm lý do trong design của P3d.
- [ ] **AC4.3** — Given một skill mới được thêm trong P3, When chạy `npm test`, Then skill đó có fixture routing, mục Verification và qua contract hiện có.

### R5 — Đo

- [ ] **AC5.1** — Given mốc eval 2026-12-02 và tập đo chọn ở P0c, When P4 đo lại cùng tập case và chạy `node scripts/eval-baseline.mjs compare --plugin <id>` cho từng plugin trong tập đo, Then mọi lệnh thoát 0.
- [ ] **AC5.2** — Given mọi lượt eval thật của lộ trình, When cộng chi phí trong báo cáo, Then tổng ≤ 50 USD, gồm cả lượt chạy lại khi `compare` thoát 2; mốc trước dùng lại mốc 2026-12-02 nên không tốn tiền. Với 0,57 USD mỗi case (3 lần chạy) theo mốc, tập đo khoảng 87 case (87 case × 57 cent = 4.959 cent ≤ 5.000 cent, `calc: 87 * 57 = 4959`).
- [ ] **AC5.3** — Given P4 kết thúc, When mở báo cáo, Then có chênh lệch eval trước/sau, tỉ lệ đạt tuyệt đối của skill mới, và routing, floor, cỡ skill trước/sau.
- [ ] **AC5.4** — Given `claude` CLI không đăng nhập được, When P4 kết thúc, Then báo cáo chỉ gồm đo tĩnh (routing, floor, cỡ skill), ghi rõ AC5.1 chưa kiểm được.

### R6 — Điều phối lộ trình

- [ ] **AC6.1** — Given một request con được mở, When nó chuyển sang triển khai, Then nó có thư mục riêng trong `docs/requests/`, có design, plan và nhánh `feature/<slug>` riêng, và qua G3 riêng.
- [ ] **AC6.2** — Given một request con đổi trạng thái (mở, merge hoặc park), When cập nhật `## Lộ trình`, Then dòng của nó mang một trong các giá trị `chưa mở | đang làm | merged <hash> | park`.
