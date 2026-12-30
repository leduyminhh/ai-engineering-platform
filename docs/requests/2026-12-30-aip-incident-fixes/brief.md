# Brief: sửa các lỗi aip còn mở sau khi gom cụm sự cố
- Ngày: 2026-12-30
- Trạng thái: approved

## Vấn đề và loại việc
Gom `evol.jsonl` của 4 project được 22 cụm sự cố. Hai cụm lớn nhất trỏ vào `plan-execution`. Đối chiếu với mã ở `master` còn bốn lỗ hổng cần sửa: hai ở script, hai ở văn bản hướng dẫn.

1. `ledger.mjs` ghi cả dòng rác: `--help` và `Task 3: minor (deferred): x` đều qua kiểm; dòng minor viết sai dạng sau đó không hiện ở `--minors`.
2. `handoff-auto.mjs` chọn ledger mới sửa nhất, không xét nhánh hay worktree của phiên, nên bản nháp bàn giao có thể ghi việc của phiên khác.
3. Phiên worktree làm theo hướng dẫn ghi report vào `.aip` ở checkout gốc thì bị cơ chế cô lập chặn; `task-loop.md` không nói cách làm.
4. Review cuối để lọt hai dạng lỗi mà lượt quét độc lập bắt được: văn bản lệch với script kiểm nó, và quy tắc loại hay chặn mới không được thử với ca hợp lệ.

## Vì sao bây giờ và thành công trông thế nào
Số liệu cụm vừa gom xong và hai cụm đầu có điểm cao hơn hẳn phần còn lại (58 và 53, cụm thứ ba 11).

Thành công: mỗi mục có test hoặc pin đỏ trước rồi xanh; `npm test` xanh; version bump và lock một lần; không sửa `description` của skill.

## Goal, non-goal, anti-goal
- Goal: bốn mục trên.
- Non-goal: cụm `bo-cong`, `sai-route-skill` và các cụm nhỏ; đóng cụm (`cluster.mjs close` đòi `eval-baseline compare` thoát 0, mà eval đang dừng); cập nhật bản cài trên máy người dùng; chạy eval thật.
- Anti-goal: thêm cổng duyệt hay bước quy trình mới; viết lại cả skill; nới điều kiện của hook.

## Hiện trạng và tham khảo đã thấy
- `core/skills/plan-execution/scripts/ledger.mjs:33` (`EVENT_FORMATS`): không có mẫu cho dòng `minor (deferred):`, không từ chối dòng mở đầu bằng `--`. Đã gọi `validateLine` với hai dòng ví dụ, cả hai được chấp nhận.
- `core/hooks/scripts/handoff-auto.mjs:59`: sắp theo `mtime`, lấy ledger đầu tiên chưa xong.
- `core/skills/plan-execution/references/task-loop.md`: không có chữ `worktree`.
- `core/skills/plan-execution/references/prompts/final-review.md:48` (`Dạng lỗi phải thử`): chưa có hai dạng ở mục 4.
- Đã sửa ở `master`, không nằm trong phạm vi: tóm tắt sau compact bị tính là câu sửa của người dùng (`acb8a1a5`), `ledger.mjs` bỏ đối số thừa (`beb64049`). Bản cài lúc gom cụm là core 1.60.1 nên chưa có hai bản sửa này.
- Hai cụm `hook-de-lot` đã đối chiếu, không còn tái hiện: bảy lệnh thử quanh `allowEnvFiles` cho kết quả đúng (`.env` trong scope cho qua, sáu cách đọc `.env` thư mục anh em đều `ask`), đường dẫn ngoài root có dấu cách ở `confined` bị `deny`, `test/contract/91-guard-mcp` 96 pass. Chỉ thử cú pháp Bash, chưa thử PowerShell.
- Chưa xem: `orchestrator.md` và `model-routing.md` có hướng dẫn ghi `.aip` từ worktree hay không.

## Hướng đã cân nhắc
- **Một request cho cả bốn mục** (chọn): cùng thuộc `core`, bump và lock một lần.
- Tách script (1, 2) khỏi văn bản (3, 4): diff dễ duyệt hơn nhưng hai lần bump và hai lần duyệt.
- Chỉ cập nhật bản cài: xử lý được phần đã sửa ở `master`, không đụng tới bốn mục còn mở.

## Quyết định của agent
- Mục 2: ledger khớp phiên theo slug của request suy từ tên nhánh (`feature/<slug>`, `fix/<slug>`, `worktree-<slug>-p<nn>`), nên phiên gốc vẫn nhận ledger các part của nó. Không ledger nào khớp thì không ghi bản nháp. Hai phiên cùng checkout và cùng nhánh: ngoài phạm vi.
- Mục 3: cơ chế chặn là cô lập worktree của Claude Code (không phải hook aip), chặn công cụ Write/Edit vào checkout gốc; script Node của plugin vẫn ghi được. Gặp trực tiếp ở phiên chính trong lượt chạy 2026-12-30. Nơi đặt report do design chọn, phải là nơi `result-check.mjs` và review cuối đọc được; không nới hook.
- Mục 1, 2 có test đỏ trước; mục 3, 4 là văn bản nên kiểm bằng pin nội dung.

## Phần đoán
- [giả định] Tên nhánh đủ để suy ra slug cho mọi request đang chạy; nhánh đặt tên khác quy ước thì mất bản nháp.

## Định tuyến
loại-việc: bug
phạm-vi: code-be
đầu-ra-mong-đợi: bốn lỗ hổng của aip được sửa trên một nhánh, có test đỏ rồi xanh
rủi-ro: trùng bump core với nhánh feature/plugin-enrich-research chưa merge; khớp nhánh quá chặt thì mất bản nháp bàn giao
ứng-viên-route: [workflow-bugfix, workflow-feature]
route-đã-duyệt: workflow-bugfix
