# Quét hiện trạng và bảng ánh xạ

Tham chiếu cho phần 2a (quét), bước 4 (bảng ánh xạ) và bước 7 (thực thi theo lô) của `SKILL.md`. Công cụ là `structure/structure-tool.mjs` cạnh `SKILL.md`; khuôn `scan.md` và prompt quét nằm ở `structure/scan-format.md`. Các lệnh dưới đây chạy từ gốc project; `structure/` là thư mục cạnh `SKILL.md` của bản đã cài, thay bằng đường dẫn thật của nó.

## Quét hiện trạng (phần 2a)

1. Thư mục làm việc là `.aip/runs/migrate-<slug>/` (`<slug>` là tên project, chữ thường nối bằng `-`). Chưa có `.aip/.gitignore` thì tạo, nội dung `*`, để git bỏ qua cả thư mục.
2. Chạy `git status --porcelain` và giữ kết quả. Sau khi quét và ghi `scan.md`, chạy lại: hai kết quả phải giống nhau (`.aip/` được git bỏ qua). Khác nhau nghĩa là có file bị ghi ngoài ý muốn: dừng và báo.
3. Giao việc quét cho `Agent` theo prompt trong `structure/scan-format.md`. Subagent chỉ đọc và trả văn bản; session chính ghi văn bản đó thành `.aip/runs/migrate-<slug>/scan.md`. Scan không chứa giá trị của `.env`, `*.env`, credentials hay khoá.
4. Kiểm tất định: `node structure/structure-tool.mjs check-scan .aip/runs/migrate-<slug>/scan.md --root .`. Kiểm ngữ nghĩa: lấy `min(5, số cạnh)` cạnh ở mục "Tầng và chiều phụ thuộc", mỗi cạnh `Grep` dòng import đã trích. Một trong hai kiểm sai thì leo thang model theo bảng ở `structure/scan-format.md`: `haiku` sai một lần thì quét lại bằng `sonnet`, `sonnet` sai hai lần thì bằng `opus` (bảng cũng nêu hàng 404 và môi trường không có `Agent`).
5. Máy không có Node: ghi `not_run` kèm lý do, rồi tự đối chiếu bằng tay: dòng đầu `mode:`, đủ 7 mục `##` đúng thứ tự, ≤ 150 dòng, mỗi đường dẫn đầy đủ có thật.
6. `mode: greenfield` khi không có file `.java`/`.py` nào ngoài `test/`, `package-info.java` và `__init__.py` rỗng. Session chính xác nhận bằng một `Glob` trước khi kết luận; đúng thì dừng migrate và trỏ sang `backend-init`. Project đã có `project-knowledge/structure.json` mà vẫn không có file nguồn thì vẫn là `greenfield`, kèm một dòng ở "Điểm không chắc".

## Bảng ánh xạ (bước 4)

Ghi ở `.aip/runs/migrate-<slug>/mapping.md`. Đích là cấu trúc đã xác nhận ở phần 3b: bản nháp `.aip/structure/draft.json` (sang `project-knowledge/structure.json` ở bước 6, sau bước này), cột `Mới` lấy từ cây của bản đó. Một bảng Markdown, đúng sáu cột theo thứ tự này:

| Cột | Nội dung |
|---|---|
| `Cũ` | Package (hoặc thư mục) hiện tại |
| `Mới` | Vị trí đích theo `structure.json` |
| `Hành động (a/b/c)` | `a` chỉ dời; `b` tách interface hoặc đảo phụ thuộc; `c` vi phạm chiều phụ thuộc cần sửa (xem `migration-heuristic.md`) |
| `Lô` | Số lô thực thi |
| `Test khoá` | Test (hoặc characterization test) giữ hành vi của hàng đó |
| `Trạng thái` | `chưa`, `xong <hash commit>` hoặc `kẹt` |

Một hàng là một package, chỉ khi mọi file trong package cùng hành động; package có file khác hành động thì tách thành hai hàng. Ví dụ chạy được qua `check-mapping`:

```markdown
| Cũ | Mới | Hành động (a/b/c) | Lô | Test khoá | Trạng thái |
|---|---|---|---|---|---|
| `com.acme.billing.model` | `com.acme.billing.domain.invoice` | a | 1 | `InvoiceTest` | xong 3f9a2c1 |
| `com.acme.billing.order` | `com.acme.billing.domain.order` | a | 1 | `OrderTest` | xong 3f9a2c1 |
| `com.acme.billing.service` | `com.acme.billing.application` | c | 2 | `IssueInvoiceCharacterizationTest` | chưa |
| `com.acme.billing.repo` | `com.acme.billing.infrastructure.out.persistence` | b | 3 | `InvoiceRepositoryIT` | chưa |
```

Chạy `node structure/structure-tool.mjs check-mapping .aip/runs/migrate-<slug>/mapping.md` trước khi đưa bảng cho người dùng rà soát: exit 1 khi thiếu cột, hành động ngoài `a`/`b`/`c`, ô `Cũ`/`Mới`/`Lô` trống, hoặc một lô quá 15 hàng. Không có Node thì ghi `not_run` và đếm tay.

## Chia lô và ghi tiến độ (bước 7)

- Mỗi lô tối đa 15 hàng; lô là đơn vị của một vòng bước 7 (một commit). Xếp lô theo thứ tự của bước 7: lõi trước, ngoài sau.
- Sau commit của lô, sửa cột `Trạng thái` của mọi hàng trong lô thành `xong <hash commit>` (hash ngắn của commit vừa tạo). `mapping.md` nằm trong `.aip/` nên cập nhật này không thành thay đổi git.
- Phiên mới tiếp tục từ `mapping.md`, không cần hội thoại cũ: lô kế là lô nhỏ nhất còn hàng `chưa`. Hàng `kẹt` được xử lý với người dùng trước khi đi tiếp.
- Mỗi lô được sửa tối đa 3 vòng sau khi cổng G3 đỏ. Hết 3 vòng vẫn đỏ thì dừng và hỏi người dùng cách bỏ thay đổi chưa commit của lô (không tự chạy `git reset --hard` hay `git checkout .`), ghi `kẹt: <lý do ngắn, không chứa dấu |>` vào cột `Trạng thái` của mọi hàng trong lô và báo người dùng; không đi tiếp lô sau.
