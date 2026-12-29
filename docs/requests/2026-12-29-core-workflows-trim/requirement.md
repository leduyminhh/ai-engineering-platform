# Requirement: Gọn core và workflows, thêm năm điểm học (P3e)

## Yêu cầu gốc

Request P3e của lộ trình [2026-12-25-aip-upgrade-roadmap](../2026-12-25-aip-upgrade-roadmap/design.md), mục `### P3e — engineering, core, workflows`: tách output contract khỏi principles; gọt references của `plan-execution`, xem lại `workflow-orchestrator`; `workflow-performance` và `workflow-security-review` dùng `branch-finish`; `references` của `workflow-feature` trỏ về `plan-execution`; thêm năm điểm học.

## Bối cảnh

Số đo ngày 2026-12-29 tại `46c3a36d` (ký tự, xuống dòng LF):

- `core/principles/workflow-output-contract.md` 18.153; file này được nối vào skill `core:principles`, và ở cursor nằm trong rule `alwaysApply`.
- `plan-execution/references`: `task-loop.md` 21.584, `orchestrator.md` 17.845. `branch-finish/references/finish.md` 20.491.
- `workflows/feature/references`: `task-loop.md` 9.141, `error-matrix.md` 4.119, `checkpoints.md` 7.469.
- Floor 45.291; routing positive 226/251 (90%), negative 175/184 (95%); 6 skill vượt 12.000 ký tự, đều trong ngoại lệ (`core/principles` 24.134); `plan-execution/SKILL.md` bản build 11.801.

## Ràng buộc

- Floor giảm so với 45.291; trần lộ trình 48.000.
- Routing positive không dưới 90%, negative không dưới 95%.
- Không sửa `adapters/`, `cli/` trừ khi test bắt buộc; không sửa design của lộ trình.
- Không push, không merge; phiên gốc merge.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given bản build, When đọc skill `core:principles` của claude, Then skill chứa các mục phía worker (Evidence, Finding, Agent result, Khoá bỏ được, Trường mở rộng cho vòng task, Chế độ nhúng, Quy tắc chung), không chứa mục phía session chính, và phần contract trong đó không quá 9.000 ký tự.
- [ ] **AC1.2** — Given bảy mục phía session chính (Kiểm đầu ra worker, Kiểm bằng script, Báo cáo giữa phiên, Retry có ngưỡng, Vòng sửa của vòng task, Re-review có phạm vi, Result contract), When đọc `plan-execution/references/`, Then mỗi mục còn nguyên trong một file được `SKILL.md` nêu tên, và không file nào trong `core/`, `plugins/`, `workflows/` còn nêu tên mục đó kèm `core:principles`; câu chung của workflow (`contract đầu ra (core:principles)`) tới được qua dòng trỏ trong principles.
- [ ] **AC2.1** — Given `plan-execution` và `branch-finish`, When đo file reference, Then `task-loop.md` không quá 19.500, `orchestrator.md` không quá 15.000, `finish.md` không quá 17.500 ký tự, và không mục nào bị xoá mà không có chỗ mới.
- [ ] **AC2.2** — Given `workflow-orchestrator`, When xong request, Then design ghi kết quả xem lại và lý do.
- [ ] **AC3.1** — Given `workflow-performance` hoặc `workflow-security-review`, When tới bước commit, Then workflow gọi `branch-finish` sau commit, khai `core/branch-finish` trong `requires`, và `graph.json` khớp.
- [ ] **AC3.2** — Given hai workflow đó chạy trên nhánh protected, When sắp ghi file đầu tiên, Then workflow tạo nhánh riêng trước.
- [ ] **AC4.1** — Given `workflows/feature/references`, When đo, Then tổng `task-loop.md`, `error-matrix.md`, `checkpoints.md` không quá 17.500 ký tự, phần lặp được thay bằng con trỏ sang `plan-execution`.
- [ ] **AC5.1** — Given plan đã duyệt, When `plan-execution` rà plan trước khi chạy, Then giả định của plan được đối chiếu với code (`file:dòng`, khớp hoặc lệch) và phát hiện được xếp: tự áp, quay về design, hoặc hỏi người dùng.
- [ ] **AC5.2** — Given bước kết thúc nhánh, When trình G3, Then có bảng AC → code → test, mục phần không kiểm được, và kết luận đạt hoặc đạt có điều kiện.
- [ ] **AC5.3** — Given một lệnh kiểm khớp 0 file, When `quality-bar-setup.md` được áp, Then kết quả không tính là xanh.
- [ ] **AC5.4** — Given `artifact-templates`, When cần ghi một bug, Then có template `bugfix` gồm hiện tượng, tái hiện, nguyên nhân gốc, phương án, xác nhận, cách sửa, kiểm chứng, rủi ro.
- [ ] **AC5.5** — Given `git-release`, When sắp tạo tag, Then đã sinh file preview gồm điều kiện chặn, version đề xuất, kế hoạch và chỗ xác nhận.
- [ ] **AC6.1** — Given nhánh hoàn tất, When chạy các lệnh kiểm, Then `npm test` xanh, floor nhỏ hơn 45.291, routing đạt ngưỡng ở Ràng buộc, không ngoại lệ cỡ skill nào tăng, và `core`, `workflows`, `engineering` đã bump version.
- [ ] **AC6.2** — Given danh sách phạm vi P3e, When đọc design của request này, Then mỗi mục có file trong repo hoặc lý do park/bỏ.
