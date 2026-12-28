---
name: brainstorming
description: "Nghĩ cùng người dùng về việc chưa rõ loại, hỏi gom một thẻ rồi ghi brief.md kèm route đề xuất. Dùng khi người dùng muốn \"brainstorm\", \"nghĩ cùng\", \"chưa rõ nên làm gì\", \"ý tưởng mơ hồ\", \"bàn xem feature hay bug\". Không dùng khi đã rõ cần viết spec → engineering-spec-writing."
order: 9
title: "Brainstorming — nghĩ cùng, ghi brief và đề xuất route (dùng chung)"
runsIn: plan
invoke: per-request
effort: high
argument-hint: "[vấn đề hoặc ý tưởng]"
---

# Brainstorming (skill dùng chung)

Skill dành cho việc **chưa rõ loại**: có thể là một feature, một bug, một quyết định, một quy trình, một đợt nghiên cứu,
một tài liệu, một việc nghiệp vụ, hoặc kết luận là không làm gì. Không giới hạn domain và không giả định có code. Nghĩ
cùng người dùng ở **session chính** rồi ghi kết quả thành **`brief.md`**: một tài liệu ngắn nêu việc là gì, vì sao, thành
công trông thế nào và nên đi route nào. Skill dừng ở brief đã duyệt; làm tiếp là việc của workflow hoặc skill được chọn.

Hỏi, tóm tắt lại, đề xuất hướng và builder check **chỉ chạy ở session chính** (subagent không hội thoại với người dùng). Phần làm rõ chung (cổng "đủ thông tin", lối thoát, playback, 2–3 hướng) nằm ở
[references/clarify-core.md](references/clarify-core.md), là nguồn duy nhất.

## Ranh giới an toàn

- **Docs-only, với đúng hai ngoại lệ tường minh.** Skill chỉ ghi `brief.md`; không sinh code, không sửa file khác, không commit. Ngoại lệ: (1) HTML phụ trợ cho hiển thị trực quan ghi ở `.aip/runs/brainstorm-<slug>/` (tạo
  `.aip/.gitignore` chứa `*` nếu chưa có để git bỏ qua); (2) spike bỏ đi, **chỉ khi người dùng đồng ý**, làm ở thư mục tạm
  ngoài repo, không commit, bỏ sau khi dùng; giữ spike thì là một request mới.
- **Không bịa.** Phần đoán đánh dấu **[giả định]**, đưa vào mục "Phần đoán" của brief, không trình bày như điều người dùng đã nói.
- **Đi xem.** Nạp context nền ở bước 1 và đọc code nhỏ trong repo của việc (vài file, theo tên hoặc thư mục người
  dùng nhắc hoặc `project-knowledge/` chỉ tới; chỉ đọc) là mặc định, không cần hỏi, và làm **trước khi hỏi**: điều code
  trả lời được (vd "giỏ hàng tính tiền thế nào") không hỏi người dùng. Đi xem sâu hơn (web, tài liệu ngoài repo, quét cả cây
  hoặc nhiều module) thì nêu rõ muốn xem gì và vì sao, rồi **chờ đồng ý**.
- **Nơi lưu brief.** Trong repo code: `docs/requests/<yyyy-mm-dd>-<slug>/brief.md`. Ngoài repo code (không có
  `docs/requests/` hoặc việc không gắn với repo): hỏi người dùng muốn lưu ở đâu, không tự chọn (đưa vào lượt hỏi đầu: trong thẻ, hoặc thành một dòng mặc định); người dùng đã bỏ qua phần hỏi thì không hỏi: lưu ở `.aip/runs/brainstorm-<slug>/brief.md` và ghi lựa chọn đó là **quyết định của agent**.
- **Slug** (`<slug>` trong đường dẫn): chỉ `a-z`, `0-9`, `-`, không dấu, tối đa 60 ký tự, không có `/` hay `..`; `.aip` luôn ở gốc repo chính.
- **Không ghi đè** `brief.md` đã có khi chưa hỏi (cập nhật hay tạo bản mới).
- **Người dùng giữ cổng duy nhất:** duyệt brief. Skill không tự chạy workflow hay skill kế tiếp, trừ khi người dùng chọn "Duyệt và chạy" trên thẻ duyệt (bước 10–11).

## Quy trình — nghĩ cùng rồi ghi brief

1. **Nạp context nền và qua cổng "đủ thông tin".** Đọc `CLAUDE.md`, `project-knowledge/`, `docs/decisions/` và
   `docs/specs/` khi có; đây là phần đọc mặc định cùng code nhỏ của mục "Đi xem". Rồi qua cổng của `clarify-core.md`. Việc đã đủ rõ và nhỏ: nói
   với người dùng là **không brainstorm và không ghi brief**, rồi kết thúc skill; làm việc đó theo yêu cầu thông thường ngoài skill (không bị ràng buộc docs-only của skill này). Còn lại mới tiếp tục, và
   chốt `<slug>` ngay khi hiểu tên việc.
2. **Lượt hỏi đầu.** **Yêu cầu đã rõ** (đã nêu kết quả, dữ liệu, giới hạn; chỉ còn ca biên): không thẻ, không câu mở; sau dòng
   bỏ qua, nhắc lại cách hiểu, đánh số mặc định cho ca biên, hỏi đúng một câu "đúng không, sửa dòng nào?" (trả lời là xác
   nhận mô tả). Còn lại: một tin nhắn gồm đúng hai phần: một dòng nói người dùng có thể **bỏ qua phần hỏi** bất cứ lúc nào, và
   **một thẻ gom câu hỏi** (hỏi theo `ask-user.md` của skill `plan-execution`: một lần gọi công cụ hỏi, tối đa 4 câu, mỗi câu 2–4 lựa chọn, đáp án khuyến nghị đứng đầu; câu mở viết trong chat ngay trước lời gọi; không có công cụ thì danh sách đánh số). Mỗi câu (trừ câu mở) kèm một **đáp án khuyến nghị** để người dùng chỉ cần "đồng ý" hoặc sửa (dữ kiện agent chưa biết thì đánh dấu **[giả định]**); thẻ
   có đúng **một câu mở** để người dùng tự mô tả tình huống (thay câu mở đơn lẻ của `clarify-core.md`). Ca biên của mục "Rà ca biên" (`clarify-core.md`) có mặc định dẫn code đi vào **thẻ đầu**, các ca biên gom chung một câu của thẻ (thẻ đã có 4 câu thì gộp vào câu liên quan nhất, không thêm câu thứ 5). Các lượt sau cũng gom thành một thẻ. Người dùng bỏ qua phần hỏi
   → bỏ hỏi, bỏ playback từng phần, không đi xem thêm (ghi "chưa xem" vào Hiện trạng); agent tự chọn, ghi mọi lựa chọn là **quyết định của agent** vào brief và nêu ở thẻ duyệt brief.
3. **Nội dung cần nắm** theo [references/coverage.md](references/coverage.md): loại việc và điểm đặc biệt, vì sao bây giờ
   và thành công trông thế nào, goal/non-goal/anti-goal, tham khảo đã thấy, hiện trạng. Đó là vùng phủ để kiểm không sót,
   không đọc ra thành câu. **Mô tả trước, phương án sau.** Người dùng bí thì được đưa menu 2–3 hướng bất kỳ lúc nào (không thay đề xuất bắt buộc ở bước 7). Tự nghĩ rộng, bỏ hướng yếu, không đổ cả đống ý tưởng lên người dùng.
4. **Đề nghị đi xem** theo gạch "Đi xem" của mục Ranh giới an toàn (ngoài code nhỏ trong repo thì **chờ đồng ý**); phần chưa
   xem ghi rõ là chưa xem.
5. **Spike bỏ đi** khi người dùng cần cảm nhận mới chốt được (một mẫu, một đoạn thử): hỏi đồng ý, làm nhanh
   ở thư mục tạm ngoài repo, cho xem, rồi bỏ; không commit, không đưa vào brief như kết quả.
6. **Hiển thị trực quan** khi người dùng hiểu rõ hơn khi thấy hơn khi đọc, theo
   [references/visual.md](references/visual.md): widget inline có nút nếu phiên có công cụ hiển thị, không thì HTML cục
   bộ ở `.aip/runs/brainstorm-<slug>/`, không thì text. Không viết server riêng.
7. **Playback từng phần, rồi đề xuất hướng.** Hiểu xong một phần thì tóm tắt lại, đánh dấu chỗ đoán là **[giả định]**,
   kết bằng "sai hoặc thiếu gì?" (chi tiết ở `clarify-core.md`). Sau đó, và chỉ **sau playback**, agent đề xuất 2–3
   hướng + 1 khuyến nghị + đánh đổi, ghi cả hướng bị loại. Người dùng bỏ qua phần hỏi thì không có playback: agent vẫn
   đề xuất, tự chọn theo khuyến nghị và ghi **quyết định của agent** (xem `clarify-core.md`).
8. **Ghi brief.md nháp** theo template `brief` của `artifact-templates` (`references/brief.template.md`; bỏ khối
   `<!-- artifact-template … -->`), đặt ở nơi đã chốt ở mục Ranh giới an toàn, trạng thái `draft`. Điền khối
   `## Định tuyến` (`loại-việc`, `phạm-vi`, `đầu-ra-mong-đợi`, `rủi-ro`, `ứng-viên-route`), để `route-đã-duyệt` trống.
9. **Builder check** đọc brief nháp bằng một subagent mới theo [references/builder-check.md](references/builder-check.md): phân kết quả thành 3 nhóm (đã trả lời / nhỏ → **quyết định của agent** / của người dùng), chỉ nhóm cuối đi hỏi, gom vào **một tin nhắn**, một vòng duy nhất; người dùng đã bỏ qua phần hỏi thì không hỏi. Rồi **cập nhật brief** và chạy `node <thư mục skill artifact-templates>/scripts/check-request.mjs docs/requests/<yyyy-mm-dd>-<slug>/` (chỉ bắt lỗi cấu trúc thư mục; tự soát brief theo template; ngoài repo code thì ghi "chưa chạy check-request"). Chi tiết: `references/step-details.md`, đọc khi tới bước 9.
10. **Kiểm route rồi trình một thẻ duyệt brief.** Chạy `node <thư mục skill brainstorming>/scripts/route.mjs <brief.md> <orchestrator>` (`<orchestrator>`: `workflows/orchestrator/WORKFLOW.md` trong repo aip, hoặc `SKILL.md` của `workflow-orchestrator` trong bản cài; đọc nó qua `route.mjs` không tính là đi xem). Không tìm thấy orchestrator hoặc `route.mjs` thoát 2: ghi "chưa kiểm route", báo đường dẫn lỗi, để `route-đã-duyệt` trống. Từ JSON `{ chosen, candidates, reason, confidence }` trình **một thẻ duyệt brief** theo `ask-user.md`: mở `brief.md` ở pane file, hỏi bằng lựa chọn bấm được; người dùng **luôn ghi đè được route**. Route có risk `high`/`critical` (cột Risk của `## Registry`) đòi một câu duyệt rõ, không coi im lặng là đồng ý; câu này thay xác nhận Bước 3 của orchestrator nên chỉ ghi `route-đã-duyệt` sau khi có nó. Lựa chọn và nội dung của thẻ, kể cả "Duyệt và chạy": `references/step-details.md`, đọc khi tới bước 10.
11. **Sau khi người dùng duyệt:** ghi `route-đã-duyệt: <id | chưa-có-quy-trình>` và `Trạng thái: approved` vào brief (người dùng ghi đè thì ghi route họ chọn). Duyệt brief là **cổng duyệt duy nhất** và cũng là duyệt route. Gợi ý bước kế: `workflow-orchestrator` với brief, hoặc skill đã chọn; `chưa-có-quy-trình` thì gợi ý làm trong phiên theo brief; **không tự chạy**, trừ khi người dùng chọn "Duyệt và chạy `<route>` ngay". Request đã có design và `## Bảng part` có thể chuyển sang chế độ điều phối part: [references/orchestrator-handoff.md](references/orchestrator-handoff.md), đọc khi tới bước này. Chi tiết: `references/step-details.md`.

## Verification (trước khi báo hoàn thành)

- Đã qua cổng "đủ thông tin" (việc đủ rõ và nhỏ thì kết thúc skill mà không ghi brief); lượt đầu có dòng bỏ qua phần hỏi
  và một thẻ gom câu hỏi (đáp án khuyến nghị mỗi câu, một câu mở), hoặc đúng một câu xác nhận khi yêu cầu đã rõ; không hỏi từng câu qua nhiều lượt.
- Mọi lựa chọn agent tự đưa ra ghi **quyết định của agent**; phần đoán ghi **[giả định]**; không spike nào vào brief; đề xuất 2–3 hướng đặt sau playback (hoặc ghi quyết định của agent khi người dùng bỏ qua phần hỏi).
- Mọi việc đi xem sâu hơn (ngoài context nền và code nhỏ trong repo) đã được người dùng đồng ý; không hỏi người dùng điều đọc code là biết; file ghi ra chỉ gồm `brief.md` và hai
  ngoại lệ ở mục Ranh giới an toàn, spike đã bỏ.
- `brief.md` nháp ghi trước builder check; đúng một builder check, câu hỏi của người dùng gom trong một tin nhắn, rồi brief được cập nhật.
- `brief.md` đúng template `brief`, khối `## Định tuyến` đủ khoá, giá trị đúng tập đóng; đã chạy `check-request.mjs` (hoặc nêu lý do không chạy).
- Đã chạy `route.mjs` sau khi brief cập nhật (hoặc ghi "chưa kiểm route"); thẻ duyệt nêu route hoặc hai ứng viên hoặc
  "chưa có quy trình", quyền ghi đè, và câu duyệt rõ cho route risk cao.
- `route-đã-duyệt` và `Trạng thái: approved` chỉ ghi sau khi người dùng duyệt; chưa tự chạy bước kế, trừ khi người dùng chọn "Duyệt và chạy".

## Bản đồ tài liệu

Nạp đúng file khi cần, đừng nạp tất cả:

- [references/clarify-core.md](references/clarify-core.md): phần làm rõ chung (cổng đủ thông tin + lối thoát, nguyên tắc hỏi, playback, 2–3 hướng); `engineering-spec-writing` dùng chung file này.
- [references/coverage.md](references/coverage.md): nội dung cần nắm, làm vùng phủ kiểm không sót.
- [references/builder-check.md](references/builder-check.md): prompt mẫu cho subagent mới, 3 nhóm kết quả, một vòng hỏi.
- [references/visual.md](references/visual.md): khi nào hiển thị trực quan (widget inline → HTML cục bộ → text).
- [references/orchestrator-handoff.md](references/orchestrator-handoff.md): vào chế độ điều phối part sau khi duyệt plan, khối bàn giao cho root.
- [references/step-details.md](references/step-details.md): đọc khi tới bước 9–11 (builder check, thẻ duyệt brief, sau duyệt).
