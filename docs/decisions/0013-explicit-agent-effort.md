# ADR-0013: Agent `sonnet` khai `effort` tường minh, chỉ hạ mức khi có số đo

- Trạng thái: Accepted (2026-12-23)
- Ngày: 2026-12-23
- Người quyết định: chủ repo duyệt hướng ở G1 và chốt giữ `high` sau review cuối của request [2026-12-23-effort-explicit](../requests/2026-12-23-effort-explicit/design.md)
- Thay thế: chỉ phần effort của [ADR-0002](0002-model-and-session-routing.md). Quyết định về model theo tầng việc, cố định model theo phiên và xoay phiên của ADR-0002 giữ nguyên.

## Bối cảnh và vấn đề

ADR-0002 đặt `sonnet` luôn dùng `effort: high`, và validator báo lỗi với mọi giá trị khác. Đó là chính sách có chủ đích: người dùng chọn `high` dù biết mặc định sản phẩm là `medium`. Quy tắc ép cứng khiến không agent nào hạ được mức, kể cả khi có số đo. Tài liệu của Anthropic khuyên thử vài mức rồi khai tường minh một mức (trích dẫn ở [requirement.md](../requests/2026-12-23-effort-explicit/requirement.md), mục Bối cảnh). Câu hỏi: ai quyết định `effort` của từng agent, và dựa vào đâu?

## Yếu tố quyết định

- Mức `effort` phải đọc được trong frontmatter, không phụ thuộc mặc định của sản phẩm.
- Chỉ hạ mức khi có số đo trên chính agent đó, với model đang dùng.
- Agent chưa đo không đổi hành vi.

## Các phương án

1. **A. Khai tường minh một mức hợp lệ, hạ mức theo số đo từng agent (đã chọn).**
   - Ưu: mỗi lần đổi mức có số liệu đi kèm; validator vẫn bắt agent quên khai.
   - Nhược: phải chạy thí nghiệm cho từng agent; validator không biết mức nào đã đo.
2. **B. Giữ ép `high` cho mọi agent `sonnet`.** Loại: chặn cả thay đổi đã có số đo.
3. **C. Bỏ trường `effort`, dùng mặc định sản phẩm.** Loại: hành vi của agent đổi theo mặc định sản phẩm mà repo không có dấu vết.
4. **D. Hạ mọi agent `sonnet` xuống `medium`.** Loại: không có số đo.

## Quyết định

Chọn A.

- Agent `sonnet` phải khai `effort` thuộc `low`, `medium`, `high`, `xhigh`, `max`. Thiếu thì validator báo lỗi.
- Mọi agent `sonnet` hiện giữ `high`. Phiên `sonnet` và subagent `sonnet` ngoài plugin cũng dùng `high` cho tới khi có số đo.
- `opus` mặc định `medium`, chỉ dùng `high` cho việc nặng; `haiku` giữ mặc định. Hai quy tắc này chép lại từ ADR-0002, không đổi.

### Vì sao chưa hạ agent nào

Thí nghiệm ngày 2026-12-23 đo ba agent, ba lượt mỗi mức ([results.json](../requests/2026-12-23-effort-explicit/experiment/results.json), [report.md](../requests/2026-12-23-effort-explicit/report.md)). Cả ba đạt ngưỡng đặt trước:

| Agent | Điểm `medium` | Điểm `high` | `subagent_tokens` trung bình, `medium` so với `high` |
|---|---|---|---|
| `backend-reviewer` | 6, 6, 6 (trên 6) | 6, 6, 6 | 54.123 so với 55.620 (−2,7%) |
| `backend-test-writer` | 6, 6, 6 (trên 6) | 6, 6, 0 | 50.752 so với 54.421 (−6,7%) |
| `backend-implementer` | 8, 8, 8 (trên 8) | 8, 8, 8 | 53.940 so với 55.539 (−2,9%) |

Chủ repo không dùng kết quả này để hạ mức, vì:

- Theo review cuối, 18 lượt chạy trên Sonnet 5.5, còn alias `sonnet` nay chạy Sonnet 5.6.
- Điểm của reviewer và implementer chạm trần ở cả hai mức, nên ngưỡng chỉ còn dựa vào chiều chênh token.
- Test-writer `high` thua điểm chỉ vì một lượt bị chấm 0, mà lượt đó bắt đúng một lỗi của mã gốc. Một số tín hiệu khác ngoài điểm chính cũng nghiêng về `high`.

## Hệ quả

- Không agent nào đổi hành vi ở request này. Đổi mức sau này là sửa một dòng frontmatter, không phải sửa validator.
- Muốn hạ mức thì đo lại trên model đang dùng, với fixture đủ khó để điểm không chạm trần, và ghi kết quả vào ADR này.
- Riêng `backend-reviewer` và `frontend-reviewer` phải sửa thêm pin `effort: high` ở `test/content/31-workflow-self-sufficient.pin.mjs`.
- Agent Codex không nhận giá trị này khi model là `sonnet` (`adapters/_shared/agents.mjs`).
