# ADR-0013: Agent `sonnet` khai `effort` tường minh, mức do số đo từng agent quyết định

- Trạng thái: Accepted (2026-12-23)
- Ngày: 2026-12-23
- Người quyết định: chủ repo duyệt hướng và phạm vi đo ở G1 của request [2026-12-23-effort-explicit](../requests/2026-12-23-effort-explicit/design.md)
- Thay thế: chỉ phần effort của [ADR-0002](0002-model-and-session-routing.md). Quyết định về model theo tầng việc, cố định model theo phiên và xoay phiên của ADR-0002 giữ nguyên.

## Bối cảnh và vấn đề

ADR-0002 đặt `sonnet` luôn dùng `effort: high`, và validator báo lỗi với mọi giá trị khác. Mặc định của Sonnet 5.6 là `medium`; tài liệu của Anthropic khuyên thử vài mức rồi khai tường minh một mức. Quy tắc ép cứng khiến không agent nào hạ được mức, kể cả khi có số đo. Câu hỏi: ai quyết định `effort` của từng agent, và dựa vào đâu?

## Yếu tố quyết định

- Mức `effort` phải đọc được trong frontmatter, không phụ thuộc mặc định của sản phẩm.
- Chỉ hạ mức khi có số đo trên chính agent đó.
- Agent chưa đo không đổi hành vi.

## Các phương án

1. **A. Khai tường minh một mức hợp lệ, hạ mức theo số đo từng agent (đã chọn).**
   - Ưu: mỗi lần đổi mức có số liệu đi kèm; validator vẫn bắt agent quên khai.
   - Nhược: phải chạy thí nghiệm cho từng agent; validator không biết mức nào đã đo.
2. **B. Giữ ép `high` cho mọi agent `sonnet`.** Loại: chặn cả thay đổi đã có số đo.
3. **C. Bỏ trường `effort`, dùng mặc định sản phẩm.** Loại: hành vi của agent đổi theo mặc định sản phẩm mà repo không có dấu vết.
4. **D. Hạ mọi agent `sonnet` xuống `medium`.** Loại: 13 agent chưa có số đo.

## Quyết định

Chọn A.

- Agent `sonnet` phải khai `effort` thuộc `low`, `medium`, `high`, `xhigh`, `max`. Thiếu thì validator báo lỗi.
- `opus` mặc định `medium`, chỉ dùng `high` cho việc nặng; `haiku` giữ mặc định. Hai quy tắc này chép lại từ ADR-0002, không đổi.
- `high` là giá trị giữ lại cho agent chưa đo hoặc không đạt ngưỡng.
- Ngưỡng nhận `medium`, xét riêng từng agent: điểm trung bình không thấp hơn `high`, điểm thấp nhất không thấp hơn điểm thấp nhất của `high`, và token trung bình thấp hơn.

Số đo ngày 2026-12-23, ba lượt mỗi mức ([results.json](../requests/2026-12-23-effort-explicit/experiment/results.json)):

| Agent | Điểm `medium` | Điểm `high` | Token trung bình `medium` so với `high` | Kết luận |
|---|---|---|---|---|
| `backend-reviewer` | 6, 6, 6 (trên 6) | 6, 6, 6 | 54.123 so với 55.620 (−2,7%) | `medium` |
| `backend-test-writer` | 6, 6, 6 (trên 6) | 6, 6, 0 | 50.752 so với 54.421 (−6,7%) | `medium` |
| `backend-implementer` | 8, 8, 8 (trên 8) | 8, 8, 8 | 53.940 so với 55.539 (−2,9%) | `medium` |

Điểm 0 của `backend-test-writer` là lượt có một test đỏ trên mã gốc (cân nặng `NaN`), chấm 0 theo quy tắc đặt trước. Bỏ riêng ca đó thì lượt này đạt 6/6; agent vẫn đạt ngưỡng ở cả hai cách tính.

## Hệ quả

- Ba agent trên đổi sang `medium`; 13 agent `sonnet` còn lại giữ `high`.
- Bằng chứng yếu. Điểm gần như luôn chạm trần nên thí nghiệm không cho biết hai mức khác nhau ra sao ở việc khó hơn. Token trung bình chênh khoảng 3% ở reviewer và implementer, khoảng 7% ở test-writer. [Inference] Với ba lượt mỗi mức, mức chênh 3% có thể chỉ là nhiễu.
- [Unverified] Chưa quan sát trực tiếp được tham số `effort` lúc gọi có đổi mức suy nghĩ hay không.
- Nếu một trong ba agent bỏ sót lỗi ở việc thật, trả dòng `effort` về `high` và ghi lý do vào ADR này. Theo tài liệu [sub-agents](https://code.claude.com/docs/en/sub-agents), tham số `effort` lúc gọi ghi đè frontmatter cho riêng lượt đó (Claude Code 2.1.292 trở lên).
- Muốn hạ mức cho agent khác thì chạy cùng kiểu thí nghiệm, nên dùng fixture khó hơn để điểm không chạm trần.
- Agent Codex không nhận giá trị này khi model là `sonnet` (`adapters/_shared/agents.mjs`).
