# ADR-0011: Cấu hình aip-gate theo tầng khai trong một file global có `scopes`

- Trạng thái: Accepted (2026-12-21)
- Ngày: 2026-12-18
- Người quyết định: chủ repo chốt Status; request [2026-12-18-aip-gate-layered](../requests/2026-12-18-aip-gate-layered/design.md)

## Bối cảnh và vấn đề

Hook của `core` chỉ đọc `<git-root>/.claude/aip-gate.json`; thư mục ngoài repo git không có cấu hình nào. Người làm việc trong một workspace nhiều repo (thư mục cha không phải repo git) không khai quyền được một lần ở thư mục cha. Với file project, git cho tín hiệu tin cậy (file đã commit thì khoá nới quyền bị bỏ); thư mục ngoài git không có tín hiệu như vậy. Câu hỏi: khai quyền cho cả cây thư mục ở đâu, mà không cho người ghi được thư mục cha tự nới quyền?

## Yếu tố quyết định

- Không thêm nguồn cấu hình mà người khác ngoài chủ máy ghi được.
- Không có file global thì hành vi không đổi.
- Hook chạy ở mọi lời gọi tool: không đi ngược cây thư mục trên đĩa.
- Người dùng khai một lần, project riêng vẫn ghi đè được.

## Các phương án

1. **A. Một file global `<home>/.claude/aip-gate.json` (`<home>` = `os.userInfo().homedir`, không theo `HOME`/`USERPROFILE`/`CLAUDE_CONFIG_DIR` để repo lạ không đổi được gốc tin cậy qua biến môi trường), khoá `scopes` theo đường dẫn tuyệt đối (đã chọn).**
   - Ưu: chỉ tin thư mục cấu hình Claude của chính tài khoản người dùng, nơi đã có quyền lớn hơn mọi khoá của gate; tìm scope là so chuỗi, không đọc thêm file; một nơi để xem toàn bộ quyền đã cấp.
   - Nhược: cấu hình không nằm cạnh workspace; đổi chỗ workspace phải sửa đường dẫn; repo lạ clone vào dưới một scope nhận quyền của scope.
2. **B. File ở thư mục gốc, chỉ tin khi thư mục có trong `trustedRoots` của file global.** Loại: vẫn phải sửa file global, quyền nằm ở hai nơi, hook đọc file mỗi cấp thư mục, người ghi được thư mục gốc đổi được nội dung sau khi đã được tin.
3. **C. Tin mọi file ở thư mục cha ngoài git.** Loại: file zip giải nén, ổ mạng dùng chung hay script cài đặt bật được `allowEnvFiles` hoặc `mode: open`.

## Quyết định

Chọn A. Người dùng chốt ở bước làm rõ (2026-12-18): tầng global nhận mọi khoá trừ `mode` (`mode` chỉ khai trong scope hoặc file project); thứ tự ưu tiên tăng dần global → scope nông → scope sâu → file project; khoá vô hướng lấy tầng gần nhất, khoá cấp quyền đường dẫn và `mcpDeny` gộp hợp, `mcpAllow` lấy giao; file project giữ quy tắc tin cậy theo git như cũ. Sau review bảo mật, agent chốt thêm: đường dẫn file global lấy từ hồ sơ tài khoản, không từ biến môi trường; `aip permissions sync` và `aip init --full` không bỏ rule `deny Read(.env)` vì scope.

## Hệ quả

- `gate-file.mjs` có resolver tầng; mọi hook và CLI đọc gate hiệu lực qua nó.
- `aip permissions status` in gate hiệu lực và nguồn của từng khoá.
- Hook không đọc file cấu hình ở thư mục cha; thư mục ngoài git chỉ nhận quyền qua `scopes`.
- Rủi ro chấp nhận: agent tự viết script vẫn sửa được file global (giới hạn đã có của hook, ảnh hưởng rộng hơn); không realpath nên junction trong scope trỏ ra ngoài nhận quyền của scope.
