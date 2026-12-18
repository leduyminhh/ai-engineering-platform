# Cỡ nhỏ — workflow-bugfix (Bước 5–8)

Đường nhẹ hơn cho bug nhỏ và rõ. Vẫn đủ 9 bước, hai cổng người (Bước 5 và 9) và Bước 8; cỡ nhỏ chỉ bớt agent ở Bước 6–8. Không có điều kiện nào dưới đây mở cửa bỏ một bước.

## Điều kiện

Cỡ nhỏ khi đủ cả bốn; nghi ngờ một điều kiện thì coi là không đạt và chạy cỡ đủ.

1. Oracle là failing test tự động, đỏ đúng lý do bug (Bước 3). Tái hiện thủ công là cỡ đủ.
2. Danh sách file ở Đầu ra Bước 5 chỉ có một file production, một phía BE hoặc FE (không đếm file test và fixture).
3. Bản sửa dự kiến không quá 20 dòng thay đổi (thêm cộng xoá); đo thật sau Bước 6 bằng `git diff --shortstat`.
4. Danh sách file không có đường dẫn nhạy cảm: migration, auth hoặc phân quyền, secret hoặc credential, CI, hook; bug không đòi đổi contract API hay schema dữ liệu.

Xếp cỡ ở Bước 5, cùng thẻ trình root cause: ghi `cỡ: nhỏ` hoặc `cỡ: đủ — <điều kiện không đạt>` vào Đầu ra. Người dùng duyệt root cause là duyệt cả cỡ và có thể đòi cỡ đủ.

Cỡ nhỏ: không hỏi và không ghi `project-knowledge/quality-bar.md`; lệnh dò được ghi vào Evidence (skill `plan-execution`, `references/quality-bar-setup.md`).

## Khác biệt so với cỡ đủ

| Bước | Cỡ nhỏ |
|---|---|
| 2–4 | Không đổi bước. Bug có test đỏ sẵn và vùng nghi ngờ gọn trong một file thì ghi ba bước thành một khối Evidence ngắn, mỗi gate vẫn có một dòng kết luận. |
| 5, 9 | Giữ nguyên, người dùng duyệt. |
| 6 | Session chính tự sửa theo skill `backend-fix`/`frontend-fix` (chế độ `bug`), không giao fixer; ghi `cỡ nhỏ` làm lý do vào Evidence. Mọi gate Bước 6 giữ nguyên (mốc `git status --porcelain`, `git hash-object`, file đổi ⊆ danh sách, tự chạy lại oracle). |
| 7 | Session chính chạy toàn bộ suite phía đã fix, ghi dòng `Suite: green <hash> — <lệnh> exit 0` cùng số test trước và sau. Không file nào đổi so với mốc đầu bước. |
| 8 | Một reviewer của phía có lỗi (`backend-reviewer` hoặc `frontend-reviewer`), không có `engineering-quality-auditor`. Vẫn chạy, vẫn 0 `blocker`, session chính không tự đọc diff thay reviewer. Reviewer nhận thêm tiêu chí sweep (`prompts/sweep.md` của skill `plan-execution`: bug tái hiện được, `file:line`, cách tái hiện) với context sạch, không nhận kết luận khác. |
| 9 | Tự rà soát bỏ bước 1 (mục "Biến thể bugfix" của `self-review.md`). |

## Nâng lên cỡ đủ

- Sau Bước 6, diff vượt 20 dòng, có file production thứ hai, hoặc chạm đường dẫn nhạy cảm: không làm lại bản sửa; chạy Bước 7 qua test-writer và Bước 8 đủ ba agent, ghi lý do nâng cỡ vào Evidence Bước 8.
- Quay lại Bước 5 vì bất kỳ lý do nào: xếp lại cỡ ở lần trình root cause kế.
- Finding `blocker` ở Bước 8 buộc sửa ngoài danh sách file: cỡ đủ.

Bộ đếm 3 lần sửa thất bại, các hàng "Cấm" của bảng Xử lý lỗi và hàng "Cấm: bỏ bước ⏸ hoặc Bước 8" áp nguyên cho cỡ nhỏ. Evidence cuối ghi `cỡ: nhỏ` hoặc `cỡ: đủ`.
