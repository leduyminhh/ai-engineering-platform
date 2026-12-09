# Vòng chốt cấu trúc thư mục đích

Tham chiếu cho phần 3b của `SKILL.md`: người dùng chốt cây thư mục đích trên một trang HTML tĩnh, kết quả là `project-knowledge/structure.json`. Công cụ là `structure/structure-tool.mjs`, schema ở `structure/structure-schema.md`. Cả hướng project đã tồn tại và `backend-init` dùng cùng vòng này.

## Các bước

1. **Bản nháp.** Sau khi người dùng chọn kiến trúc đích (bước 3), dựng `.aip/structure/draft.json` theo `structure/structure-schema.md` (`version`, `stack`, `arch`, `basePackage`, `tree`). Cây seed từ mục cấu trúc thư mục của `architecture/<stack>-<kiểu>.template.md`, thêm tên khái niệm nghiệp vụ lấy từ `scan.md`. Mô-đun Maven con ghi `kind: module`.
2. **Dựng trang.** `node structure/structure-tool.mjs render .aip/structure/draft.json --out .aip/structure/editor.html`. Lệnh từ chối JSON sai (exit 1, không ghi file) và tạo `.aip/.gitignore` nếu thiếu. Mở `editor.html` ở panel của app hoặc bằng trình duyệt qua `file://`; trang không gọi mạng.
3. **Người dùng sửa.** Trang có: mở/đóng nhánh, thêm con, đổi tên, xoá (kèm cây con), ghi chú vai trò, nhập JSON, xuất JSON và Markdown. Ô kind (`module`/`package`) không có trên trang: đổi `kind` bằng cách sửa JSON rồi Nhập JSON. Kết quả quay về một trong hai đường: nút Tải file lưu đè `.aip/structure/draft.json`, hoặc dán JSON vào chat và session chính ghi ra `draft.json`.
4. **Kiểm.** `node structure/structure-tool.mjs check-structure .aip/structure/draft.json`. Exit 1 thì nêu từng lỗi và quay lại bước 3. Cảnh báo (thiếu hoặc đổi tên tầng gốc chuẩn của kiến trúc) không chặn: nêu cho người dùng quyết.
5. **Xác nhận trong chat.** In cây bằng `node structure/structure-tool.mjs markdown .aip/structure/draft.json` và hỏi một thẻ: chốt hay sửa tiếp. Chỉ lời xác nhận trong chat mới tính; tải file hay đóng trang không tính.
6. **Ghi bản chốt.** `project-knowledge/structure.json` chỉ được ghi khi đủ ba điều kiện: `check-structure` exit 0, người dùng đã xác nhận ở bước 5, và đang ở nhánh làm việc của bước 6 (không phải `main`, `master`, `dev`, `develop`). Ở bước 3b chưa có nhánh nên chỉ có bản nháp trong `.aip/structure/`, không ghi gì vào cây làm việc. File `structure.json` đã tồn tại thì không đè: hỏi người dùng trước. Commit cùng ADR của bước 6 qua `core:git-workflow`.
7. **Khối Markdown.** Ở bước 9 (cổng G5), ghi cây vào `project-knowledge/source-structure.md`: lưu đầu ra của `markdown` ra file tạm rồi chạy `node structure/structure-tool.mjs write-block project-knowledge/source-structure.md --block structure --from <file tạm>`. Khối chỉ dẫn trong `CLAUDE.md` (≤ 8 dòng: stack, kiến trúc, `basePackage`, đường dẫn `structure.json`) ghi bằng `write-block CLAUDE.md --block structure --from <file> --max-lines 8`. `write-block` chỉ đổi phần giữa marker `<!-- aip:structure begin -->` và `<!-- aip:structure end -->`; marker hỏng thì từ chối, sửa tay rồi chạy lại.

## Khi không có Node hoặc không mở được trang

- Không có Node: các lệnh `render`, `check-structure`, `markdown`, `write-block` đều ghi `not_run` kèm lý do. Tự kiểm bằng tay theo bảng ràng buộc ở `structure/structure-schema.md` (tên node chỉ `[A-Za-z0-9._-]`, không `..`, độ sâu ≤ 8, tổng ≤ 500 node, `basePackage` đúng khuôn), rồi ghi `structure.json` sau khi người dùng xác nhận.
- Không mở được trang: đưa cây dạng Markdown vào chat, nhận chỉnh sửa bằng lời, cập nhật `draft.json` và lặp bước 4–5.
