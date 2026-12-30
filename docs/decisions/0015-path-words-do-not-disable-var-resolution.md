# ADR-0015: Chữ trùng tên builtin nằm trong đường dẫn không tắt giải biến của `guard-bash`

- Trạng thái: Accepted (2026-12-30)
- Ngày: 2026-12-30
- Người quyết định: chủ repo chấp nhận phương án B ngày 2026-12-30
- Liên quan: [spec hooks-gates](../specs/hooks-gates/spec.md), [lộ trình nâng cấp](../requests/2026-12-25-aip-upgrade-roadmap/design.md) (nới quyền hook cần ADR)

## Bối cảnh và vấn đề

Ở `mode: full`, `guard-bash` giải biến shell để biết lệnh ghi vào đâu. Khi lệnh có `read`, `eval`, `source`, `local`, `unset`… hook không tin phép gán nào nữa, vì các builtin này đổi biến theo cách không đọc được. Regex cũ khớp các chữ đó ở bất kỳ đâu, kể cả trong đường dẫn. `cd E:/Mine/AI/eval-after-report; S="<scratchpad>"; bash t.sh >"$S/out"` bị `deny` "Ghi hoặc xoá ở đường dẫn chưa rõ". `/usr/local/...`, `~/source` cũng dính.

## Yếu tố quyết định

- Lệnh đúng phạm vi không bị chặn vì tên thư mục.
- Builtin chạy thật vẫn phải tắt giải biến.
- Không viết lại bộ tách lệnh của hook trong một bản sửa lỗi.

## Các phương án

1. **A. Giữ nguyên.** Ưu: không nới gì. Nhược: kết quả hook phụ thuộc tên thư mục; người dùng phải đổi đường dẫn hoặc đổi mode.
2. **B. Bỏ qua chữ dính `.`, `/`, `-`, trừ các dạng builtin vẫn chạy được (đã chọn).** Lệnh có `>&-`/`<&-`, `${…}` không phải `${tên}`, chữ `function`, hay `.` có nháy hoặc dấu thoát thì khớp theo luật cũ. Ưu: sửa vài dòng, bao các dạng thông dụng. Nhược: vẫn là khớp chữ; còn vài dạng cố tình ở mục Hệ quả được cho qua.
3. **C. Chỉ tính tên lệnh theo từ đã tách (`scanWords`/`leadInfo`).** Ưu: đúng nghĩa "tên lệnh thật". Nhược: an toàn của hook phụ thuộc bộ tìm tên lệnh, hiện còn bỏ sót thân `function f { }` và `{fd}>`; diện sửa và rủi ro lớn hơn.

## Kết quả quyết định

Chọn B. A giữ lỗi chặn nhầm; C cần vá bộ tìm tên lệnh trước mới không nới rộng hơn B.

### Hệ quả

- Tích cực: đường dẫn chứa các chữ trên được giải biến như mọi đường dẫn khác.
- Nới quyền: lệnh trước đây bị chặn **chỉ vì** đường dẫn hay tên file trùng chữ nay được xét theo đích ghi.
- Rủi ro còn lại (đã kiểm với Git Bash trên Windows: hook cho qua, biến bị đổi), đều là lệnh cố tình viết lạ:
  - `functi\`+xuống dòng+`on f { … }`;
  - `.` viết dạng `"". ./source.sh`, `.>o ./source.sh`, `{.,./source.sh}`;
  - `{fd}>o` đứng trước lệnh;
  - glob làm tên lệnh: `>./read; rea[d] S <f`.

  Bản cũ chặn các lệnh này nhờ tên file trùng builtin; đổi tên file (`env.sh`) thì bản cũ cũng cho qua.
- Việc tiếp: chuẩn hoá từ lệnh trong `prepareWalk`/`leadInfo` (nối `\`+xuống dòng, bỏ `{fd}>`, thân `function`, glob ở vị trí lệnh) là một request riêng.
- `PS_MUTATORS` của PowerShell chưa đổi.

### Xác nhận

`test/contract/99-hook-popup.contract.mjs`: các ca `AC6.2: full — thư mục … không tắt giải biến` và `AC6.3: full — builtin đổi biến vẫn bị hỏi hoặc chặn`.
