# Requirement: Cỡ nhỏ cho workflow-bugfix
- Trạng thái: merged 7dc56957
## Yêu cầu gốc
`workflow-bugfix` PHẢI có đường cỡ nhỏ cho bug nhỏ và rõ: bớt agent ở Bước 6–8 mà giữ đủ 9 bước, hai cổng người (Bước 5 và 9) và Bước 8.
## Bối cảnh
Kiểm aip theo khung Explore/Plan/Code/Commit (2026-12-04) thấy bugfix là workflow nặng nhất cho sửa nhỏ: sửa một dòng vẫn giao fixer, chạy regression qua test-writer và review bằng ba agent. Đề xuất 1 của bản kiểm chọn mức "nhẹ hoá agent", ngưỡng một file production và không quá 20 dòng, không bỏ bước nào. Request `2026-11-13-bugfix-gates` khoá bằng test việc không bỏ cổng ⏸ hay Bước 8 vì bug "đã rõ"; request này giữ nguyên khoá đó.
## Ràng buộc
- `graph.json` của bugfix vẫn đúng 9 bước; hàng "Cấm: bỏ bước ⏸ hoặc Bước 8" vẫn đúng một hàng.
- Bản build `SKILL.md` của workflow ≤ 14.999 ký tự (ngân sách `workflow-token-budget`), nên chi tiết nằm ở `references/small.md`.
- Không đổi `description` của workflow (điểm routing và ngân sách description).
## Tiêu chí chấp nhận
- [ ] **AC1.1** — Given workflow-bugfix When mở `workflows/bugfix/references/small.md` Then file nêu bốn điều kiện cỡ nhỏ (test tự động đỏ đúng lý do, một file production, ≤ 20 dòng, không đường dẫn nhạy cảm) và cách nâng lên cỡ đủ
- [ ] **AC1.2** — Given Bước 5 Đầu ra When đọc Then có cỡ nhỏ hay đủ và trỏ `references/small.md`
- [ ] **AC2.1** — Given cỡ nhỏ When chạy Bước 8 Then vẫn có một reviewer của phía có lỗi và `engineering-quality-auditor` chỉ bị bỏ ở cỡ nhỏ
- [ ] **AC2.2** — Given cỡ nhỏ When chạy Bước 6 Then session chính tự sửa theo skill `backend-fix`/`frontend-fix`, còn cỡ đủ vẫn giao fixer kể cả bản sửa một dòng
## Không đổi (bugfix)
- Cổng người ở Bước 5 và Bước 9, bộ đếm 3 lần sửa thất bại, mọi gate của Bước 6 (mốc `git status`, `git hash-object`, file đổi ⊆ danh sách, tự chạy lại oracle).
