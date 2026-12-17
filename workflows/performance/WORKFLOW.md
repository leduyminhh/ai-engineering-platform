---
name: workflow-performance
description: "Điều phối tối ưu hiệu năng: đo baseline build/test, chốt metric + ngưỡng, đo baseline hiệu năng, profile bottleneck có evidence, tối ưu, benchmark trước/sau cùng điều kiện, review, commit. Dùng khi người dùng muốn \"chậm\", \"tối ưu hiệu năng\", \"performance\", \"latency\". Không dùng khi chậm do lỗi logic → workflow-bugfix."
order: 9
title: "Performance — profile, tối ưu, benchmark trước/sau"
kind: workflow
tier: 3
risk: medium
argument-hint: "[luồng | metric mục tiêu]"
agents: "backend-performance-analyst,frontend-performance-analyst,backend-fixer,frontend-fixer,backend-reviewer,frontend-reviewer"
requires: "core/git-workflow"
runsIn: execute
invoke: per-request
---

# Performance — profile, tối ưu, benchmark trước/sau

## Mục tiêu & đầu vào

- **Mục tiêu:** cải thiện metric đã chọn, có số đo trước/sau cùng điều kiện (hoặc báo không đạt), build/test vẫn xanh.
- **Đầu vào:** bắt buộc: mô tả vấn đề hiệu năng (chỗ nào chậm, khi nào); tuỳ chọn: số đo/monitoring hiện có, ngưỡng SLA.

## Điều kiện tiên quyết

- Skill/agent đã cài: agent ở frontmatter (gồm `backend-performance-analyst`, `frontend-performance-analyst`), skill `core/git-workflow`.
- Phía FE: cần bản production + Chrome (Lighthouse), thiếu → `not_run`.
- Baseline: build/test của vùng đụng đang XANH trước khi tối ưu — đo và ghi số mốc ở Bước 1.

Thiếu điều kiện nào → dừng, báo thiếu gì, không tự tạo thay.

## Các bước

Mỗi bước có đủ 8 trường. Bước kết thúc bằng checkpoint người duyệt thì gắn ⏸ cuối tên bước.

Phạm vi có phía FE → đọc thêm `references/frontend.md`, mục Bước 3, 4, 6.

### Bước 1 — Baseline build/test

- **Thực hiện:** session chính
- **Đầu vào:** mô tả vấn đề hiệu năng
- **Hành động:** có `brief.md` → đối chiếu `loại-việc`, `phạm-vi`, `rủi-ro` (theo `điều-kiện`) với hàng `workflow-performance` trong Registry (`references/baseline-routing.md`). Chạy build + test theo lệnh project, ghi số mốc (lệnh, exit code, pass/fail).
- **Ràng buộc:** chỉ build/test cục bộ; không sửa code để làm xanh.
- **Đầu ra:** baseline build/test (lệnh + exit code + số liệu).
- **Gate:** build xanh; test trong phạm vi xanh, số mốc đã ghi.
- **Khi fail:** brief lệch route hoặc việc thật không khớp → dừng, trả `status: misrouted`; build/test đỏ trong phạm vi → dừng `blocked`, đề xuất `workflow-bugfix` trước, không tối ưu trên nền đỏ (`references/baseline-routing.md`, mục Khi fail).
- **Evidence:** lệnh + exit code + số liệu; brief: so khớp, kết luận (`misrouted` → `not_run`, `reason: misrouted`).

### Bước 2 — Metric & mục tiêu

- **Thực hiện:** session chính
- **Đầu vào:** mô tả vấn đề hiệu năng
- **Hành động:** chọn metric đo (latency/throughput/memory/…) và ngưỡng mục tiêu cần đạt.
- **Ràng buộc:** không bắt đầu tối ưu khi chưa có metric + ngưỡng.
- **Đầu ra:** metric + ngưỡng + điều kiện đo sơ bộ (local/test, endpoint/luồng, tải).
- **Gate:** metric + ngưỡng + điều kiện đo.
- **Khi fail:** người dùng chưa nêu rõ mục tiêu → hỏi lại ngưỡng cụ thể.
- **Evidence:** report bước.

### Bước 3 — Baseline hiệu năng

- **Thực hiện:** agent `backend-performance-analyst` ∥ agent `frontend-performance-analyst` (chế độ `measure`) — phía có đụng
- **Đầu vào:** Bước 2
- **Hành động:** ghi mốc `git status --porcelain`, dispatch; agent đo ≥ 3 lần local/test. Chi tiết → `references/baseline.md`, mục Hành động.
- **Ràng buộc:** không đổi code production trước khi có baseline; không trỏ tải vào staging/production; thêm tool/dependency đo → hỏi trước; FE không đo trên dev server.
- **Đầu ra:** bảng điều kiện đo + script đo + số đo baseline.
- **Gate:** bảng điều kiện đầy đủ; ≥ 3 lần + độ lệch; diff so với mốc đầu bước chỉ gồm `perf/`, `bench/`, config tool đo (`references/baseline.md`, mục Gate).
- **Khi fail:** `not_run` thiếu môi trường → dừng `blocked`; agent `blocked` + câu hỏi → hỏi người dùng, ghi quyết định vào bảng điều kiện, gọi lại; độ lệch vượt P3 → đo lại tối đa 2 lần rồi `ask_user`.
- **Evidence:** report agent + file đổi + `git hash-object` script, bảng điều kiện **của từng phía** (BE và FE) = mốc bất biến cho Bước 6; session chính tự ghi giá trị hash.

### Bước 4 — Profile & giả thuyết ⏸

- **Thực hiện:** agent `backend-performance-analyst` ∥ agent `frontend-performance-analyst` (chế độ `profile`) — phía có đụng
- **Đầu vào:** bảng điều kiện + script + số đo baseline Bước 3
- **Hành động:** ghi mốc `git status --porcelain`, dispatch; agent profile, nêu bottleneck + giả thuyết kèm evidence đo được; trình người dùng xác nhận hướng. Chi tiết → `references/profile.md`.
- **Ràng buộc:** hỏi duyệt theo `ask-user.md`; không tối ưu khi giả thuyết chưa có evidence; không sửa điều kiện/script đo của Bước 3.
- **Đầu ra:** bottleneck + giả thuyết đã xác nhận + **danh sách file/hàm được sửa**.
- **Gate:** bottleneck có evidence đo được; có danh sách file được sửa; diff chỉ gồm `perf/`, `bench/`, config tool đo; script và bảng điều kiện Bước 3 không đổi (`git hash-object`).
- **Khi fail:** không đồng ý hướng → profile lại hoặc thu thêm evidence; agent `blocked` + câu hỏi → hỏi người dùng, gọi lại; đổi điều kiện đo → quay lại Bước 3 đo lại baseline.
- **Evidence:** profile (file:line hoặc số đo) + file sửa + xác nhận + `git hash-object` hiện tại so với mốc Bước 3.

### Bước 5 — Tối ưu

- **Thực hiện:** agent `backend-fixer` ∥ agent `frontend-fixer` (chỉ phía có đụng)
- **Đầu vào:** Bước 4 (oracle = giả thuyết có evidence profile); quay lại từ Bước 7: oracle = finding `file:line`.
- **Hành động:** ghi mốc `git status --porcelain` (+ `git hash-object` file test bẩn) TRƯỚC khi dispatch; agent áp thay đổi theo giả thuyết (skill `backend-fix`/`frontend-fix`, chế độ `performance`) trong danh sách file; agent **không kết luận nhanh hơn** — số đo thuộc Bước 6. Chi tiết → `references/optimize.md`.
- **Ràng buộc:** không tối ưu ngoài bottleneck và danh sách file (cần mở rộng → agent trả `blocked`, hỏi người dùng); không nới/skip test.
- **Đầu ra:** code đã tối ưu, build/test xanh so với số mốc Bước 1.
- **Gate:** build/test xanh không kém số mốc Bước 1; diff ⊆ danh sách file Bước 4, không có file test/fixture/snapshot/mock; file test bẩn không đổi.
- **Khi fail:** agent `blocked` hết phạm vi → người dùng mở rộng danh sách, gọi lại; build/test đỏ → revert bản tối ưu (không `reset --hard`), tối đa 3 lần thất bại rồi `ask_user`; diff lệch danh sách → revert.
- **Evidence:** report agent + file đổi + `git hash-object` file test bẩn trước/sau.

### Bước 6 — Benchmark & so sánh

- **Thực hiện:** agent `backend-performance-analyst` ∥ agent `frontend-performance-analyst` (chế độ `measure`) — phía có đụng
- **Đầu vào:** Bước 5 + script và bảng điều kiện đo của Bước 3
- **Hành động:** ghi mốc `git status --porcelain`, dispatch; agent build + khởi chạy lại từ working tree, chạy lại đúng script + bảng điều kiện Bước 3 (≥ 3 lần), lập bảng baseline vs sau. Chi tiết → `references/benchmark.md`.
- **Ràng buộc:** không đổi điều kiện đo so với Bước 3 và không so số đo khác điều kiện với baseline; FE không đo trên dev server.
- **Đầu ra:** số đo sau + kết luận đạt/không đạt ngưỡng.
- **Gate:** bảng baseline vs sau cùng điều kiện; đạt ngưỡng hoặc báo không đạt; độ lệch vượt P3 → không kết luận; script, bảng điều kiện Bước 3 và `assets-baseline.txt` không đổi (`git hash-object`).
- **Khi fail:** không đạt ngưỡng → quay lại Bước 4 hoặc dừng theo người dùng; nhiễu vượt ngưỡng → đo lại tối đa 2 lần rồi `ask_user` hỏi người dùng; agent `blocked` + câu hỏi → hỏi người dùng, gọi lại; đổi điều kiện đo → quay lại Bước 3.
- **Evidence:** report agent + `git hash-object` hiện tại so với mốc Bước 3.

### Bước 7 — Review

- **Thực hiện:** agent `backend-reviewer` ∥ agent `frontend-reviewer` (chỉ phía có đụng)
- **Đầu vào:** Bước 5 + số đo Bước 6
- **Hành động:** review thay đổi theo trục correctness/performance của phía tương ứng, trả finding.
- **Ràng buộc:** chỉ đọc, không tự sửa code.
- **Đầu ra:** danh sách finding.
- **Gate:** 0 finding blocker.
- **Khi fail:** có finding `blocker` → quay lại Bước 5 sửa, review lại.
- **Evidence:** danh sách finding trong report bước.

### Bước 8 — Commit ⏸

- **Thực hiện:** skill `git-workflow`
- **Đầu vào:** Bước 1–7
- **Hành động:** đề xuất commit message Conventional Commits (header EN, body VI); trình diff cho người dùng duyệt.
- **Ràng buộc:** hỏi duyệt theo `ask-user.md`; không tự commit khi người dùng chưa duyệt diff, kể cả trên feature branch.
- **Đầu ra:** commit đã tạo sau khi người dùng duyệt.
- **Gate:** người dùng duyệt diff.
- **Khi fail:** người dùng yêu cầu sửa thêm → quay lại bước người dùng chỉ định, không commit tạm.
- **Evidence:** hash commit + message.

## Checkpoint

| Sau bước | Người duyệt xem gì | Chỉ đi tiếp khi |
|---|---|---|
| 4 | Bottleneck + giả thuyết kèm evidence | Người dùng xác nhận hướng tối ưu |
| 8 | Diff | Người dùng duyệt diff |

Commit/push/tag qua `core:git-workflow` sau checkpoint cuối.

## Xử lý lỗi & rollback

Supervisor (session chính) kiểm `agent_result` của worker và giới hạn retry theo contract đầu ra (`core:principles`).

| Tình huống | Hành động |
|---|---|
| Baseline build/test đỏ (Bước 1) | Dừng `blocked`, đề xuất `workflow-bugfix`; không tối ưu trên nền đỏ |

Tình huống khác → `references/error-matrix.md`; Khi fail của bước vẫn là nguồn chính.

- **Điều kiện dừng:** không có số đo trước/sau cùng điều kiện; không đồng ý hướng tối ưu; `blocker` không sửa được; không duyệt diff.
- **Rollback:** trước commit, người dùng tự revert bằng git nếu benchmark không đạt; sau commit, rollback thuộc người dùng.

## Definition of Done

- [ ] Baseline build/test đã đo, build xanh; metric + ngưỡng; baseline hiệu năng đo đúng điều kiện (≥ 3 lần, từng phía có đụng) — evidence: Bước 1–3
- [ ] Bottleneck có evidence, người dùng xác nhận hướng; build/test xanh sau tối ưu — evidence: Bước 4–5
- [ ] Số đo sau cùng điều kiện, đạt hoặc báo không đạt (từng phía); 0 finding `blocker` — evidence: Bước 6–7
- [ ] Người dùng đã duyệt diff, commit đã tạo — evidence: Bước 8
- [ ] Mọi gate có evidence `passed`; không có số đo trước/sau cùng điều kiện → không được `completed`

## Report cuối

Trả về đúng khối sau; mục nào không chạy được ghi `status: not_run` kèm `reason`.

```yaml
workflow_result:
  workflow: workflow-performance
  status: completed        # completed | failed | blocked | misrouted
  summary: "<1–3 câu>"
  changes: { added: [], modified: [], deleted: [] }
  validation:
    - command: "<lệnh>"
      exit_code: 0
      status: passed       # passed | failed | not_run
      summary: "<số liệu>"
      reason: ""
  findings: []             # severity, category, location, evidence, impact, recommendation
  remaining_risks: []
  docs_updated: []
  next_actions: []
```
