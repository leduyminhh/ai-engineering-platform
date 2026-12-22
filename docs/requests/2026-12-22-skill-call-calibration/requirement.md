# Requirement: hạ độ ép gọi skill ở bootstrap và `using-aip`

- Ngày: 2026-12-22
- Trạng thái: approved — G1 duyệt 2026-12-22; tạm dừng đo 2026-12-22 (sandbox eval báo "Not logged in", người dùng chọn dừng), chưa sửa chữ
- Nguồn: đề xuất P1 của [assessment.md](../2026-12-22-claude56-instructions/assessment.md)

## Yêu cầu gốc

Câu mở đầu của bootstrap và của skill `using-aip` PHẢI chỉ bảo agent gọi skill khi có skill khớp việc đang làm, không bảo gọi
khi "có khả năng, dù nhỏ". Yêu cầu nhỏ không có skill nào khớp (hỏi đáp về code, đọc một file, liệt kê file) PHẢI được trả lời thẳng,
và việc gọi đúng skill khi có skill khớp PHẢI không kém đi. Chữ chỉ đổi nếu số đo trước/sau cho thấy gọi thừa; không thấy gọi
thừa thì giữ nguyên chữ và chỉ lưu bộ đo.

## Bối cảnh

- `session-start.mjs:26-27` ghi "Nếu có khả năng, dù nhỏ, một skill áp dụng … thì gọi skill đó trước khi trả lời, hỏi lại hay đọc code";
  `using-aip/SKILL.md:21-22` ghi "có skill nào có khả năng áp dụng, dù nhỏ?" và dòng 37 ghi "Câu hỏi cũng là một việc. Kiểm skill trước".
- Tài liệu chính thức: model từ họ 4.5/4.6 trở đi nhạy với system prompt hơn, câu dạng "nếu nghi ngờ thì dùng tool" gây gọi thừa
  và nên hạ giọng (S8, mục Tool usage và Overthinking). Sonnet 5.6 làm kỹ hơn Sonnet 5.5, kéo thêm tool vào ngữ cảnh,
  tốn khoảng 10% ở mức mặc định trong Claude Code (S6). Số nguồn S6, S8 ở bảng nguồn của assessment.
- Bootstrap hiện 1.168 ký tự (`node scripts/floor-score.mjs --json`, `bootstrap`); test giữ trần 1.200 ký tự và chữ `using-aip`
  (`test/contract/90-hooks.contract.mjs:949-952`).
- Khoá routing hiện là positive 83, negative 95 (`test/routing/rank1.lock.json`). Eval hiện có bảo vệ chiều "gọi đúng":
  `bootstrap-skill-first`, `using-aip-trigger`, `using-aip-announces-skill` (`evals/core/`); chưa có case nào đo chiều "gọi thừa".
- [Inference] câu "dù nhỏ" làm tăng lượt gọi `Skill` cho yêu cầu không có skill áp dụng trên model 5.6. Chưa đo; yêu cầu này
  đặt việc đo lên trước.

## Quyết định đã chốt

Của người dùng (chat, 2026-12-22): làm các đề xuất P1 đến P10 của assessment theo thứ tự, từng bước một. Request này là P1.

Của agent (người dùng sửa ở G1):

- Đo trước, đổi chữ sau; không thấy gọi thừa thì không đổi chữ.
- Tập đo gồm 8 yêu cầu nhỏ không có skill khớp, chạy trên Sonnet 5.6 và Opus 5.6, 3 lượt mỗi prompt.
- Ngưỡng nhận bản mới: tổng số lần gọi `Skill` trên tập đo giảm ít nhất 30% so với đường cơ sở.
- Không chạy model khi chưa được người dùng duyệt tổng ngân sách của cả chiến dịch (spike, đường cơ sở, bản sửa, AC1.4, hai model); mỗi lệnh vẫn có `--max-cost-usd` riêng.
- Sai số n = 3: độ lệch giữa ba lượt của bản chưa sửa là ngưỡng "không phải kết quả"; AC1.4 chỉ tính tụt khi một case mất từ 2 lượt pass.
- Thứ tự cứng: build một lần, chạy hết đường cơ sở (tám case và ba case AC1.4, hai model), chép kết quả ra khỏi `evals/`, rồi mới sửa chữ và build lại; sửa chữ lần hai thì chỉ chạy lại phần "sau".

## Ràng buộc

- Không hạ, không nới `test/routing/rank1.lock.json`; không giảm tỉ lệ pass của ba case eval "gọi đúng" nói trên.
- Bootstrap giữ ≤ 1.200 ký tự, vẫn nhắc `using-aip`, và `floor-score` mục `bootstrap` không tăng (≤ 1.168).
- Giữ thứ tự ưu tiên "người dùng > quy tắc project > skill" và dòng `SUBAGENT-STOP` của `using-aip`.
- Đổi chữ ở `core` thì bump `core/.manifest.json` một lần và chạy `node cli/lib/versions.mjs --lock`.
- Chạy model tốn tiền thật: mỗi lần chạy cần ngân sách đã duyệt (`--max-cost-usd`).
- Nhận định về hành vi model ghi [Inference] hoặc [Unverified] cho tới khi có số đo.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given tám case `evals/core/skill-restraint-*` (mỗi case một yêu cầu nhỏ không có skill khớp; tag `skill-using-aip`; một grader `tool_used` `Skill` `max: 0`, một grader `llm` kiểm câu trả lời đúng; case cần repo mẫu có grader `scaffold-applied`) When chạy `node scripts/eval-run.mjs --plugin core --scaffold --case 'skill-restraint-*' --runs 3 --max-cost-usd <đã duyệt> --model claude-sonnet-5-6` rồi với `claude-opus-5-6` trên bản chưa sửa, và script đếm `tool_use` tên `Skill` trong trace Then `report.md` ghi, cho mỗi model, số lần gọi `Skill` mỗi case, tổng theo từng lượt, độ lệch (max trừ min của ba tổng theo lượt) và đường cơ sở; lượt không đọc file mẫu (scaffold không áp dụng) bị loại khỏi tổng và được đếm riêng; report và trace của mỗi lần chạy được chép vào thư mục request theo tên `<model>-<before|after>` trước khi chạy lần kế.
- [ ] **AC1.2** — Given đường cơ sở của AC1.1 When xét từng model riêng, và mọi model đều có tổng bằng 0 hoặc độ giảm sau sửa không vượt độ lệch của model đó Then request kết thúc không đổi chữ của `session-start.mjs` và `using-aip/SKILL.md`, `report.md` nêu lý do và ghi rằng kết quả chỉ áp cho môi trường chỉ có plugin `core`, tám case vẫn được giữ làm bộ đo. Chỉ cần một model còn gọi thừa là đi tiếp sang AC1.3.
- [ ] **AC1.3** — Given AC1.2 không áp dụng và bản chữ mới (design, mục "Chữ đề xuất") When chạy lại tám case trên cả hai model Then với mỗi model có đường cơ sở > 0: tổng lần gọi `Skill` giảm ít nhất 30% so với đường cơ sở của model đó, độ giảm lớn hơn độ lệch của model đó, và không case nào tăng; với model có đường cơ sở bằng 0: tổng vẫn bằng 0.
- [ ] **AC1.4** — Given bản chữ mới When chạy `bootstrap-skill-first`, `using-aip-trigger`, `using-aip-announces-skill` với `--runs 3` trên cả hai model Then không case nào mất từ 2 lượt pass trở lên so với cùng case trên bản chưa sửa chạy cùng ngày (n = 3 nên chênh 1 lượt coi là nhiễu; baseline Sonnet 5.5 ngày 2026-12-01 đã có `bootstrap-skill-first` 1/3 và `using-aip-announces-skill` 1/3).
- [ ] **AC1.5** — Given bản chữ mới When chạy `node scripts/routing-score.mjs` Then positive ≥ 83 và negative ≥ 95 (không dưới `rank1.lock.json`).
- [ ] **AC1.6** — Given bản chữ mới When chạy `node scripts/floor-score.mjs --json` và `node test/validate.mjs --only hooks` Then `bootstrap` ≤ 1.168, độ dài `BOOTSTRAP` ≤ 1.200 ký tự, `BOOTSTRAP` chứa `using-aip`; các pin ở bảng pin của `design.md` vẫn xanh hoặc đã đổi có ghi trong bảng trước khi đổi.
- [ ] **AC1.7** — Given nhánh hoàn tất When chạy `npm test` Then không có ca đỏ mới ngoài các ca đỏ có sẵn đã ghi ở ledger; `node cli/lib/versions.mjs --lock` đã chạy sau khi bump `core`.
