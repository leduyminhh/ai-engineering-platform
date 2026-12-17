---
name: workflow-security-review
description: "Điều phối review bảo mật: threat model, scan theo OWASP, validate finding bằng file:line, remediation (người dùng tự rotate secret bị lộ), regression test, sửa, re-scan, commit. Dùng khi người dùng muốn \"security review\", \"review bảo mật\", \"OWASP\", \"kiểm secret\", \"CVE\", hoặc quét lỗ hổng. Không dùng khi chỉ quét một lần → engineering-quality-gate."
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

- **Mục tiêu:** rà soát bảo mật một phạm vi code theo threat model đến khi finding đã sửa (secret do người dùng rotate), hết blocker hoặc được chấp nhận.
- **Đầu vào bắt buộc:** phạm vi review (module/service/toàn bộ project).
- **Đầu vào tuỳ chọn:** báo cáo CVE, log sự cố, compliance, report pentest, Coverity, ZAP, Nessus.

## Điều kiện tiên quyết

- Skill/agent đã cài: các agent trong `agents` (gồm `backend-reviewer`, `frontend-reviewer`), skill `core/git-workflow`; artifact không bắt buộc.
- Baseline: build/test của phạm vi review XANH — đo và ghi số mốc ở Bước 1.

Thiếu điều kiện nào → dừng, báo thiếu gì, không tự tạo thay.

## Các bước

Mỗi bước có đủ 8 trường. Bước kết thúc bằng checkpoint người duyệt thì gắn ⏸ cuối tên bước.

### Bước 1 — Baseline build/test

- **Thực hiện:** session chính
- **Đầu vào:** phạm vi cần review
- **Hành động:** có `brief.md` → đối chiếu `loại-việc`/`phạm-vi`/`rủi-ro` (theo `điều-kiện`) với Registry (`references/baseline-routing.md`); rồi build/test phạm vi review, ghi số mốc.
- **Ràng buộc:** chỉ build/test cục bộ; không sửa code để làm xanh.
- **Đầu ra:** baseline (lệnh, exit code, số test).
- **Gate:** build/test xanh, số mốc đã ghi.
- **Khi fail:** brief lệch route, hoặc việc thật ngoài phạm vi review bảo mật → dừng, trả `status: misrouted`; baseline đỏ → dừng `blocked`, đề xuất `workflow-bugfix`.
- **Evidence:** lệnh + exit code + số liệu; brief: khớp/`misrouted`.

### Bước 2 — Phạm vi & threat

- **Thực hiện:** session chính
- **Đầu vào:** phạm vi cần review
- **Hành động:** xác định vùng rủi ro áp dụng trong {auth/session, authorization/access control, input validation, SSRF, crypto/secrets, dependency, security misconfiguration, logging, LLM}; loại vùng không áp dụng.
- **Ràng buộc:** không mở rộng phạm vi; không bỏ vùng rủi ro mà không ghi lý do.
- **Đầu ra:** vùng rủi ro áp dụng + lý do loại vùng không áp dụng.
- **Gate:** như Đầu ra.
- **Khi fail:** không xác định được phạm vi rõ ràng → hỏi lại người dùng.
- **Evidence:** report bước.

### Bước 3 — Review & scan

- **Thực hiện:** agent `engineering-quality-auditor`
- **Đầu vào:** Bước 2
- **Hành động:** review code theo từng vùng (STRIDE/OWASP), gồm kiểm quyền, cấu hình mặc định; quét secret hardcode, dependency có CVE; mask secret thật; đánh dấu secret bị lộ cho Bước 6.
- **Ràng buộc:** không in giá trị secret thật (luôn mask); không tự sửa code.
- **Đầu ra:** finding theo severity (`core:principles`), secret đã mask.
- **Gate:** như Đầu ra.
- **Khi fail:** secret chưa mask được an toàn → dừng, báo người dùng xử lý thủ công.
- **Evidence:** finding theo schema.

### Bước 4 — Validate findings

- **Thực hiện:** session chính
- **Đầu vào:** Bước 3
- **Hành động:** đọc lại `file:line` từng finding; loại finding không tái lập được hoặc false positive, ghi lý do.
- **Ràng buộc:** không giữ finding không đọc lại được; không tự hạ severity để giảm blocker.
- **Đầu ra:** finding đã validate + số finding bị loại kèm lý do.
- **Gate:** từng finding đọc lại `file:line`.
- **Khi fail:** không đọc lại được `file:line` → loại finding, ghi lý do.
- **Evidence:** finding đã validate.

### Bước 5 — Kế hoạch remediation ⏸

- **Thực hiện:** session chính
- **Đầu vào:** Bước 4
- **Hành động:** trình finding theo severity; người dùng chọn finding sửa ngay, finding chấp nhận rủi ro (ghi lý do).
- **Ràng buộc:** hỏi duyệt theo `ask-user.md`; không tự bỏ qua finding `blocker` khi chưa có xác nhận rõ ràng.
- **Đầu ra:** finding chọn sửa + **danh sách file được sửa cho mỗi finding** (đầu vào Bước 8) + finding chấp nhận rủi ro.
- **Gate:** người dùng chọn finding cần sửa; có danh sách file được sửa.
- **Khi fail:** người dùng chưa quyết định → dừng, không tự sửa.
- **Evidence:** finding chọn sửa/chấp nhận + xác nhận người dùng.

### Bước 6 — Thu hồi secret ⏸

- **Thực hiện:** session chính
- **Đầu vào:** Bước 4 + 5
- **Hành động:** có finding secret bị lộ → yêu cầu người dùng tự rotate/thu hồi rồi xác nhận; không có → "không áp dụng" (`references/secret-revocation.md`).
- **Ràng buộc:** hỏi duyệt theo `ask-user.md`; không tự rotate, không đọc hay in giá trị secret; không viết lại lịch sử git.
- **Đầu ra:** xác nhận của người dùng đã rotate, hoặc "không áp dụng".
- **Gate:** người dùng xác nhận đã rotate mọi secret bị lộ, hoặc không có.
- **Khi fail:** chưa rotate → dừng; finding không đóng, ghi vào `remaining_risks`.
- **Evidence:** xác nhận của người dùng (không kèm secret), hoặc "không áp dụng".

### Bước 7 — Regression test (đỏ)

- **Thực hiện:** agent `backend-test-writer` ∥ agent `frontend-test-writer` (phía có finding)
- **Đầu vào:** Bước 5
- **Hành động:** viết test tái hiện lỗ hổng cho finding kiểm được, đỏ đúng lý do trên code chưa sửa; finding không kiểm được (secret, dependency, cấu hình) ghi "không áp dụng" (`references/regression-test.md`).
- **Ràng buộc:** chỉ viết test; chỉ chạy local/test; không secret thật, không dịch vụ ngoài.
- **Đầu ra:** test regression đỏ đúng lý do + finding "không áp dụng".
- **Gate:** test đỏ đúng lý do lỗ hổng; file đổi so với mốc đầu bước chỉ gồm file test (và fixture/mock).
- **Khi fail:** test xanh trên code chưa sửa hoặc đỏ vì lỗi test → sửa test, tối đa 2 lần rồi `ask_user` hỏi người dùng; test đúng mà vẫn xanh → quay lại Bước 4.
- **Evidence:** lệnh test + exit code khác 0 + lý do đỏ; file đổi.

### Bước 8 — Sửa

- **Thực hiện:** agent `backend-fixer` ∥ agent `frontend-fixer` (phía có finding)
- **Đầu vào:** oracle = test regression Bước 7 + finding, danh sách file Bước 5 (`references/fix.md`).
- **Hành động:** ghi mốc `git status --porcelain` TRƯỚC khi dispatch; agent sửa đúng finding theo skill `backend-fix`/`frontend-fix` (chế độ `security`) trong danh sách file (`references/fix.md`).
- **Ràng buộc:** không sửa ngoài finding và danh sách file (cần mở rộng → agent trả `blocked`, hỏi người dùng); không nới test regression.
- **Đầu ra:** code đã sửa, build/test và regression xanh.
- **Gate:** build/test xanh, gồm regression; file đổi ⊆ danh sách Bước 5, không có file test/fixture/snapshot/mock.
- **Khi fail:** agent `blocked` → người dùng mở rộng danh sách; vẫn đỏ → revert bản sửa (không `reset --hard`), tối đa 3 lần/finding rồi `ask_user`.
- **Evidence:** report agent + file đổi + `git hash-object`.

### Bước 9 — Re-scan

- **Thực hiện:** agent `engineering-quality-auditor` ∥ agent `backend-reviewer` ∥ agent `frontend-reviewer` (reviewer chỉ phía có sửa)
- **Đầu vào:** Bước 8 + Bước 5
- **Hành động:** auditor scan lại vùng đã sửa; reviewer review bản sửa; có report pentest → đối chiếu với kết quả re-scan (`references/re-scan.md`).
- **Ràng buộc:** không tự đóng finding khi chưa scan lại; finding chấp nhận rủi ro không tính blocker còn lại; reviewer chỉ đọc.
- **Đầu ra:** finding đã sửa không còn; finding còn lại; finding của reviewer.
- **Gate:** finding đã sửa không còn; 0 finding `blocker` (từ auditor và từ reviewer) hoặc blocker được chấp nhận rõ ràng.
- **Khi fail:** finding đã sửa vẫn còn, hoặc reviewer báo `blocker` → quay lại Bước 8 (oracle = finding còn lại/blocker `file:line`).
- **Evidence:** finding sau re-scan + finding reviewer.

### Bước 10 — Commit ⏸

- **Thực hiện:** skill `git-workflow`
- **Đầu vào:** Bước 1–9
- **Hành động:** tóm tắt finding đã sửa + chấp nhận rủi ro; đề xuất commit message (header EN, body VI); trình diff.
- **Ràng buộc:** hỏi duyệt theo `ask-user.md`; không tự commit khi chưa duyệt diff; không push trừ khi được yêu cầu; không commit secret thật.
- **Đầu ra:** commit đã tạo sau khi người dùng duyệt.
- **Gate:** người dùng duyệt diff.
- **Khi fail:** người dùng yêu cầu sửa thêm → quay lại bước người dùng chỉ định, không commit tạm.
- **Evidence:** hash commit + message.

## Checkpoint

| Sau bước | Người duyệt xem gì | Chỉ đi tiếp khi |
|---|---|---|
| 5 | Toàn bộ finding theo severity | Người dùng chọn finding sửa/chấp nhận |
| 6 | Secret bị lộ (đã mask), trạng thái rotate | Người dùng xác nhận đã rotate, hoặc không có |
| 10 | Diff sửa + test regression | Người dùng duyệt diff |


## Xử lý lỗi & rollback

Supervisor (session chính) kiểm `agent_result` của worker và giới hạn retry theo contract đầu ra (`core:principles`).

| Tình huống | Hành động |
|---|---|
| Reviewer báo `blocker` về bản sửa (Bước 9) | Quay lại Bước 8 sửa, re-scan và review lại; tối đa 2 lần quay lại |

- **Rollback:** người dùng tự xoá thay đổi chưa commit (không tự `reset --hard`). Tình huống khác, điều kiện dừng → `references/error-matrix.md`.

## Definition of Done

- [ ] Baseline đã đo; vùng rủi ro; finding validate bằng `file:line`, secret đã mask; người dùng chọn finding sửa; secret bị lộ đã rotate hoặc không áp dụng — evidence: Bước 1–6
- [ ] Regression đỏ đúng lý do trước khi sửa (hoặc "không áp dụng"); build/test xanh sau khi sửa; re-scan: finding đã sửa không còn, reviewer không báo `blocker` — evidence: Bước 7–9
- [ ] Người dùng duyệt diff, commit đã tạo; mọi gate `passed`; 0 finding `blocker` (hoặc được chấp nhận, ghi `remaining_risks`) — evidence: Bước 10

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
  findings: []             # theo contract đầu ra
  remaining_risks: []      # blocker được chấp nhận + lý do
  docs_updated: []
  next_actions: []         # nhắc dọn secret khỏi lịch sử git nếu có secret bị lộ
```
