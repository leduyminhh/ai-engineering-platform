# Thiết kế: Publish 4 skill data draft (P3d) — park
- Ngày: 2026-12-30
- Trạng thái: abandoned — park theo quyết định của người dùng 2026-12-30; mở lại theo mục "Điều kiện mở lại"
- Requirement: [requirement.md của lộ trình](../2026-12-25-aip-upgrade-roadmap/requirement.md) (AC4.2)
- Lộ trình: [design.md của lộ trình](../2026-12-25-aip-upgrade-roadmap/design.md), mục `### P3d — data`

## Vấn đề và lý do

P3d định publish `data-init`, `data-oltp-implement` sau một project pilot, và `data-olap-implement`, `data-olap-ingest` sau khi có ví dụ. Tới 2026-12-30 chưa có project pilot, cũng chưa có ví dụ OLAP.

Publish lúc này còn vướng một trần thứ hai, không phụ thuộc pilot. Contract `test/contract/72-description-budget.contract.mjs` giới hạn tổng `description` của skill xuất bản ở 18.500 ký tự. Số đo tại `c5024cef`:

| Mục | Ký tự |
|---|---|
| Tổng `description` đang xuất bản | 18.498 |
| Còn trống | 2 `calc: 18500 - 18498 = 2` |
| `data-init` | 433 |
| `data-oltp-implement` | 350 |
| `data-olap-implement` | 380 |
| `data-olap-ingest` | 404 |
| Cộng 4 skill | 1.567 `calc: 433 + 350 + 380 + 404 = 1567` |

## Quyết định đã chốt

Người dùng chốt ngày 2026-12-30: park P3d, mở P4 ngay. Bốn skill giữ trạng thái draft: vẫn build, validate và cài được bằng `--plugin` hoặc `aip --all`, wizard không offer mặc định.

| Skill | Lý do park |
|---|---|
| `data-init` | Chưa chạy thử trên project thật; `data-oltp-implement` phụ thuộc `schema-conventions.md` do skill này tạo nên hai skill cần pilot cùng nhau |
| `data-oltp-implement` | Chưa chạy thử trên project thật |
| `data-olap-implement` | Chưa có ví dụ OLAP để kiểm hướng dẫn transform, data quality và lineage |
| `data-olap-ingest` | Chưa có ví dụ OLAP để kiểm hướng dẫn CDC, watermark và backfill |

Phần `agent_result`, template và agent cho OLAP trong phạm vi P3d cũng park, vì chỉ có ích khi hai skill OLAP được publish.

## Tiêu chí chấp nhận

- [x] **AC1.1** — Given 4 skill data draft của AC4.2 lộ trình, When P3d park, Then bảng ở mục "Quyết định đã chốt" có lý do cho từng skill và `plugins/_published.json` không đổi.

## Điều kiện mở lại

- `data-init` và `data-oltp-implement`: có một project dùng DB vận hành dùng chung để chạy thử cả hai skill.
- `data-olap-implement` và `data-olap-ingest`: có một ví dụ pipeline warehouse chạy được.
- Cả hai trường hợp: phải rút bớt `description` đang xuất bản, hoặc người dùng đồng ý nâng trần contract 72, trước khi thêm skill vào `plugins/_published.json`.

Mở lại thì tạo request mới và trỏ về file này.

## Ảnh hưởng spec

Không ảnh hưởng: chỉ ghi quyết định, không đổi nội dung chiếu hay danh sách publish

## Ngoài phạm vi và anti-goal

- Không publish skill chưa qua pilot để đóng AC4.2 cho đủ.
- Không nâng trần contract 72 trong request này.

## Kiểm thử

| AC | Cách kiểm |
|---|---|
| AC1.1 | Đọc bảng lý do; `git diff master -- plugins/` rỗng |
