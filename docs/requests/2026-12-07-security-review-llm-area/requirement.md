# Requirement: vùng LLM trong workflow-security-review
- Trạng thái: merged 07188e55
## Yêu cầu gốc
Bước 2 của `workflow-security-review` PHẢI có vùng rủi ro LLM trong tập vùng để xác định phạm vi, và bảng ánh xạ của `security-review-areas.md` PHẢI nối vùng đó với mục `6. Ứng dụng gọi LLM`, để review bảo mật của service gọi model kiểm theo OWASP Top 10 for LLM Applications thay vì chỉ có checklist web.
## Bối cảnh
- Follow-up của request `2026-12-07-llm-app-guidance` (đã merge, push 3f3a846c): vùng 6 đã có ở `engineering-quality-gate`, nhưng bảng ánh xạ ghi "không có vùng tương ứng ở workflow" nên workflow không bao giờ chọn vùng này ở Bước 2.
- Bước 3 giao `engineering-quality-auditor` review theo từng vùng đã chọn; auditor nạp mục tương ứng qua bảng ánh xạ, nên Bước 3 không cần đổi.
## Ràng buộc
- `build/claude/plugins/workflows/skills/workflow-security-review/SKILL.md` đang 14945 ký tự, ngân sách context của contract 50-workflows là ≤ 14999: phần thêm vào `WORKFLOW.md` tối đa `calc: 14999 - 14945 = 54` ký tự sau build.
- Không đổi số bước, tên bước, agent hay checkpoint của workflow (pin 06 giữ nguyên).
- Bump version: `workflows` 3.19.0 → 3.20.0, `engineering` 2.18.0 → 2.18.1; refresh `plugins/_versions.lock.json`.
## Tiêu chí chấp nhận
- [ ] **AC1.1** — Given `workflows/security-review/WORKFLOW.md` When đọc Bước 2 Then tập vùng rủi ro có thêm `LLM` (9 vùng) và mọi chữ khác của Bước 2 không đổi; kiểm: `node test/validate.mjs --only llm-app-guidance` có dòng kiểm Bước 2 chứa `logging, LLM}`.
- [ ] **AC1.2** — Given `plugins/engineering/skills/engineering-quality-gate/references/security-review-areas.md` When đọc mục ánh xạ Then câu dẫn nói workflow chia 9 vùng và hàng của mục 6 là `| LLM | 6. Ứng dụng gọi LLM (nạp khi code gọi model) |`, không còn chữ "không có vùng tương ứng ở workflow"; kiểm: cùng lệnh validate như AC1.1.
- [ ] **AC1.3** — Given AC1.1 When chạy `npm run build` rồi `node test/validate.mjs --build --only workflows` Then exit 0, gồm kiểm ngân sách context của `workflow-security-review`.
- [ ] **AC1.4** — Given AC1.1, AC1.2 When chạy `node cli/lib/versions.mjs --lock` rồi `npm test` Then lock khớp build; chỉ còn `P4e AC1.3` đỏ (do `.claude/aip-gate.json` cục bộ, đã chấp nhận ở request trước) và có thể cả `hook-copy-alias-brace AC3.4` (ngưỡng thời gian, phụ thuộc tải máy).
