# ADR-0012: Lệnh `aip` ghi đúng một file global để cấu hình scope của aip-gate

- Trạng thái: Proposed
- Ngày: 2026-12-21
- Người quyết định: chủ repo chốt Status; request [2026-12-21-aip-gate-cli](../requests/2026-12-21-aip-gate-cli/design.md)

## Bối cảnh và vấn đề

[ADR-0011](0011-layered-aip-gate-global-scopes.md) cho hook đọc file global `<home>/.claude/aip-gate.json` và khoá `scopes`, nhưng không có lệnh nào ghi file đó. Người dùng phải sửa tay JSON, tự khai đúng dạng đường dẫn tuyệt đối trên Windows và tự đoán gate hiệu lực. Thêm lệnh ghi thì CLI trở thành đường nới quyền vào một file mà mọi project dưới scope tin. Câu hỏi: lệnh ghi nên có bề mặt thế nào để tiện cho người dùng mà không thành đường cho agent tự nới quyền hay ghi ra ngoài file đó?

## Yếu tố quyết định

- Agent trong phiên không được tự ghi cấu hình nới quyền cho chính nó; lệnh ghi là việc người dùng tự chạy.
- Lệnh chỉ ghi một file, và đường dẫn file không lấy từ đầu vào của người dùng.
- Đầu vào qua cùng bộ kiểm khoá scope mà resolver dùng, để không ghi khoá mà hook bỏ qua im lặng.
- Giữ luật của ADR-0011: `mode` không khai ở cấp cao nhất của file global.
- Chỉ Node built-in, không thêm phụ thuộc.

## Các phương án

1. **A. Lệnh chuyên biệt `aip mode … --scope <thư mục>` và `aip permissions env on|off --scope <thư mục>`, chỉ ghi `scopes[<thư mục>].mode` và `.allowEnvFiles` vào file global (đã chọn).**
   - Ưu: bề mặt nhỏ, mỗi động từ ghi nhận diện được bằng `guard-bash`; hai khoá ghi được là hai khoá người dùng cần cấp theo thư mục; đầu vào kiểm hẹp.
   - Nhược: khoá khác của scope (`fullRoots`, `fullPaths`, `mcpDeny`…) vẫn sửa tay.
2. **B. Dùng `-g` cho `aip mode` và `aip permissions`.** Loại: `-g` đã chọn phạm vi home cho `install`, `uninstall`, `check`, `update`, nghĩa là "thư mục home", không phải "một thư mục khoá trong `scopes`"; dùng lại cho cả hai nghĩa dễ nhầm. `--scope` từng là bí danh của `-g`; nay `--scope` là thư mục của scope và dùng với lệnh khác thì thoát mã 2.
3. **C. Lệnh tổng quát `aip gate set <khoá> <giá trị>`.** Loại: ghi được mọi khoá, kể cả khoá cấp quyền đường dẫn và `mcpDeny`; phải kiểm kiểu từng khoá và `guard-bash` phải nhận diện cả bộ khoá; vượt nhu cầu đã nêu.
4. **D. Để người dùng sửa tay file.** Loại: phải khai đúng dạng đường dẫn, hai khoá trùng sau chuẩn hoá khiến resolver bỏ cả hai, và không có chỗ xem gate hiệu lực sau khi sửa.

## Quyết định

Chọn A.

- **File đích duy nhất:** `globalGateFile()`, tức `<home>/.claude/aip-gate.json` với `<home>` lấy từ hồ sơ tài khoản như ADR-0011; không có cờ nào đổi đường dẫn này (chỉ seam `globalFile` của test).
- **Khoá được ghi:** `mode` (`guarded`, `confined`, `open`) và `allowEnvFiles` trong một mục `scopes`; mọi khoá khác của file giữ nguyên giá trị và thứ tự. Không bao giờ tạo hay đổi `mode` ở cấp cao nhất; chỉ cảnh báo khi khoá đó có sẵn. `guarded` ghi tường minh để khoét một thư mục ra khỏi scope nông hơn đang `open`; `unset` gỡ cả mục.
- **`guard-bash`:** coi `aip mode unset` và `aip permissions env on|off` như `aip mode <tên mode>`: hỏi ở `guarded`, từ chối ở `confined` và `open`; `status`, `scopes` và `help` cho qua.
- **Đầu vào:** qua `scopeKeyError` của resolver; thêm kiểm riêng của CLI (thư mục phải tồn tại, trên Windows từ chối tên 8.3 và đoạn kết thúc bằng dấu cách hoặc chấm). Scope là gốc ổ đĩa hoặc thư mục home bị từ chối khi thiếu `--yes`; `unset` không cần `--yes`.
- **Ghi:** nguyên tử (file tạm cùng thư mục rồi đổi tên, đọc lại ngay trước khi đổi tên để không đè thay đổi tay), từ chối file hoặc thư mục `.claude` là symlink hay junction, dừng khi file global hỏng, có `--dry-run`.
- **`aip mode guarded` ở project:** ghi `"mode": "guarded"` tường minh khi một scope bao phủ đặt mode khác, nếu không thì lệnh quay về `guarded` không có tác dụng. Khi file project bị git theo dõi hoặc git không xác định được thì khoá `mode` bị bỏ qua nên lệnh không ghim, chỉ cảnh báo.

## Hệ quả

- `aip permissions status` và `aip mode status --scope` cho xem gate hiệu lực và nguồn sau mỗi lần ghi; `aip permissions help` in cách cấu hình kèm ví dụ.
- Rủi ro chấp nhận: agent tự viết script vẫn sửa được file global, vì nhận diện của hook là heuristic theo token (xem [docs/aip-gate_VI.md](../aip-gate_VI.md) mục Giới hạn); lệnh mới không thêm đường nào ngoài file đó nhưng ảnh hưởng của file global rộng hơn file project.
- Rủi ro chấp nhận: không khoá file. Việc đọc lại trước khi đổi tên chỉ bắt thay đổi tay giữa chừng, không chống hai tiến trình ghi cùng lúc. [Unverified] Chưa đo `renameSync` ghi đè khi một tiến trình khác đang mở file trên Windows; lỗi thì lệnh báo và file cũ giữ nguyên.
- Rủi ro chấp nhận: `open --scope E:/Work` cấp quyền cho mọi repo clone về dưới thư mục đó; lệnh cảnh báo nhưng chỉ chặn gốc ổ đĩa và home.
- `guard-bash` không thấy lệnh `aip` gọi qua alias hoặc biến; giữ shortcut của `isModeChange`.
- Ngoài phạm vi: ghi `fullRoots`, `fullPaths`, `mcpDeny`, `allowEnvFiles` cấp global bằng lệnh; `aip mode -g`.
