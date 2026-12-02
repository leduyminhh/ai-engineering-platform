# Bảng lỗi đầy đủ — orchestrator

Bản đầy đủ của bảng "Xử lý lỗi & rollback"; `WORKFLOW.md` giữ bảng rút gọn và điều kiện dừng.

## Tình huống

| Tình huống | Hành động |
|---|---|
| Build fail (trong workflow con) | Workflow con tự xử lý theo bảng lỗi của nó; orchestrator chỉ dừng nếu workflow con báo `failed`/`blocked` |
| Test fail (trong workflow con) | Như trên — orchestrator không tự sửa, chỉ dừng khi workflow con báo `failed`/`blocked` |
| Finding `blocker` (trong workflow con) | Workflow con dừng `blocked`; orchestrator dừng tại đó |
| Workflow chưa cài | In lệnh `aip install`, dừng `blocked`, không tự cài; có brief thì ghi nhật ký `--chosen <id workflow>` |
| Workflow trả `misrouted` | Không phải lỗi: ghi nhật ký (Bước 5), quay lại Bước 1 với route kế và cùng `brief.md`; Bước 1 hết route → `blocked` (Bước 5) |
| `route.mjs` trả `error` | Dừng Bước 1, báo sửa brief (`brief`) hoặc Registry (`registry`); ghi nhật ký `--chosen -`; không phải "chưa có quy trình" |
| `route-đã-duyệt` không có trong hai bảng | Dừng Bước 1, báo brief ghi route không có trong bảng; ghi nhật ký `--chosen -` |
| `route.mjs` không chạy được (exit 2) | Dừng Bước 1, báo lỗi đường dẫn; không tự phân loại thay |
| Ghi nhật ký `--log` hỏng | Bỏ qua, báo một dòng, không chặn việc chính |

## Điều kiện dừng

- **Điều kiện dừng:** không tín hiệu nào khớp Registry và không khớp mục skill trực tiếp; workflow chưa cài; người dùng không xác nhận ở Bước 3; workflow con trả `blocked`/`failed`; hết route ứng viên sau `misrouted`; `route.mjs` không chạy được (exit 2); `route.mjs` trả `error`; `route-đã-duyệt` không có trong hai bảng.
