# ADR-0010: Thay đổi một task chỉ còn một lượt review độc lập

- Trạng thái: Accepted
- Ngày: 2026-12-18
- Người quyết định: chủ repo chốt Status; request [2026-12-18-execution-weight-cut](../requests/2026-12-18-execution-weight-cut/design.md)

Liên kết: nối tiếp [ADR-0005](0005-small-task-skips-per-task-review.md); không đổi luật cỡ task của ADR-0005.

## Bối cảnh và vấn đề

Một thay đổi nhỏ ở repo này (`2026-12-18-execute-in-cli`, chỉ sửa một đoạn `ask-user.md` và một pin test) gọi khoảng 15 subagent: spec-analyst, builder check, task review, re-review, review cuối `opus`, quality auditor, re-review sau review cuối, sweep, grader. Bugfix một câu theo sau gọi thêm 4. Mặt tốt cần giữ: sweep bắt 3 lỗi thật mà review trước bỏ sót, review cuối bắt Q6 và một lỗ test ngữ cảnh [Unverified: một request]. Câu hỏi: thay đổi một task cần bao nhiêu lượt review độc lập để không mất các lỗi đó mà không chạy lặp ba lượt đọc cùng một diff?

## Yếu tố quyết định

- Không bỏ lượt review độc lập cuối nhánh với context sạch (anti-goal).
- Không hạ sàn an toàn: đường dẫn nhạy cảm, TDD `có`, `DB`, `CT`, `E2E`.
- Điều kiện đo được từ dữ liệu đã có (`git diff --numstat`, `**Files:**`), không thêm trường vào plan hay cảnh báo vào `check-request.mjs`.
- Lượt bị bỏ vẫn phải có người kiểm tiêu chí của nó.

## Các phương án

1. **A. Cắt lần chạy trùng, giữ một lượt review độc lập (đã chọn đề xuất).** Thay đổi nhỏ (không plan) hoặc plan đúng một task, đo sau commit không quá 80 dòng production: bỏ task review và re-review; review cuối và sweep gộp thành một lượt `opus`, context sạch, theo tiêu chí của cả hai prompt.
   - Ưu: execute-in-cli từ khoảng 15 xuống khoảng 5 subagent, bugfix từ 4 xuống 1–2 [Inference].
   - Nhược: mất task review riêng; lỗi mà chỉ task review từng bắt rơi sang lượt gộp.
2. **B. Inline mặc định cho thay đổi nhỏ.** Session chính tự làm, chỉ review cuối. Loại: mất sweep context sạch, nguồn bắt 3 lỗi thật.
3. **C. Chỉ sửa full suite và version, giữ nguyên review.** Loại theo lựa chọn của người dùng: bỏ phần lớn tiết kiệm subagent (khoảng 10 của execute-in-cli).

## Quyết định

Đề xuất chọn A. Điều kiện "đường một lượt" (đo sau commit, vượt thì về đường đầy đủ mà không làm lại phần đã xong): cỡ "thay đổi nhỏ" hoặc plan đúng một task; `git diff --numstat <BASE>..HEAD` tổng thêm cộng xoá của file production không quá 80; không file ngoài danh sách; không đường dẫn nhạy cảm; không file nhị phân. Lượt gộp là một subagent `opus`, context sạch, trả `spec_verdict` và kiểm `tdd.red`/`tdd.green` như review cuối, cộng tiêu chí sweep (bug tái hiện được, `file:line`, cách tái hiện), qua `result-check.mjs --role final-review`. Self-review bỏ bước 1; grader chỉ chạy khi ledger có `Sự cố:` hoặc `Ruling:` hoặc có bug tái hiện được; `engineering-quality-auditor` bỏ khi diff không có file code production. Bugfix cỡ nhỏ giữ ngưỡng riêng (một file production, không quá 20 dòng): reviewer Bước 8 nhận thêm tiêu chí sweep.

Sàn TDD `có` với plan một task: lượt gộp đọc đúng dải diff mà task review sẽ đọc (`<BASE>..HEAD` của một task duy nhất), do cùng một vai `opus` context sạch nên task đó vẫn có một lượt review độc lập riêng; sàn của ADR-0005 (task TDD `có` được review riêng) được giữ về nội dung, chỉ không có thêm lượt thứ hai đọc cùng dải. Đây là điểm người duyệt cần xem ở G1. Chỉ Status `Accepted` do người dùng đặt.

## Hệ quả

- Tốt: bớt khoảng 10 subagent mỗi thay đổi nhỏ; lượt gộp vẫn chạy ở context sạch nên giữ nguồn bắt lỗi của sweep.
- Xấu: lượt gộp phải mang tiêu chí của hai prompt nên prompt dài hơn; lỗi mà task review bắt sớm giờ chỉ lộ ở cuối.
- Xấu: ngưỡng 80 dùng lại ngưỡng cỡ Nhỏ theo diff, vốn lấy từ 12 task của một run [Unverified].
- Giảm: đối chiếu sau commit; vượt điều kiện thì về đường đầy đủ.

## Ưu nhược từng phương án

### A. Một lượt gộp

- Tốt, vì giữ review độc lập với context sạch mà bỏ hai lượt đọc trùng.
- Xấu, vì task review riêng biến mất ở đường này.

### B. Inline mặc định

- Tốt, vì rẻ nhất.
- Xấu, vì không còn người kiểm context sạch; mốc execute-in-cli cho thấy lỗi thật đến từ sweep.

### C. Giữ review

- Tốt, vì an toàn nhất.
- Xấu, vì giữ nguyên chi phí lặp của thay đổi nhỏ.

## Thông tin thêm

Xem lại khi số đo ở run kế tiếp cho thấy lượt gộp bỏ sót lỗi mà task review từng bắt, hoặc khi ledger-metrics cho thấy đường một lượt hay bị vượt ngưỡng 80.
