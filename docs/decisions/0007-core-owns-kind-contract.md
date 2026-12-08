# ADR-0007: Core giữ hợp đồng Kind và chuỗi agent, plugin engineering không còn là nguồn hợp đồng

- Trạng thái: Accepted
- Ngày: 2026-12-08
- Người quyết định: chủ repo (chốt Status sau khi duyệt design của request `2026-12-08-engineering-standardize`)

## Bối cảnh và vấn đề

`core/skills/plan-execution/SKILL.md` (dòng 21 đến 22) đọc bảng "Kind và chuỗi agent" từ `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` và "không lặp lại ở đây". Gói npm chỉ ship `core` (`pack.config.json` `shipPlugins: []`), còn plugin engineering tự gọi là tuỳ chọn. [Inference] Người cài chỉ core chạy `plan-execution` không đọc được bảng Kind; chưa kiểm trên bản cài npm thật. Cần quyết bảng này thuộc bên nào mà không đổi id skill và không đổi hash baseline.

Nguồn: [`research/assessment.md`](../requests/2026-12-08-engineering-standardize/research/assessment.md) mục H3 và P4. Request: [design.md](../requests/2026-12-08-engineering-standardize/design.md).

## Yếu tố quyết định

- `core` không được phụ thuộc cứng vào plugin tuỳ chọn cho hợp đồng mà nó thi hành.
- Không đổi id skill (gãy slash command, routing test, eval, `requires` của workflow).
- Không sửa `core/agents/AGENTS.template.md` (đổi hash baseline, mọi project nhận nhắc `aip init`).
- Một nguồn duy nhất cho bảng Kind, tránh hai bản lệch nhau.
- Chi phí thấp, kiểm được bằng test hiện có.

## Các phương án

- A. Chuyển bảng sang reference của `core/skills/plan-execution`; `plan-writing` trỏ sang core.
- B. Chép bảng ở hai nơi (core và engineering) kèm test đồng bộ.
- C. Ship engineering trong gói npm (`shipPlugins`).
- D. Chuyển cả skill `plan-writing` (và spec-writing, tdd, debugging) sang core.

## Kết quả quyết định

Chọn phương án A, vì core là bên thực thi chuỗi agent theo `**Kind:**` nên giữ hợp đồng này, bảng có một nguồn, và A không đổi id skill hay hash baseline.

### Hệ quả

- Tốt, vì `plan-execution` đọc đúng bảng Kind khi chỉ cài core; ranh giới core / engineering khớp với chữ "tuỳ chọn".
- Tốt, vì `plan-writing` chỉ trỏ sang core, không có hai bản bảng để lệch nhau.
- Xấu, vì `plan-writing` (engineering) giờ phụ thuộc core cho bảng Kind; chấp nhận được vì mọi plugin đã phụ thuộc core.
- Xấu, vì vài chỗ core vẫn nhắc tên skill engineering (`AGENTS.template.md` (mục "Docs location and format"), `brainstorming`, `using-aip`); chỗ sửa được thêm "khi đã cài", riêng `AGENTS.template.md` giữ nguyên theo ràng buộc hash.
- Xấu, vì người đã cài cần `aip update` để nhận bản mới (cache theo version).

### Xác nhận

Pin test so 8 dòng Kind của `kinds.md` với bản trước; `grep` `plan-execution/SKILL.md` trỏ `references/kinds.md`; `git diff` không chứa `AGENTS.template.md`; `npm test` không ca đỏ mới (chi tiết ở AC4.1 đến AC4.7 của `requirement.md`).

## Ưu nhược từng phương án

### A. Chuyển bảng sang core

- Tốt, vì một nguồn, đúng chủ sở hữu, không đổi id, không đổi hash baseline.
- Trung tính, vì cần bump `core` và `workflows` (một file workflow đổi).
- Xấu, vì thêm một phụ thuộc engineering → core cho bảng Kind.

### B. Chép bảng hai nơi kèm test đồng bộ

- Tốt, vì mỗi plugin tự đủ nội dung.
- Xấu, vì hai bản phải giữ đồng bộ bằng test, đổi một nơi mà quên nơi kia làm test đỏ.
- Xấu, vì không giải quyết việc core vẫn coi engineering là nguồn khi đổi quy ước.

### C. Ship engineering trong npm

- Tốt, vì `plan-execution` luôn có bảng.
- Xấu, vì đổi chính sách "npm chỉ ship core" của `pack-guard`; kéo theo cả plugin 15 skill vào gói; chữ "tuỳ chọn" không còn đúng.

### D. Chuyển skill sang core

- Tốt, vì xoá phụ thuộc tận gốc.
- Xấu, vì đổi id (`core:` thay `engineering:`), gãy slash command, `test/routing/<id>.json`, `evals/engineering/*`, `requires` của workflow, và buộc sửa `AGENTS.template.md` (hash baseline).
- Xấu, vì chi phí lớn hơn nhiều so với lợi ích ở thời điểm này.

## Thông tin thêm

Xem lại khi engineering được ship trong npm hoặc khi bảng Kind đổi (thêm kind mới). Spec liên quan: `workflows/R35`.
