# Thiết kế tool và server MCP cho LLM

Tham chiếu cho `backend-llm-integration`, dùng khi định nghĩa tool cho model gọi hoặc dựng server MCP. Tool là hợp đồng giữa phần mềm tất
định và agent không tất định, nên thiết kế cho agent, không bọc nguyên endpoint. Không nêu tên tham số API của nhà cung cấp.

## Mục lục

- Mô tả tool
- Gộp tool và đặt tên
- Schema và tham số
- Kết quả và lỗi trả về
- MCP
- Chọn Skill, MCP, tool tự viết hay mở rộng built-in

## Mô tả tool

- Mô tả là yếu tố ảnh hưởng nhiều nhất tới việc model dùng đúng. Viết như giải thích cho người mới vào nghề.
- Nêu: mục đích, **khi nào dùng và khi nào không dùng**, nghĩa từng tham số, lưu ý và ranh giới với tool khác.
- Thêm ví dụ gọi và ca biên (đầu vào rỗng, không tìm thấy, quá nhiều kết quả).
- Dấu hiệu mô tả chưa đủ: nhiều lỗi tham số, hoặc model chọn nhầm tool. Sửa mô tả hoặc ví dụ trước khi sửa code.

## Gộp tool và đặt tên

- Gộp các tool chồng chéo. Người đọc không phân biệt được hai tool thì agent cũng không.
- Đặt tên có tiền tố theo dịch vụ hay tài nguyên (namespace) để tránh trùng và dễ chọn.
- Thiết kế tool theo workflow (vd tìm theo điều kiện, gộp chuỗi gọi thường đi cùng nhau), không theo từng endpoint của API bên dưới.

## Schema và tham số

- Tên tham số rõ nghĩa (`user_id` thay vì `id`), khó dùng sai (nhận đường dẫn tuyệt đối thay vì tương đối).
- Schema chặt: kiểu, enum, ràng buộc. Bật chế độ strict của nhà cung cấp khi có để input theo đúng schema; vẫn validate luật nghiệp vụ trong
  code trước khi chạy tool.
- Chi tiết API: gọi skill `claude-api` nếu có; không có thì đọc trang "Strict tool use" ở docs nhà cung cấp, domain gốc `platform.claude.com`.

## Kết quả và lỗi trả về

- Trả trường tín hiệu cao (tên, trạng thái) thay vì id cấp thấp; cho tuỳ chọn mức chi tiết khi kết quả lớn.
- Phân trang, lọc, cắt ngắn với **giới hạn mặc định hợp lý**. Dấu hiệu thiếu giới hạn: model gọi lặp thừa để lấy thêm dữ liệu.
- Lỗi trả về nói cách sửa kèm ví dụ input đúng, không trả mã lỗi mờ hay traceback. Trả kết quả đánh dấu lỗi để model tự sửa và gọi lại,
  vòng gọi lại có trần (xem mục 4 của `agent-patterns.md`).

## MCP

- MCP có ba loại thành phần: resources (dữ liệu để đọc), tools (hành động), prompts (mẫu tương tác). Dựng loại nào theo việc, không dồn tất cả vào tools.
- STDIO cho tiến trình cục bộ, do một ứng dụng khởi chạy. HTTP khi nhiều ứng dụng dùng chung một server.
- Server HTTP thì áp mục 3 "Bảo mật tối thiểu cho server HTTP" của [mcp-llm.md](mcp-llm.md).

## Chọn Skill, MCP, tool tự viết hay mở rộng built-in

Chọn theo phạm vi dùng lại:

| Phạm vi | Chọn |
|---|---|
| Quy trình hay chỉ dẫn lặp lại cho một nhóm việc, không cần gọi hệ thống ngoài | Skill |
| Nhiều ứng dụng hay nhiều agent cùng dùng một nguồn dữ liệu hoặc hành động | Server MCP |
| Chỉ một tính năng của một ứng dụng, logic gắn chặt với code đó | Tool tự viết trong ứng dụng |
| Công cụ built-in đã gần đủ | Mở rộng built-in thay vì viết mới |

Chi tiết từng cơ chế: gọi skill `claude-api` nếu có; không có thì đọc docs nhà cung cấp tại domain gốc `platform.claude.com`, trang "Define tools".
