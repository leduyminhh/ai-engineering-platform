# Tổng hợp kết quả — orchestrator (Bước 4–5)

Xử lý `misrouted` và hết route; `WORKFLOW.md` giữ bản tóm tắt và khối `orchestrator_result`.

## Hành động

- **Hành động:** đặt `workflow_result` vào `result`, lấy `status` của nó làm `status` tổng; riêng `misrouted` thì không tổng hợp. Với brief, ghi nhật ký một dòng cho workflow vừa chạy (cờ: `references/routing-log.md`); `--misrouted` khi workflow trả `misrouted`, `--overridden` theo quy tắc ở Bước 1. Hết route sau `misrouted` (Bước 1 `blocked`): `status` tổng là `blocked`, `reason` liệt kê từng route đã thử kèm lý do trượt, `result` là `not_run`; dòng nhật ký của lượt cuối đã ghi ở Bước 1. Ghi nhật ký hỏng thì bỏ qua và báo một dòng, không chặn bước.

## Gate

- **Gate:** có `orchestrator_result` với `status` bằng `status` của `workflow_result` (không áp dụng cho `misrouted`); ngoại lệ: hết route sau `misrouted` → `status: blocked` kèm `reason`.
