# Nhật ký định tuyến — orchestrator

Quy tắc ghi một dòng nhật ký `--log` khi request có `brief.md`; `WORKFLOW.md` giữ các lệnh, file này giữ giá trị của từng cờ.

## Giá trị cờ

- **Hành động:** nhánh dừng ở Bước 1 ghi đúng một dòng trước khi dừng: `node <thư mục skill brainstorming>/scripts/route.mjs --log <brief.md> --chosen <id|-> [--overridden]`. `--chosen`: id skill (nhánh sự cố hoặc skill), `làm-trong-phiên` (kind `in-session`), `-` (chưa có quy trình, hết route, lỗi `error`, route đã duyệt không có trong bảng). `--overridden`: route thực chạy khác `chosen` của `route.mjs` trong lượt này; khi `chosen` là null (hai ứng viên hoặc không route), `--overridden` là false nếu route thực chạy là một trong `candidates` và true nếu là route khác.

## Nơi ghi

- Bước 1: nhánh dừng (sự cố, skill, in-session, chưa có quy trình, lỗi, route đã duyệt không có trong bảng).
- Bước 2 (chưa cài) và Bước 3 (người dùng từ chối hoặc còn mơ hồ): `node <thư mục skill brainstorming>/scripts/route.mjs --log <brief.md> --chosen <id workflow>` ngay tại nhánh đó.
- Bước 4 (workflow trả `misrouted`): `node <thư mục skill brainstorming>/scripts/route.mjs --log <brief.md> --chosen <id đã thử> --misrouted`, rồi quay lại Bước 1 với `--exclude`; dòng này được ghi ở Bước 5.
- Bước 5: workflow đã chạy hoặc trả `misrouted`: `--log <brief.md> --chosen <id workflow> [--overridden] [--misrouted]`; `--misrouted` khi workflow trả `misrouted`.
- Ghi nhật ký hỏng thì bỏ qua và báo một dòng, không chặn việc chính.
