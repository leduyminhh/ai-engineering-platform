# Requirement: plan và vòng task phải tính việc frontend kéo theo

## Yêu cầu gốc

Hệ thống PHẢI đưa việc sửa phía gọi API (thường là frontend) vào design và plan, và PHẢI giao việc phát sinh ngoài plan theo
`**Kind:**` thay vì giao `general-purpose`.

## Bối cảnh

Đề xuất 1 và 2 của [assessment](../2026-12-22-fe-agent-usage/assessment.md): một request backend có plan không có task
frontend nào, sau đó 5 repo frontend được sửa bằng `general-purpose` và phiên chính (673/1271 lượt sửa file frontend trong
số đo).

Quyết định của người dùng ngày 2026-12-22:

- Cỡ "thay đổi nhỏ": chỉ file này, có pin trong `test/content`.
- Task phát sinh giữa chừng, cùng repo: nằm trong AC đã duyệt, hoặc cần để phía gọi không hỏng, thì tự thêm và ghi
  `Ruling:`; ngoài AC thì hỏi.
- Frontend ở repo khác backend: mỗi repo một part.
- Đang chạy mà phải sửa một repo khác chưa có part: hỏi một lần trước khi thêm part và tạo nhánh ở repo đó.

## Ràng buộc

- Chỉ thêm quy tắc bằng chữ trong file `references/`; không thêm script, hook hay cảnh báo `check-request.mjs`.
- Không tăng `SKILL.md`: `engineering-spec-writing` đang chạm trần khoá, `plan-execution` còn 37 ký tự dưới trần 12.000.
- Bump một lần cho `core` và plugin `engineering`, rồi khoá lại version.
- Chạy part ở repo khác theo mục "Đa repo" đã có của `orchestrator.md`; request này không đổi cách chạy.

Quyết định của agent:

- Tên mục là `## Phía gọi bị ảnh hưởng`, mỗi phía gọi một dòng `- <repo hoặc thư mục>: sửa — <việc>` hoặc
  `- <repo hoặc thư mục>: không sửa — <lý do>`. Cỡ "thay đổi nhỏ" không có `design.md` thì mục nằm trong `requirement.md`;
  phải sửa repo khác thì nâng lên cỡ dự án.
- Quy tắc "cần để phía gọi không hỏng" chỉ áp khi chính thay đổi contract đã nằm trong AC hoặc design đã duyệt; nếu chưa
  thì đó là đổi hành vi ngoài AC.
- Luật mở rộng `**Files:**` bằng `Ruling:` của `task-loop-review.md` giữ nguyên cho file cùng phía trong cùng repo. File
  thuộc phía khác (backend/frontend) thì thành task mới có Kind riêng.
- Task phát sinh vẫn chạy theo cách chạy hiện hành (subagent, inline, part) và theo Kind như mọi task; `TOOLING` và `DOCS`
  giữ người làm như `kinds.md`.
- `design.md` ghi "không sửa" mà thực tế phải sửa là giả định đã duyệt bị bác: hỏi người dùng.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given `spec-structure.md` mục "Điền `design.md`" When thay đổi đụng contract API, route, quyền hoặc hình
  dạng response mà phía khác đang gọi Then quy tắc đòi mục `## Phía gọi bị ảnh hưởng` với một dòng cho mỗi phía gọi (không
  có `design.md` thì ghi trong `requirement.md`), và phía gọi không đọc được thì hỏi người dùng, không đoán "không sửa".
- [ ] **AC1.2** — Given `plan-structure.md` When có dòng phía gọi `sửa` Then quy tắc đòi ít nhất một task `FE-INT` hoặc
  `FE-UI` (phía gọi là backend thì `BE`) cho dòng đó; phía gọi ở repo khác thì mỗi repo một part trong `## Bảng part` có
  cột `Repo`.
- [ ] **AC1.3** — Given `self-review.md` mục "Files đủ" When soát plan Then có bước đối chiếu từng dòng `sửa` với task hoặc
  part, thiếu thì bổ sung trước khi trình G2.
- [ ] **AC2.1** — Given `task-loop.md` When đang chạy request mà phải sửa code không task nào của plan phủ, và không thuộc
  trường hợp mở rộng `**Files:**` ở trên Then quy tắc đòi thêm `### Task <n>` có `**Kind:**` và `**Files:**` vào plan (không
  có `plan.md` thì ghi task vào `requirement.md`) rồi chạy vòng task; không sửa hay giao `general-purpose` ở ngoài vòng
  task.
- [ ] **AC2.2** — Given quy tắc ở AC2.1 When việc phát sinh cùng repo và nằm trong AC đã duyệt, hoặc cần để phía gọi giữ
  hành vi Then thêm task và ghi `Ruling:`, không hỏi; When việc đó thêm hay đổi hành vi ngoài AC Then đi thẻ G3 theo
  `task-loop-review.md`, không thêm task.
- [ ] **AC2.3** — Given quy tắc ở AC2.1 When việc phát sinh ở một repo khác chưa có part Then hỏi người dùng một lần trước
  khi thêm part hay tạo nhánh ở repo đó.
- [ ] **AC3.1** — Given các quy tắc trên đã viết When chạy `npm test` Then exit 0, gồm một pin mới trong `test/content` đỏ
  nếu một trong các quy tắc bị gỡ, và version `core`, `engineering` đã bump và khoá.

## Ngoài phạm vi

- Đề xuất 3 (ghi loại agent vào run log), 4 (mô tả integrator) và 5 (ép giao agent cho sửa giao diện lẻ).
- Phiên không nạp `plan-execution` hay plan-writing thì quy tắc mới không tới được nó. [Unverified] Phiên `caa648da` trong
  assessment có thể thuộc trường hợp này.

## Điểm còn mở sau review (2026-12-22)

Trong phạm vi AC, chưa sửa:

- Pin 70 chưa khoá điều kiện loại trừ "không thuộc trường hợp mở rộng `**Files:**`", câu "Xét theo thứ tự", phạm vi "Còn
  lại" và "Trong part", cách đánh số, `**TDD:**` và tham số script của cỡ nhỏ; nên AC3.1 mới đạt một phần.
- Cụm "hoặc phải sửa để phía gọi giữ hành vi" không giới hạn phía và repo, nên caller cùng phía bị hỏng biên dịch vừa được
  mở rộng `**Files:**` vừa bị đẩy sang task mới.
- Cỡ nhỏ: task phát sinh thứ hai có thể trùng số với task thứ nhất.
- Chưa nói làm gì khi repo đã có part nhưng không part nào giữ phía cần sửa, hoặc part đó đã `merged`.

Ngoài AC, cần request riêng nếu muốn làm:

- Chỉ một repo phía gọi thì request có thể chỉ có một part, trong khi chế độ điều phối cần ít nhất hai; `finish.md` chỉ mô
  tả merge một repo.
- Part chạy `subagent` giao cả part cho `general-purpose`, nên part frontend vẫn không gọi agent frontend.
- Cỡ nhỏ phạm vi backend có dòng `sửa` vẫn chỉ chạy một task `BE`.
- `design.template.md` và checklist chưa có mục mới; spec sống `workflows` chưa có `R<n>` cho quy tắc này.
- [Unverified] `check-request.mjs` tìm file test từ repo chứa `design.md`, nên test ở repo khác có thể bị W9 hoặc W7.
