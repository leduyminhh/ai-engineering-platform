---
name: workflow-performance
description: "Điều phối tối ưu hiệu năng: đo baseline build/test, chốt metric + ngưỡng, đo baseline hiệu năng, profile bottleneck có evidence, tối ưu, benchmark trước/sau cùng điều kiện, review, commit. Dùng khi người dùng muốn \"chậm\", \"tối ưu hiệu năng\", \"performance\", \"latency\". Không dùng khi chậm do lỗi logic rõ ràng, không phải hiệu năng → workflow-bugfix."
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
- **Đầu vào bắt buộc:** mô tả vấn đề hiệu năng (chỗ nào chậm, khi nào).
- **Đầu vào tuỳ chọn:** số đo/monitoring hiện có, ngưỡng SLA đã thống nhất trước đó.

## Điều kiện tiên quyết

- Skill/agent đã cài: agent ở frontmatter (gồm `backend-performance-analyst`, `frontend-performance-analyst`), skill `core/git-workflow`.
- Phía FE: project build được bản production và có Chrome cài trên máy (Lighthouse); thiếu → agent trả `not_run`.
- Artifact phải có sẵn: không bắt buộc ngoài mô tả vấn đề.
- Baseline: build/test hiện tại của vùng đụng đang XANH trước khi tối ưu — được đo và ghi số mốc ở Bước 1.

Thiếu điều kiện nào → dừng, báo thiếu gì, không tự tạo thay.

## Các bước

Mỗi bước có đủ 8 trường. Bước kết thúc bằng checkpoint người duyệt thì gắn ⏸ cuối tên bước.

Phạm vi có phía FE → đọc thêm `references/frontend.md`, mục Bước 3, 4, 6.

### Bước 1 — Baseline build/test

- **Thực hiện:** session chính
- **Đầu vào:** mô tả vấn đề hiệu năng của người dùng
- **Hành động:** có `brief.md` → đối chiếu `loại-việc`, `phạm-vi`, `rủi-ro` (theo `điều-kiện`) với hàng `workflow-performance` trong Registry của orchestrator (đọc từ bảng, không chép; `references/baseline-routing.md`, mục Hành động). Chạy build + test theo lệnh project (suite của project; vùng đụng chốt ở Bước 4), ghi số mốc (lệnh, exit code, pass/fail).
- **Ràng buộc:** brief `approved` có `route-đã-duyệt` trùng workflow này → không trả `misrouted` chỉ vì brief, chỉ khi việc thật mâu thuẫn rõ với route; chỉ chạy build/test cục bộ; không chạy lệnh tác động môi trường; không sửa code để làm xanh.
- **Đầu ra:** baseline build/test (lệnh + exit code + số liệu).
- **Gate:** build xanh; test trong phạm vi đã chạy xanh, số mốc đã ghi.
- **Khi fail:** brief lệch route hoặc việc thật không khớp (trừ `route-đã-duyệt` trùng) → dừng, trả `workflow_result` `status: misrouted`, không chạy baseline, không làm tiếp (`references/baseline-routing.md`, mục Khi fail). Build/test đỏ trong phạm vi → dừng `blocked`, báo người dùng, đề xuất `workflow-bugfix` trước; không tối ưu trên nền đỏ, không sửa lẫn hai việc.
- **Evidence:** lệnh + exit code + số liệu pass/fail; brief: dòng so khớp, kết luận (`misrouted` → `not_run`, `reason: misrouted`).

### Bước 2 — Metric & mục tiêu

- **Thực hiện:** session chính
- **Đầu vào:** mô tả vấn đề hiệu năng của người dùng
- **Hành động:** chọn metric đo (latency/throughput/memory/…) và ngưỡng mục tiêu cần đạt.
- **Ràng buộc:** không bắt đầu tối ưu khi chưa có metric + ngưỡng cụ thể.
- **Đầu ra:** metric + ngưỡng mục tiêu + điều kiện đo sơ bộ (môi trường local/test, endpoint/luồng, tải mục tiêu).
- **Gate:** metric + ngưỡng + điều kiện đo.
- **Khi fail:** người dùng chưa nêu rõ mục tiêu → hỏi lại ngưỡng cụ thể.
- **Evidence:** report bước.

### Bước 3 — Baseline hiệu năng

- **Thực hiện:** agent `backend-performance-analyst` ∥ agent `frontend-performance-analyst` (chế độ `measure`) — chỉ phía có đụng theo Bước 2
- **Đầu vào:** metric + ngưỡng + điều kiện đo sơ bộ từ Bước 2
- **Hành động:** ghi mốc `git status --porcelain`, dispatch; agent đo ≥ 3 lần local/test; hai phía song song vào `perf/backend/`, `perf/frontend/`, không revert file phía kia (chi tiết: `references/baseline.md`, mục Hành động, Khi fail, Evidence).
- **Ràng buộc:** không đổi code production trước khi có baseline; không trỏ tải vào staging/production; thêm tool/dependency đo → hỏi trước; phía FE không đo trên dev server, không trỏ URL ngoài local/test, không gửi URL cho dịch vụ đo của bên thứ ba.
- **Đầu ra:** bảng điều kiện đo + script đo + số đo baseline (phía FE thêm `assets-baseline.txt`).
- **Gate:** bảng điều kiện đo đầy đủ; ≥ 3 lần + độ lệch; diff so với mốc đầu bước (`git diff --name-only`, `git ls-files --others --exclude-standard`) chỉ gồm `perf/`, `bench/`, config tool đo, đối chiếu hợp của hai bảng Config tool đo.
- **Khi fail:** `not_run` thiếu môi trường local/test → dừng `blocked`, báo người dùng; agent `blocked` + câu hỏi → hỏi người dùng, ghi quyết định vào bảng điều kiện, gọi lại; độ lệch vượt P3 → đo lại tối đa 2 lần rồi `ask_user` hỏi người dùng (hai pha chồng nhau → đo lại từng phía tuần tự); diff ngoài phạm vi → revert, không nhận.
- **Evidence:** report agent + file đổi + `git hash-object` script, bảng điều kiện **của từng phía** (BE và FE; FE thêm `assets-baseline.txt`) = mốc bất biến cho Bước 6; session chính tự ghi giá trị hash, `.hashes.txt` không có thẩm quyền.

### Bước 4 — Profile & giả thuyết ⏸

- **Thực hiện:** agent `backend-performance-analyst` ∥ agent `frontend-performance-analyst` (chế độ `profile`) — chỉ phía có đụng theo Bước 2
- **Đầu vào:** bảng điều kiện + script + số đo baseline từ Bước 3
- **Hành động:** ghi mốc `git status --porcelain`, dispatch; agent profile, nêu bottleneck + giả thuyết kèm evidence đo được; trình người dùng xác nhận hướng (chi tiết: `references/profile.md`, mục Hành động, Ràng buộc, Khi fail).
- **Ràng buộc:** câu hỏi duyệt hỏi theo `ask-user.md` của skill `plan-execution`, không hỏi suông; không tối ưu khi giả thuyết chưa có evidence; không sửa bảng điều kiện và script đo của Bước 3.
- **Đầu ra:** bottleneck + giả thuyết đã xác nhận + **danh sách file/hàm bottleneck được sửa**.
- **Gate:** bottleneck có evidence đo được; có danh sách file được sửa; diff chỉ gồm `perf/`, `bench/`, config tool đo như Gate Bước 3; script, bảng điều kiện Bước 3 từng phía và `assets-baseline.txt` (FE) không đổi (`git hash-object` bằng mốc Bước 3).
- **Khi fail:** không đồng ý hướng → profile lại hoặc thu thêm evidence; agent `blocked` + câu hỏi → hỏi người dùng, ghi quyết định vào report Bước 4, gọi lại; đổi điều kiện đo → quay lại Bước 3 đo lại baseline; diff ngoài phạm vi → revert, không nhận; mỗi agent chỉ revert file phía mình, không đụng file phía kia.
- **Evidence:** profile (file:line hoặc số đo) + file sửa + xác nhận người dùng + `git hash-object` hiện tại so với mốc Bước 3.

### Bước 5 — Tối ưu

- **Thực hiện:** agent `backend-fixer` ∥ agent `frontend-fixer` (chỉ phía có đụng)
- **Đầu vào:** giả thuyết đã xác nhận + danh sách file/hàm từ Bước 4 (oracle = giả thuyết có evidence profile, không có test đỏ); quay lại từ Bước 7: oracle = finding `file:line`.
- **Hành động:** ghi mốc `git status --porcelain` (+ `git hash-object` file test đang bẩn) TRƯỚC khi dispatch; agent áp thay đổi theo giả thuyết (skill `backend-fix`/`frontend-fix`, chế độ `performance`) trong danh sách file. Agent **không kết luận nhanh hơn** — số đo thuộc Bước 6.
- **Ràng buộc:** không tối ưu ngoài bottleneck đã xác nhận và danh sách file — cần mở rộng → agent trả `blocked`, session chính hỏi người dùng rồi gọi lại; không nới test hay skip test để qua.
- **Đầu ra:** code đã tối ưu, build/test xanh so với số mốc Bước 1.
- **Gate:** build/test xanh không kém số mốc Bước 1 (cùng lệnh; không thêm test đỏ so với số mốc); diff so với mốc đầu bước (lệnh như Gate Bước 3) ⊆ danh sách file của Bước 4, không chứa file test/fixture/snapshot/mock; file test đã bẩn không đổi (`git hash-object` trước/sau).
- **Khi fail:** agent `blocked`: hết phạm vi file → người dùng mở rộng danh sách, gọi lại; thất bại lần sửa thứ 3 → `ask_user` kèm lý do từng lần, không gọi lại tự động. Build/test đỏ → revert thay đổi đỏ (chỉ phần của bản tối ưu trong danh sách file, giữ nguyên file test đã bẩn, không `reset --hard`), tối đa 3 lần thất bại rồi `ask_user`, không giữ thay đổi đỏ; diff lệch danh sách → revert (`references/optimize.md`, mục Khi fail).
- **Evidence:** report agent (build/test + exit code) + file đổi + `git hash-object` trước/sau file test đã bẩn.

### Bước 6 — Benchmark & so sánh

- **Thực hiện:** agent `backend-performance-analyst` ∥ agent `frontend-performance-analyst` (chế độ `measure`) — chỉ phía có đụng theo Bước 2
- **Đầu vào:** code đã tối ưu từ Bước 5 + script và bảng điều kiện đo của Bước 3
- **Hành động:** ghi mốc `git status --porcelain`, dispatch; agent build + khởi chạy lại từ working tree (không tự làm được → `blocked` hỏi người dùng), xác nhận là tiến trình mới trước warm-up, chạy lại đúng script + bảng điều kiện Bước 3 (≥ 3 lần), lập bảng baseline vs sau (chi tiết: `references/benchmark.md`, mục Hành động, Khi fail).
- **Ràng buộc:** không đổi điều kiện đo so với Bước 3 (môi trường, dữ liệu seed, tải, warm-up, số lần lặp); không so sánh số đo khác điều kiện với baseline; phía FE không đo trên dev server.
- **Đầu ra:** số đo sau + kết luận đạt/không đạt ngưỡng.
- **Gate:** bảng baseline vs sau cùng điều kiện; đạt ngưỡng hoặc báo không đạt; độ lệch vượt P3 (nhiễu) → không kết luận; script, bảng điều kiện Bước 3 và `assets-baseline.txt` (FE) không đổi (`git hash-object` từng phía bằng mốc Bước 3); diff production kiểm như Gate Bước 3 + danh sách file Bước 5 (`references/benchmark.md`, mục Gate).
- **Khi fail:** không đạt ngưỡng → quay lại Bước 4 hoặc dừng theo người dùng; điều kiện lệch Bước 3 → chạy lại đúng điều kiện; nhiễu vượt ngưỡng → đo lại tối đa 2 lần rồi `ask_user` hỏi người dùng (hai pha chồng nhau → `references/benchmark.md`); agent `blocked` + câu hỏi → hỏi người dùng, ghi quyết định vào report Bước 6, gọi lại; đổi điều kiện đo → quay lại Bước 3; mỗi agent chỉ đối chiếu diff phía mình, không revert file phía kia.
- **Evidence:** report agent + `git hash-object` hiện tại so với mốc Bước 3 (gồm `assets-baseline.txt`).

### Bước 7 — Review

- **Thực hiện:** agent `backend-reviewer` ∥ agent `frontend-reviewer` (chỉ phía có đụng)
- **Đầu vào:** code đã tối ưu + số đo từ Bước 6
- **Hành động:** review thay đổi theo trục correctness/performance của phía tương ứng, trả finding.
- **Ràng buộc:** chỉ đọc, không tự sửa code.
- **Đầu ra:** danh sách finding.
- **Gate:** 0 finding blocker.
- **Khi fail:** có finding `blocker` → quay lại Bước 5 sửa, review lại.
- **Evidence:** danh sách finding trong report bước.

### Bước 8 — Commit ⏸

- **Thực hiện:** skill `git-workflow`
- **Đầu vào:** code đã tối ưu đã qua Bước 1–7
- **Hành động:** đề xuất commit message Conventional Commits (header EN, body VI); trình diff cho người dùng duyệt.
- **Ràng buộc:** câu hỏi duyệt hỏi theo `ask-user.md` của skill `plan-execution`, không hỏi suông; không tự commit khi người dùng chưa duyệt diff, kể cả trên feature branch.
- **Đầu ra:** commit đã tạo (sau khi người dùng duyệt).
- **Gate:** người dùng duyệt diff.
- **Khi fail:** người dùng yêu cầu sửa thêm → quay lại bước người dùng chỉ định, không commit tạm.
- **Evidence:** hash commit + message.

## Checkpoint

| Sau bước | Người duyệt xem gì | Chỉ đi tiếp khi |
|---|---|---|
| 4 | Bottleneck + giả thuyết kèm evidence | Người dùng xác nhận hướng tối ưu |
| 8 | Diff | Người dùng duyệt diff |

Commit/push/tag luôn qua `core:git-workflow` sau checkpoint cuối; agent không tự commit.

## Xử lý lỗi & rollback

Supervisor (session chính) kiểm `agent_result` của worker và giới hạn retry theo contract đầu ra (`core:principles`).

| Tình huống | Hành động |
|---|---|
| Baseline build/test đỏ (Bước 1) | Dừng `blocked`, báo người dùng, đề xuất `workflow-bugfix`; không tối ưu trên nền đỏ |

Tình huống khác → `references/error-matrix.md`; Khi fail của bước vẫn là nguồn chính.

- **Điều kiện dừng:** không có số đo trước/sau cùng điều kiện; người dùng không đồng ý hướng tối ưu sau nhiều
  vòng; finding `blocker` không sửa được; người dùng không duyệt diff.
- **Rollback:** trước checkpoint commit, revert thay đổi tối ưu bằng git thủ công của người dùng nếu benchmark
  không đạt; sau khi commit, rollback thuộc trách nhiệm người dùng.

## Definition of Done

- [ ] Baseline build/test đã đo, ghi số mốc, build xanh — evidence: Bước 1
- [ ] Metric + ngưỡng mục tiêu — evidence: Bước 2
- [ ] Baseline đo đúng điều kiện (≥ 3 lần, từng phía có đụng) — evidence: Bước 3
- [ ] Bottleneck có evidence, người dùng xác nhận hướng — evidence: Bước 4
- [ ] Build/test xanh sau tối ưu, không kém số mốc Bước 1 — evidence: Bước 5
- [ ] Số đo sau cùng điều kiện, đạt hoặc báo không đạt (từng phía) — evidence: Bước 6
- [ ] 0 finding `blocker` — evidence: Bước 7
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
  findings: []             # severity, category, location, evidence, impact, recommendation, confidence
  remaining_risks: []
  docs_updated: []
  next_actions: []
```
