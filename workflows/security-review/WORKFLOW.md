---
name: workflow-security-review
description: "Điều phối review bảo mật: threat model, scan theo OWASP, validate finding bằng file:line, remediation (người dùng tự rotate secret bị lộ), regression test, sửa, re-scan, commit. Dùng khi người dùng muốn \"security review\", \"review bảo mật\", \"OWASP\", \"kiểm secret\", \"CVE\", hoặc quét lỗ hổng. Không dùng khi chỉ cần quét một lần hoặc quality gate trước release → engineering-quality-gate."
order: 6
title: "Security review — threat model, scan, remediation, re-scan"
kind: workflow
tier: 1
risk: high
argument-hint: "[phạm vi | PR]"
agents: "engineering-quality-auditor,backend-test-writer,frontend-test-writer,backend-fixer,frontend-fixer,backend-reviewer,frontend-reviewer"
requires: "core/git-workflow"
runsIn: execute
invoke: per-request
---

# Security review — threat model, scan, remediation, re-scan

## Mục tiêu & đầu vào

- **Mục tiêu:** rà soát bảo mật một phạm vi code theo threat model: finding đã validate, secret bị lộ do người dùng rotate, regression test đỏ trước khi sửa, re-scan hết blocker (hoặc được người dùng chấp nhận), sẵn sàng commit.
- **Đầu vào bắt buộc:** phạm vi cần review (module/service/toàn bộ project).
- **Đầu vào tuỳ chọn:** báo cáo CVE/dependency, log sự cố, yêu cầu compliance, report pentest, Coverity, ZAP, Nessus.

## Điều kiện tiên quyết

- Skill/agent đã cài: các agent trong `agents` (`backend-reviewer`, `frontend-reviewer`; test-writer, fixer chỉ phía có finding), skill `core/git-workflow`.
- Artifact phải có sẵn: không bắt buộc.
- Baseline: build/test của phạm vi review XANH trước khi bắt đầu — được đo và ghi số mốc ở Bước 1.

Thiếu điều kiện nào → dừng, báo thiếu gì, không tự tạo thay.

## Các bước

Mỗi bước có đủ 8 trường. Bước kết thúc bằng checkpoint người duyệt thì gắn ⏸ cuối tên bước.

### Bước 1 — Baseline build/test

- **Thực hiện:** session chính
- **Đầu vào:** phạm vi cần review
- **Hành động:** có `brief.md` → đối chiếu `loại-việc`/`phạm-vi` và `rủi-ro` theo `điều-kiện` của Registry orchestrator (`references/baseline-routing.md`); rồi chạy build/test phạm vi review, ghi số mốc (lệnh, exit code, pass/fail).
- **Ràng buộc:** brief `approved` có `route-đã-duyệt` trùng workflow này → không `misrouted` chỉ vì brief; chỉ build/test cục bộ; không chạy lệnh tác động môi trường; không sửa code để làm xanh.
- **Đầu ra:** baseline (lệnh + exit code + số liệu).
- **Gate:** build/test xanh, số mốc đã ghi.
- **Khi fail:** brief lệch route, hoặc việc thật ngoài phạm vi review bảo mật → dừng, trả `status: misrouted` (điều kiện: `references/baseline-routing.md`). Baseline đỏ → dừng `blocked`, đề xuất `workflow-bugfix`.
- **Evidence:** lệnh + exit code + số liệu; brief: khớp hoặc `misrouted`.

### Bước 2 — Phạm vi & threat

- **Thực hiện:** session chính
- **Đầu vào:** phạm vi cần review
- **Hành động:** xác định vùng rủi ro áp dụng trong {auth/session, authorization/access control, input validation, SSRF, crypto/secrets, dependency, security misconfiguration, logging}; loại vùng không áp dụng kèm lý do.
- **Ràng buộc:** không mở rộng phạm vi ngoài module/service được nêu; không bỏ qua vùng rủi ro mà không ghi lý do.
- **Đầu ra:** vùng rủi ro áp dụng + lý do loại vùng không áp dụng.
- **Gate:** như Đầu ra.
- **Khi fail:** không xác định được phạm vi rõ ràng → hỏi lại người dùng.
- **Evidence:** report bước.

### Bước 3 — Review & scan

- **Thực hiện:** agent `engineering-quality-auditor`
- **Đầu vào:** vùng rủi ro từ Bước 2
- **Hành động:** review code theo từng vùng (STRIDE/OWASP), gồm kiểm quyền (authorization) và cấu hình mặc định không an toàn; quét secret hardcode, dependency có CVE; mask secret thật trước khi báo; đánh dấu finding secret bị lộ cho Bước 6.
- **Ràng buộc:** không in giá trị secret thật ra report (luôn mask); không tự sửa code.
- **Đầu ra:** finding theo severity (`core:principles`), secret đã mask.
- **Gate:** như Đầu ra.
- **Khi fail:** secret chưa mask được an toàn → dừng, báo người dùng xử lý thủ công secret đó trước khi tiếp tục.
- **Evidence:** finding theo schema, xác nhận đã mask.

### Bước 4 — Validate findings

- **Thực hiện:** session chính
- **Đầu vào:** finding thô từ Bước 3
- **Hành động:** đọc lại `file:line` từng finding để xác nhận còn đúng; loại finding không tái lập được hoặc false positive, ghi lý do.
- **Ràng buộc:** không giữ finding không đọc lại được `file:line`; không tự hạ severity để giảm số blocker.
- **Đầu ra:** finding đã validate + số finding bị loại kèm lý do.
- **Gate:** từng finding đọc lại `file:line`.
- **Khi fail:** không đọc lại được `file:line` → loại finding đó, ghi rõ lý do.
- **Evidence:** finding đã validate trong report bước.

### Bước 5 — Kế hoạch remediation ⏸

- **Thực hiện:** session chính
- **Đầu vào:** finding đã validate từ Bước 4
- **Hành động:** trình finding theo severity; người dùng chọn finding sửa ngay, finding chấp nhận rủi ro (ghi lý do).
- **Ràng buộc:** hỏi duyệt theo `ask-user.md` của skill `plan-execution` (bản cài: `core:plan-execution`); không tự bỏ qua finding `blocker` khi chưa có xác nhận rõ ràng của người dùng.
- **Đầu ra:** finding chọn sửa + **danh sách file được sửa cho mỗi finding đã chọn** (đầu vào Bước 8) + finding chấp nhận rủi ro.
- **Gate:** người dùng chọn finding cần sửa; có danh sách file được sửa.
- **Khi fail:** người dùng chưa quyết định → dừng, chờ xác nhận, không tự sửa.
- **Evidence:** finding chọn sửa/chấp nhận kèm file, xác nhận của người dùng.

### Bước 6 — Thu hồi secret ⏸

- **Thực hiện:** session chính
- **Đầu vào:** finding đã validate (Bước 4) + finding người dùng chọn (Bước 5)
- **Hành động:** có finding secret bị lộ → yêu cầu người dùng tự rotate/thu hồi tại hệ thống phát hành rồi xác nhận; secret coi là đã lộ kể cả khi xoá khỏi code. Không có → "không áp dụng" (`references/secret-revocation.md`, mục Hành động).
- **Ràng buộc:** hỏi duyệt theo `ask-user.md` như Bước 5; workflow không tự rotate, không gọi hệ thống bên ngoài, không đọc hay in giá trị secret (chỉ tên/vị trí đã mask); không viết lại lịch sử git.
- **Đầu ra:** xác nhận của người dùng đã rotate, hoặc "không áp dụng".
- **Gate:** người dùng xác nhận đã rotate mọi secret bị lộ, hoặc không có.
- **Khi fail:** chưa rotate → dừng; secret vẫn coi là lộ, finding không đóng, ghi vào `remaining_risks`.
- **Evidence:** xác nhận của người dùng (không kèm giá trị secret), hoặc "không áp dụng".

### Bước 7 — Regression test (đỏ)

- **Thực hiện:** agent `backend-test-writer` ∥ agent `frontend-test-writer` (chỉ phía có finding cần sửa)
- **Đầu vào:** finding cần sửa từ Bước 5
- **Hành động:** finding kiểm được bằng test → viết test tái hiện lỗ hổng, chạy trên code chưa sửa, phải đỏ đúng lý do; finding không kiểm được (secret, dependency, cấu hình) ghi "không áp dụng". Cần chi tiết Hành động, Gate, Khi fail → `references/regression-test.md`, mục cùng tên trường.
- **Ràng buộc:** chỉ viết test, không sửa code production; chỉ chạy trên môi trường local/test; không chứa secret thật, không gọi dịch vụ ngoài thật (SSRF dùng server giả hoặc mock).
- **Đầu ra:** test regression đỏ đúng lý do + finding "không áp dụng".
- **Gate:** test đỏ đúng lý do lỗ hổng; so với mốc `git status --porcelain` đầu bước, file đổi chỉ gồm file test (và fixture/mock).
- **Khi fail:** test xanh trên code chưa sửa hoặc đỏ vì lỗi test → sửa test, chạy lại, tối đa 2 lần rồi `ask_user` hỏi người dùng; không nới assertion. Test đúng mà vẫn xanh → quay lại Bước 4.
- **Evidence:** lệnh test + exit code khác 0 + lý do đỏ; file đổi so với đầu bước.

### Bước 8 — Sửa

- **Thực hiện:** agent `backend-fixer` ∥ agent `frontend-fixer` (chỉ phía có finding cần sửa)
- **Đầu vào:** oracle = test regression đỏ của Bước 7 + finding và danh sách file từ Bước 5; finding không có test, hoặc quay lại từ Bước 9 → `references/fix.md`, mục Đầu vào.
- **Hành động:** session chính ghi mốc `git status --porcelain` TRƯỚC khi dispatch agent; agent sửa đúng finding theo skill `backend-fix`/`frontend-fix` (chế độ `security`) trong danh sách file. Chi tiết Hành động, Gate, Khi fail, Evidence → `references/fix.md`, mục cùng tên trường.
- **Ràng buộc:** không sửa ngoài finding đã chọn và danh sách file — cần mở rộng → agent trả `blocked`, session chính hỏi người dùng rồi gọi lại; không chỉ che triệu chứng; không xoá hay nới test regression.
- **Đầu ra:** code đã sửa, build/test và regression xanh.
- **Gate:** build/test xanh, gồm regression (không có test: re-scan Bước 9 sạch); file đổi so với mốc đầu bước ⊆ danh sách file Bước 5, không chứa file test/fixture/snapshot/mock; file test đã bẩn không đổi (`git hash-object`).
- **Khi fail:** agent trả `blocked` → người dùng mở rộng danh sách file rồi gọi lại; lần sửa thứ 3 của một finding thất bại → `ask_user`; sửa xong vẫn đỏ → revert bản sửa hỏng (không `reset --hard`), tối đa 3 lần/finding rồi `ask_user`; diff lệch danh sách → revert phần lệch.
- **Evidence:** report agent + file đổi so với đầu bước + `git hash-object` trước/sau.

### Bước 9 — Re-scan

- **Thực hiện:** agent `engineering-quality-auditor` ∥ agent `backend-reviewer` ∥ agent `frontend-reviewer` (reviewer chỉ phía có sửa)
- **Đầu vào:** code đã sửa (Bước 8) + finding đã chọn sửa (Bước 5)
- **Hành động:** auditor scan lại vùng đã sửa; reviewer review correctness/kiến trúc của bản sửa, finding theo `core:principles`. Có report pentest → đối chiếu với kết quả re-scan (`references/re-scan.md`, mục Hành động).
- **Ràng buộc:** không tự đóng finding khi chưa scan lại xác nhận; finding chấp nhận rủi ro ở Bước 5 không tính blocker còn lại; reviewer chỉ đọc, không tự sửa code.
- **Đầu ra:** finding đã sửa không còn; finding còn lại; finding của reviewer theo severity.
- **Gate:** finding đã sửa không còn; 0 finding `blocker` (từ auditor và từ reviewer) hoặc blocker được chấp nhận rõ ràng.
- **Khi fail:** finding đã sửa vẫn còn, hoặc reviewer báo finding `blocker` → quay lại Bước 8 (oracle = finding còn lại hoặc blocker của reviewer `file:line`).
- **Evidence:** finding sau re-scan + finding của reviewer.

### Bước 10 — Commit ⏸

- **Thực hiện:** skill `git-workflow`
- **Đầu vào:** diff hoàn chỉnh đã qua Bước 1–9
- **Hành động:** tóm tắt finding đã sửa + chấp nhận rủi ro; đề xuất commit message Conventional Commits (header EN, body VI); trình diff để duyệt.
- **Ràng buộc:** hỏi duyệt theo `ask-user.md` như Bước 5; không tự commit khi chưa duyệt diff; không push trừ khi được yêu cầu; không commit kèm giá trị secret thật; áp cả trên feature branch.
- **Đầu ra:** commit đã tạo (sau khi người dùng duyệt).
- **Gate:** người dùng duyệt diff.
- **Khi fail:** người dùng yêu cầu sửa thêm → quay lại bước người dùng chỉ định, không commit tạm.
- **Evidence:** hash commit + message.

## Checkpoint

| Sau bước | Người duyệt xem gì | Chỉ đi tiếp khi |
|---|---|---|
| 5 | Toàn bộ finding theo severity | Người dùng chọn finding sửa/chấp nhận rủi ro |
| 6 | Secret bị lộ (đã mask) và trạng thái rotate | Người dùng xác nhận đã rotate, hoặc không có |
| 10 | Diff sửa + test regression | Người dùng duyệt diff |

Commit/push/tag luôn qua `core:git-workflow` sau checkpoint cuối; agent không tự commit.

## Xử lý lỗi & rollback

Supervisor (session chính) kiểm `agent_result` của worker và giới hạn retry theo contract đầu ra (`core:principles`).

| Tình huống | Hành động |
|---|---|
| Build/Test fail | Chẩn đoán → sửa (không xoá/nới test) → chạy lại, tối đa 3 lần sửa thất bại/finding (Bước 8), rồi `ask_user` |
| Finding `blocker` | Chặn hoàn thành cho tới khi sửa hoặc người dùng chấp nhận rủi ro rõ ràng |
| Reviewer báo `blocker` về bản sửa (Bước 9) | Quay lại Bước 8 sửa theo finding đó, re-scan và review lại; tối đa 2 lần quay lại |

Tình huống theo bước chưa nêu ở bảng, và điều kiện dừng → `references/error-matrix.md` (Khi fail của bước vẫn là nguồn chính).

- **Rollback:** trước commit chưa có gì để rollback; huỷ giữa chừng thì người dùng tự xoá thay đổi chưa commit (không tự `reset --hard`).

## Definition of Done

- [ ] Baseline build/test đã đo, ghi số mốc — evidence: Bước 1
- [ ] Vùng rủi ro áp dụng xác định — evidence: Bước 2
- [ ] Finding scan theo schema, secret đã mask — evidence: Bước 3
- [ ] Finding validate bằng đọc lại `file:line` — evidence: Bước 4
- [ ] Người dùng chọn finding sửa/chấp nhận rủi ro — evidence: Bước 5
- [ ] Secret bị lộ đã được người dùng rotate, hoặc không áp dụng — evidence: Bước 6
- [ ] Regression đỏ đúng lý do trước khi sửa (hoặc "không áp dụng") — evidence: Bước 7
- [ ] Build/test xanh sau khi sửa, gồm regression — evidence: Bước 8
- [ ] Re-scan: finding đã sửa không còn, reviewer không báo `blocker` về correctness — evidence: Bước 9
- [ ] Người dùng duyệt diff, commit đã tạo — evidence: Bước 10
- [ ] Mọi gate có evidence `passed`; 0 finding `blocker` (hoặc người dùng chấp nhận, ghi trong `remaining_risks`)

## Report cuối

Trả về đúng khối sau; mục nào không chạy được ghi `status: not_run` kèm `reason`.

```yaml
workflow_result:
  workflow: workflow-security-review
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
  remaining_risks: []      # blocker được chấp nhận + lý do
  docs_updated: []
  next_actions: []         # dọn secret khỏi lịch sử git (người dùng quyết định) nếu có secret bị lộ
```
