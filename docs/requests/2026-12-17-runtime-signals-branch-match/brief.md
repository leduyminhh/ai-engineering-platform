# Brief: runtime-signals ghép nhánh ngoài feature/ fix/ worktree
- Ngày: 2026-12-17
- Trạng thái: approved

## Vấn đề và loại việc
`core/skills/plan-execution/scripts/runtime-signals.mjs` chỉ coi một dòng transcript là của request khi `gitBranch` là
`feature/<slug>`, `fix/<slug>` hoặc `worktree-<slug>-p<nn>`. Project dùng tên nhánh khác (project-con: `refactor/ten-request-*`,
`claude/<tên ngẫu nhiên>`, `chore/*`) chỉ còn đường ghép theo đường dẫn: tin nhắn người dùng phải nhắc `docs/requests/<request>`.
Lần quét của skill `aip-evolve` cho request `<request-be>` ra 1 phiên, 0 tín hiệu, dù thư mục transcript của
project có hàng chục phiên. Bước tự rà soát ở G3 vì thế không thấy các lần người dùng sửa hay ngắt, và `evol.jsonl` của request đó chỉ có 7 sự cố.
Loại việc: bug của tooling (feature nhỏ cho `scan`). Có điểm đặc biệt: dữ liệu bằng chứng nằm ở project công ty, không đưa vào repo.

## Vì sao bây giờ và thành công trông thế nào
Cụm `skill-day-sai-lenh:plan-execution` và `review-bo-sot:plan-execution` đang đứng đầu `evolution/clusters.md`; nguồn tín hiệu runtime
thiếu làm các cụm đó đếm thiếu ở project không dùng nhánh theo mẫu aip.
Thành công: chạy lại `runtime-signals.mjs scan` cho request <request-be> trả số tín hiệu lớn hơn 0, và một test tổng hợp chứng minh
nhánh `refactor/…` và `claude/…` được ghép đúng mà không ghép nhầm request khác.

## Goal, non-goal, anti-goal
- Goal: `scan` nhận thêm cờ `--branch <tên>` (lặp được) và đọc nhánh của request từ dòng trạng thái `in-progress — nhánh <b>` trong `design.md` khi có; các dòng có `gitBranch` khớp được lấy, không phụ thuộc phiên có nhắc đường dẫn.
- Non-goal: nhắc ghi `evol.jsonl` (`evol-remind.mjs`, `session-start.mjs`) chỉ phát khi ledger có `Plan: complete` hoặc `Part: complete`; để request riêng.
- Non-goal: đổi cách chấm của grader hay schema `evol.jsonl`.
- Anti-goal: đoán nhánh bằng cách lấy mọi nhánh không bảo vệ (dễ ghép nhầm phiên của việc khác); đưa transcript hay nội dung project công ty vào repo aip.

## Hiện trạng và tham khảo đã thấy
- Đã đọc: `core/skills/plan-execution/scripts/runtime-signals.mjs` dòng 120–201 (`REQUEST_BRANCH`, `requestBranches`, `scan`), `docs/requests/2026-12-08-runtime-signal-capture/design.md` Quyết định 13–14 và mục ghép phiên (dòng 25–36, 54–55, 116–120), `core/hooks/scripts/evol-remind.mjs` (điều kiện ledger complete), `core/skills/artifact-templates/scripts/check-request.mjs:159`.
- Đã đếm trên máy này (chỉ tên nhánh, không nội dung): transcript của project-con có 33 giá trị `gitBranch` khác nhau, gồm `develop`, `refactor/ten-request-p04-b`, `refactor/ten-request-5-dau`, `claude/ten-ngau-nhien-p05`, `chore/ten-viec-khac`; không nhánh nào khớp mẫu của `requestBranches`.
- Quyết định 13 của design cũ viết dòng ở nhánh "khác" (vd master) chỉ lấy khi phiên nhắc đường dẫn request; chính quyết định này làm nhánh `refactor/*` rơi vào đường dẫn.
- Chưa xem: nội dung transcript của repo-git (không cần để sửa, và là dữ liệu công ty); `git branch` thật của project-con; design của các request repo-git khác có dòng nhánh hay không.

## Hướng đã cân nhắc
1. **Cờ `--branch` kèm đọc nhánh từ `design.md` (chọn).** Rõ ràng, không đoán. Đánh đổi: dòng nhánh trong `design.md` chỉ có khi `in-progress`; sau khi merged `Trạng thái` chỉ còn `merged <hash>`, nên với request đã merged phải truyền `--branch` tay hoặc quét ngay trước merge.
2. Mọi nhánh trừ master/main/develop và nhánh của request khác, từ ngày request: không cần cấu hình nhưng ghép nhầm phiên việc khác; loại.
3. Chỉ cờ `--branch`: đơn giản nhưng skill tự rà soát ở G3 không tự có tín hiệu; loại.

## Quyết định của agent
- Slug `runtime-signals-branch-match`, brief lưu trong checkout chính (master, chưa commit, chưa tạo nhánh) vì phiên này bị ràng buộc không tạo nhánh.
- Tên cờ là `--branch`, lặp được, giá trị là tên nhánh đúng chữ (không glob) để tránh khớp rộng; người dùng chưa chọn tên.
- Cách kiểm: một vector test tổng hợp (transcript giả có `refactor/…` và `claude/…`) cộng chạy lại trên repo-git một lần bằng tay, kết quả chỉ ghi số tín hiệu vào brief, không ghi nội dung.
- Builder check (một subagent mới) hỏi 5 câu; cả năm xếp nhóm "nhỏ", agent tự quyết như dưới đây. Người dùng sửa được ở thẻ duyệt brief.
- Route: đây là sửa lỗi script tooling nên `loại-việc: bug`, `phạm-vi: code-be` (script Node, không có mục nào khớp hơn trong tập đóng), route đề xuất `workflow-bugfix`; `workflow-feature` chỉ khi người dùng muốn cờ `--branch` thành tính năng có design riêng.
- Tiêu chí nghiệm thu chính là test tổng hợp (ghép đúng nhánh của request, không ghép nhánh của request khác). Chạy lại trên repo-git chỉ là kiểm phụ, không dùng số lớn hơn 0 làm tiêu chí đạt; truyền `--branch` chỉ cho các nhánh mang tên part của chính request (`refactor/ten-request-*`, `refactor/ten-request-b-*`, `claude/ten-ngau-nhien-*`), không truyền `develop`, `chore/*`.
- Nếu quét lại với nhánh đúng mà vẫn 0 tín hiệu thì không phải lỗi của bản sửa: ghi kết luận "nguyên nhân 0 nằm chỗ khác" và mở việc điều tra riêng; test tổng hợp vẫn là tiêu chí đạt.
- Output của `scan` có `excerpt` (trích đoạn tin nhắn), nên lần chạy trên repo-git ghi vào `--out` ở thư mục scratchpad ngoài repo và chỉ đọc số đếm theo loại; không dán excerpt vào brief, log hay commit.
- Ngữ nghĩa nhánh mới: dòng có `gitBranch` khớp nhánh từ cờ hoặc từ `design.md` được lấy dù phiên không nhắc đường dẫn request (thay cho đường dẫn ở Quyết định 13 của design 2026-12-08 với nhánh khớp); cờ và dòng nhánh của `design.md` hợp lại (union); nhánh bảo vệ `master`, `main`, `develop`, `HEAD` truyền vào `--branch` vẫn chịu lọc ngày và điều kiện nhắc đường dẫn như hiện nay, để `--branch develop` không hút mọi phiên.
- Sửa hành vi này kéo theo cập nhật `docs/requests/2026-12-08-runtime-signal-capture/design.md` (Quyết định 13–14), spec sống `docs/specs/evolution/spec.md` R4–R5 nếu file này có mô tả ghép nhánh, và bump version `core/.manifest.json` rồi `node cli/lib/versions.mjs --lock`.

## Phần đoán
- [giả định] `design.md` của request repo-git có dòng `in-progress — nhánh <b>` trong lúc làm; chưa kiểm trên các request thật của repo-git.
- [giả định] 0 tín hiệu là do ghép nhánh sai, không phải do transcript thật sự không có lời sửa nào; chỉ xác nhận được sau khi sửa và quét lại.
- [giả định] Hướng 1 đủ cho cả worktree `claude/<tên ngẫu nhiên>`: các phiên này phải được liệt kê bằng `--branch` từng cái hoặc ghép theo đường dẫn; chưa có cách tự suy.

## Định tuyến
loại-việc: bug
phạm-vi: code-be
đầu-ra-mong-đợi: `runtime-signals.mjs scan` ghép được nhánh ngoài mẫu feature/fix/worktree qua cờ `--branch` và dòng nhánh của design.md, có test tổng hợp, design và spec cũ cập nhật, core bump version
rủi-ro: ghép nhầm phiên của request khác khi hai request dùng chung tên nhánh; với request đã merged, design.md không còn tên nhánh nên cờ `--branch` phải truyền tay
ứng-viên-route: [workflow-bugfix, workflow-feature]
route-đã-duyệt: workflow-bugfix
