# Thiết kế: hỏi cấu hình test và review của project khi workflow cần
- Ngày: 2026-12-08
- Trạng thái: merged 3fb27585
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do
`project-knowledge/quality-bar.md` đã có template và `review-package.mjs` đã đọc file này để báo nới kiểm, nhưng không skill hay workflow nào tạo hoặc hỏi để điền file. Hệ quả: workflow tự đoán lệnh ở baseline, `engineering-plan-writing` tự suy lệnh của từng task, và review cố định theo `**Kind:**` mà người dùng không khai được. Thiết kế này thêm một reference dùng chung (dò, hỏi một thẻ, ghi file), mục `## Review` trong template, và các điểm đọc file.

Số liệu đo ngày 2026-12-08: `workflows/feature/WORKFLOW.md` 13.246 ký tự, `workflows/bugfix/WORKFLOW.md` 13.535 ký tự; `SKILL.md` build của `workflow-feature` 14.873 ký tự và `workflow-bugfix` 14.910 ký tự, trần 14.999 (`workflows/R32`).

## Quyết định đã chốt
Nguồn: brief `approved` của cùng thư mục (duyệt của người dùng ở Bước 2 và sau builder check).
- **Hướng A:** reference dùng chung; workflow và `plan-execution` thấy thiếu file thì dò, hỏi một thẻ, ghi file; plan và review đọc từ file. Hướng B, A + `aip init --full`, và C đã loại (xem "Hướng đã cân nhắc").
- **Sàn review:** cấu hình "chỉ review cuối" không bỏ review từng task với task đụng đường dẫn nhạy cảm hoặc task `BE` có `**TDD:** có`. Tắt `engineering-quality-auditor` hay công cụ quét không tính là bỏ review cuối. Review cuối toàn nhánh luôn chạy.
- **Đường nhanh miễn hỏi:** bugfix cỡ nhỏ và việc "rõ và nhỏ → làm thẳng" không hiện thẻ và không ghi file; dùng lệnh dò được và ghi lệnh đó vào evidence. Thẻ chỉ hiện ở luồng đầy đủ.
- **Phạm vi:** nội dung projected backend (`code-be`); `workflow-feature` nhận phạm vi backend, frontend hoặc fullstack. Không đổi schema, không e2e, không FE riêng. Không tách `tasks.md`.
- **Nguồn ưu tiên:** `quality-bar.md` thắng `tech-stack.yml`; khi dò, đọc cả `test:`/`lint:` của `tech-stack.yml`.
- **Báo nới mục Review:** mở rộng `qualityBarLoosening` để báo khi mục `## Review` hạ mức.
- **Version:** bump mọi đơn vị bị sửa (core, engineering, workflows); danh sách cụ thể ở mục "Bản đồ file".

## Quyết định của agent
Mỗi dòng: lựa chọn và lý do ngắn. Người duyệt G1 chốt lại các dòng này khi duyệt design.

1. **Vị trí reference:** `core/skills/plan-execution/references/quality-bar-setup.md`. Lý do: workflow Bước 1 đã gọi `plan-execution` trước mọi việc; `plan-execution` là skill core dùng chung, và các plugin đã phụ thuộc core (`core:principles`); một chỗ duy nhất tránh lặp ở ba workflow. Loại `artifact-templates` (skill đó giữ khuôn, không giữ thủ tục hỏi) và `workflows/*/references/` (lặp hai lần, không dùng cho `plan-writing`).
2. **Vị trí thẻ:** feature hỏi ở Bước 2, gộp vào tin nhắn gom đã có; bugfix hỏi ở Bước 5, gộp vào lượt hỏi xác nhận root cause khi cỡ đã xếp là đủ; `plan-execution` chạy độc lập hỏi trước thẻ "Cách thực thi" khi chưa có file và đã có `plan.md`.
3. **Thẻ tối đa 3 câu:** (Q1) lệnh và ngưỡng đã dò; (Q2) review từng task; (Q3) auditor và công cụ quét. Tin nhắn gom của feature đã có câu và tổng vượt 4 câu một lần gọi công cụ hỏi thì làm theo dòng 16. Không dùng hai lần gọi trong một lượt vì chưa kiểm được môi trường có chấp nhận không.
4. **Người duyệt G3** không nằm trong thẻ; mặc định `người dùng`, người dùng sửa file tay nếu cần người phụ.
5. **Cột `Phạm vi`:** giá trị `be`, `fe`, `toàn project`, hoặc tên khác do người dùng khai. Plan chọn lệnh theo kind: `BE`, `DB`, `CT` lấy `be`; `FE-UI`, `FE-INT`, `E2E` lấy `fe`; mọi kind lấy thêm `toàn project`. Phạm vi lúc dò lấy theo thư mục chứa file build; không chắc thì `toàn project`.
6. **Giá trị mặc định của mục Review** là hành vi hiện tại: `theo cỡ`, `bật`, `tắt`, `người dùng`. Bản cũ không có mục Review được so với mặc định khi báo nới, nên thêm mục không tự báo nới.
7. **Bỏ qua phần hỏi:** file không có dòng placeholder; dòng không dò được bị bỏ khỏi file; plan ghi `[giả định]` cạnh lệnh đó. Mục Review vẫn được ghi với giá trị mặc định (không phải placeholder).
8. **Thu hẹp phạm vi lệnh** (từ `toàn project` sang khác, hoặc đổi sang phạm vi khác) được báo `đổi phạm vi, cần xét`. Đổi về `toàn project` không báo. Lý do: thu hẹp làm task bỏ qua một lệnh, tức là nới kiểm.
9. **Công cụ quét:** lệnh chạy công cụ nằm ở `## Lệnh kiểm` với `Phạm vi` `toàn project`. Review cuối chạy lệnh đó. Nếu mục Review khai tên công cụ mà không có lệnh tương ứng, reviewer ghi vào `remaining_risks` và không tự đoán lệnh.
10. **Sàn không nằm trong bảng:** bảng chỉ chọn cấu hình; sàn viết trong `quality-bar-setup.md` và `task-loop.md`. `qualityBarLoosening` không kiểm sàn.
11. **Pin test:** file mới `test/content/61-quality-bar-setup.pin.mjs` (kiểm nội dung reference và template), và mở rộng `test/content/46-quality-bar.pin.mjs` (kiểm `qualityBarLoosening`). Số 61 còn trống [giả định].
12. **Version:** `core` 1.40.1 → 1.41.0; `engineering` 2.18.1 → 2.19.0; `workflows` 3.21.1 → 3.22.0. Bump minor vì thêm nội dung, không đổi hành vi có sẵn khi file chưa có. Thực tế: master tiến lên `core` 1.42.0 trước Task 5, nên nhánh merge master rồi bump `core` thành 1.43.0, sau lần sửa của review cuối là 1.43.1, sau bản sửa của tự rà soát là 1.43.2 (dòng 24).
13. **Không ADR, không W rule mới trong `check-request.mjs`:** thay đổi nằm trong một reference và một template; không thêm cảnh báo mới để tránh mở rộng phạm vi.
14. **Không dò được lệnh nào (builder check):** không ghi file. Nếu chỉ ghi mục Review, các lần sau sẽ coi là "đã có file" và không bao giờ dò hay hỏi lại lệnh. Lần sau vẫn dò và hỏi.
15. **Ngân sách ký tự `WORKFLOW.md` (builder check):** plan đo bằng build trước và sau, và chỉ cắt câu mà không pin hay contract nào kiểm. Grep `test/` trước khi cắt, rồi ghi câu bị cắt vào plan. Vượt trần thì chuyển chữ sang reference của workflow, không cắt nghĩa.
16. **Giới hạn 4 câu một lần gọi công cụ hỏi (builder check):** giới hạn này là `maxItems: 4` của `AskUserQuestion`. Q1 luôn có mặt. Không đủ chỗ cho cả Q2 và Q3 thì gộp hai câu thành một câu "Review: giữ mặc định". Vẫn không đủ chỗ thì Q2 và Q3 thành quyết định của agent và được nêu ở checkpoint.
17. **So khớp giá trị Review (builder check):** trước khi so, chuẩn hoá giá trị: bỏ khoảng trắng hai đầu, chuyển chữ thường, gộp khoảng trắng liền nhau, tách danh sách người duyệt theo dấu phẩy. Ngoài tập đóng sau khi chuẩn hoá thì báo `cần xét`.
18. **Nối tên công cụ quét với lệnh (builder check):** dùng dòng `## Lệnh kiểm` mà lệnh chứa tên công cụ (so không phân biệt hoa thường). Không có dòng nào khớp thì ghi `remaining_risks` "chưa quét"; nhiều dòng khớp thì chạy tất cả. Không coi lint hay build là lệnh quét.
19. **Phạm vi với monorepo (builder check):** `Phạm vi` là tên tự do (`be`, `fe`, tên module). Plan chọn dòng có `Phạm vi` trùng thư mục gốc trong `**Files:**` của task hoặc trùng kind (dòng 5), cộng mọi dòng `toàn project`. Không chọn được dòng nào thì dùng các dòng `toàn project`. Dò không chắc thì ghi `toàn project` (thu hẹp sau mới bị báo nới).

### Quyết định lúc thực thi
Chép từ các dòng `Ruling:` của ledger (ledger nằm trong `.aip/`, không vào nhánh).

20. **Sàn ở inline và part subagent:** hai chế độ này vốn bỏ review từng task ở mọi cỡ; sàn ở đó nghĩa là review cuối đọc kỹ diff các task thuộc sàn, không thêm lượt review từng task.
21. **`chỉ cuối` không có ngoại lệ file ngoài `**Files:**`:** đối chiếu sau commit vẫn nâng task có file ngoài `**Files:**`, khớp `task-size.md`.
22. **Dạng trỏ trong thân `WORKFLOW.md`:** viết `` `quality-bar-setup.md` (`plan-execution`) `` thay cho `references/quality-bar-setup.md`, vì `test/contract/50-workflows.contract.mjs` bắt mọi `references/<x>.md` trong thân workflow là file cục bộ của workflow đó. `small.md` và `plan-structure.md` giữ dạng đầy đủ. Bước 7 của feature trỏ `references/error-matrix.md` thay cho pointer cũ sai nguồn.
23. **Thời điểm commit `docs(quality-bar)`:** commit ngay khi đã ở `feature/<slug>` (feature: đầu Bước 3, như `ui-inventory`), trước mọi commit khác của nhánh. `plan-execution` chỉ hỏi thẻ khi chạy độc lập ngoài workflow; phiên part và subagent part không hỏi.
24. **Version thực tế:** người dùng chọn merge master vào nhánh trước khi bump; `core` 1.43.2, `engineering` 2.19.0, `workflows` 3.22.0. Ở G3 người dùng chọn sửa AC8.1 thành `1.43.2`.
25. **Header `sources` của template:** bỏ nguồn request này để khớp mục lục của `artifact-templates/SKILL.md` (contract 35); sửa `SKILL.md` đó sẽ ra ngoài danh sách file của AC8.6.
26. **So `## Lệnh kiểm` theo cặp (lệnh, Phạm vi):** một lệnh được khai ở nhiều `Phạm vi`; so theo tên lệnh thôi sẽ báo sai khi hai dòng cùng tên.
27. **Giá trị Review cũ không hợp lệ:** so với mức của giá trị mặc định, như khoá thiếu (lượt quét của tự rà soát tìm thấy ca chuyển sang `chỉ cuối` không bị báo; sửa ở 1eb8539f, test 459121b9).

## Hướng đã cân nhắc
Từ brief (đã duyệt):
- **A. Hỏi khi cần (chọn):** reference dùng chung, dò và hỏi một thẻ khi thiếu file, plan và review đọc từ file. Đánh đổi: sửa nhiều skill; project đã init từ trước cũng được hỏi; chạy được ở mọi provider.
- **B. Chỉ hỏi ở `aip init` (loại):** CLI zero-dep không có LLM nên chỉ dò bằng heuristic; project đã init, hoặc người dùng Codex/Cursor không chạy init, không bao giờ được hỏi.
- **A + bước tuỳ chọn ở `aip init --full` (loại lần này):** thêm việc ở CLI và wizard trong khi A đã phủ lúc cần; có thể làm sau.
- **C. Hỏi theo từng request trong `design.md` (loại):** hỏi lặp ở mỗi request; không có nguồn chung cho cả project.

Từ thiết kế này:
- **Định dạng Review bằng khối YAML trong code block (loại):** cần parser mới; bảng `| Khoá | Giá trị |` dùng lại `tableRows` đã có trong `review-package.mjs`, và người dùng đọc, sửa bằng tay được.
- **Đặt reference ở `artifact-templates` (loại):** skill đó giữ khuôn; thủ tục hỏi thuộc `plan-execution` (đã sở hữu `ask-user.md`).
- **Cột Review dạng số mức (loại):** khó đọc; mức được suy ra từ tập giá trị đóng (mục "Định dạng mục Review").

## Thiết kế

### A. Reference dùng chung `core/skills/plan-execution/references/quality-bar-setup.md`
Heading H2 cố định (pin test kiểm đúng tên):

- `## Mục lục` (file dự kiến hơn 100 dòng; `test/contract/81-references` yêu cầu).
- `## Khi nào kiểm file`: kiểm `project-knowledge/quality-bar.md` ở gốc repo. Có file → đọc, không hỏi. File có nhưng thiếu `## Lệnh kiểm` → ghi vào evidence, dùng dò, không ghi đè file. Câu "Đã có file thì không hỏi" nằm ở đây.
- `## Dò lệnh và ngưỡng`: thứ tự nguồn:
  1. `project-knowledge/quality-bar.md` (thắng mọi nguồn);
  2. `project-knowledge/tech-stack.yml`, mục `tooling` (`test`, `lint`, `build`); giá trị dạng `<...>` không coi là lệnh;
  3. file CI: `.github/workflows/*.yml`, `.gitlab-ci.yml`, `Jenkinsfile` (bước chạy test, lint, build thật);
  4. file build: `package.json` (`scripts`), `pom.xml`, `build.gradle` / `build.gradle.kts`, `pyproject.toml`, `Makefile`.
  Ngưỡng chỉ lấy từ cấu hình có sẵn: `coverageThreshold` (jest), `check-coverage` (nyc), `fail_under` (coverage.py), `minimum` (jacoco), tham số tối đa cảnh báo của lint. Không tự đặt số. Hai nguồn khác nhau cho cùng một lệnh thì đưa cả hai vào thẻ Q1 để người dùng chọn.
- `## Hỏi một thẻ`: tối đa 3 câu, theo `references/ask-user.md` (cùng skill); khuyến nghị đứng đầu, kèm "(Recommended)"; có "Other". Câu mở của feature viết trong cùng tin nhắn gom: "cùng tin nhắn gom". Quy tắc tổng câu ở mục Quyết định của agent, dòng 3.
- `## Ghi file và commit`: copy khung từ `quality-bar.template.md` (bỏ khối comment đầu), chỉ ghi dòng dò được hoặc đã được trả lời; "không ghi dòng placeholder"; tạo `project-knowledge/` nếu thiếu. Commit: qua `git-workflow`, một commit riêng `docs(quality-bar)` ngay khi đã ở `feature/<slug>`, trước mọi commit khác của nhánh (G1 chốt; thời điểm ở dòng 23). Nhánh protected: dừng trước commit và báo người dùng; file vẫn ở cây làm việc.
- `## Bỏ qua phần hỏi và đường nhanh`: bỏ qua thì ghi file với giá trị dò được và mục Review mặc định; dòng thiếu thì plan ghi `[giả định]`. Đường nhanh: feature "rõ và nhỏ", bugfix cỡ nhỏ, và mọi subagent không hiện thẻ và không ghi file; lệnh dò được ghi vào evidence. Subagent không hỏi.
- `## Ai đọc file`: bảng điểm đọc (xem mục D).

Ngoài các H2 trên, reference không chép thân hàm và không có số ngưỡng mặc định.

### B. Template `core/skills/artifact-templates/references/quality-bar.template.md`
- Header `## Lệnh kiểm` thêm cột `Phạm vi` ở cuối: `| Lệnh | Ngưỡng | Owner | Phạm vi |`. Cột mới nằm sau các cột cũ để `tableRows` (đọc theo vị trí ô) không đổi cách lấy khoá và ngưỡng.
- Thêm `## Review` ở cuối file, sau `## Ngoại lệ`.
- Khối comment đầu cập nhật `sources` thêm thư mục request này. Dòng "aip init --full không chép file này" giữ nguyên.

Ví dụ file đã điền (minh hoạ, không phải template):

```
## Lệnh kiểm
| Lệnh | Ngưỡng | Owner | Phạm vi |
|---|---|---|---|
| `npm test` | exit 0 | team-be | be |
| `npm run lint` | exit 0 | team-be | toàn project |

## Review
| Khoá | Giá trị |
|---|---|
| Review từng task | theo cỡ |
| Auditor ở review cuối | bật |
| Công cụ quét ở review cuối | tắt |
| Người duyệt diff G3 | người dùng |
```

### C. Định dạng mục Review (máy đọc được)
Bốn khoá, tên khoá cố định (cột 1), giá trị thuộc tập đóng (cột 2). Mức để biết hạ hay nâng, từ thấp đến cao:

| Khoá | Giá trị hợp lệ (thấp → cao) | Mặc định |
|---|---|---|
| Review từng task | `chỉ cuối` → `theo cỡ` → `mọi task` | `theo cỡ` |
| Auditor ở review cuối | `tắt` → `bật` | `bật` |
| Công cụ quét ở review cuối | `tắt` → tên công cụ (bất kỳ, không rỗng) | `tắt` |
| Người duyệt diff G3 | phải bắt đầu bằng `người dùng`; thêm người sau dấu phẩy là nâng; bỏ `người dùng` là hạ (không có mức) | `người dùng` |

Quy tắc so với bản trước (dùng cho `qualityBarLoosening`, mục E):
- Khoá thiếu trong bản cũ (hoặc cả mục thiếu) → lấy mặc định của bảng trên.
- Khoá thiếu trong bản mới → lấy mặc định.
- Giá trị ngoài tập đóng → báo `cần xét` (không đoán mức).
- Giảm mức → báo nới. Tăng mức hoặc giữ nguyên → không báo.

### D. Điểm đọc file theo luồng

| Điểm đọc | Đọc file | Hỏi thẻ | Ghi file | Ghi chú |
|---|---|---|---|---|
| `workflow-feature` Bước 1 (baseline) | Có: dùng; thiếu: dò | Không | Không | Ghi lệnh dò vào evidence; chạy baseline trước |
| `workflow-feature` Bước 2 | Có: bỏ qua thẻ | Có, khi luồng đầy đủ và thiếu file, trong tin nhắn gom | Sau trả lời, trước Bước 3 | "Rõ và nhỏ" không hỏi, không ghi |
| `workflow-bugfix` Bước 1 (baseline) | Có: dùng; thiếu: dò | Không | Không | Như feature |
| `workflow-bugfix` Bước 5 | Như trên | Có, khi cỡ đủ và thiếu file, trong lượt hỏi root cause | Sau xác nhận, trước mốc Bước 6 | Cỡ nhỏ: không hỏi, không ghi |
| `plan-execution` chạy độc lập | Có: dùng; thiếu: dò | Có, khi đã có `plan.md` và thiếu file, trước thẻ Cách thực thi | Sau trả lời | Không chạy trong workflow |
| `engineering-plan-writing` | Chỉ đọc | Không | Không | Thiếu file: dò, ghi `[giả định]` vào step |
| Subagent (implementer, reviewer, fixer) | Không | Không | Không | Dùng lệnh đã có trong plan và brief |

### E. Thay đổi `review-package.mjs`
- Giữ hàm `qualityBarLoosening(oldText, newText)` và cách đọc bảng theo vị trí ô.
- Thêm đọc `## Review` qua `tableRows` đã có (ô 0 là khoá, ô 1 là giá trị) và áp quy tắc mục C.
- Phạm vi lệnh: lấy ô thứ tư của bảng `## Lệnh kiểm`; thiếu thì coi là `toàn project`.
- Dòng báo mới, thêm vào sau các dòng hiện có, cùng dạng `- project-knowledge/quality-bar.md: <nội dung>`:
  - `hạ mục Review <khoá>: <cũ> → <mới>`
  - `giá trị Review không hợp lệ, cần xét <khoá>: <mới>`
  - `bỏ người dùng khỏi Người duyệt diff G3, cần xét: <cũ> → <mới>`
  - `đổi phạm vi, cần xét <lệnh>: <cũ> → <mới>` (chỉ khi rời `toàn project` hoặc đổi sang phạm vi khác)
- Các dòng cũ (lệnh bị bỏ, ngưỡng nới, ngoại lệ, đổi tên/dời file) giữ nguyên nội dung.

### F. Thay đổi trong `plan-execution` và `engineering-plan-writing`
- `task-loop.md`, mục "Cỡ task và review từng task": cấu hình `mọi task` coi mọi task như cỡ Lớn; `chỉ cuối` chỉ giữ sàn; `theo cỡ` là hành vi hiện tại. Sàn áp dụng ở mọi cấu hình.
- `task-loop.md`, mục "Review cuối": auditor chạy theo `Auditor ở review cuối`; công cụ quét chạy bằng lệnh trong `## Lệnh kiểm` có `Phạm vi` `toàn project`; review cuối toàn nhánh luôn chạy.
- `finish.md`, bước 4 (full suite): chạy các lệnh có `Phạm vi` trùng component bị chạm hoặc `toàn project`; file không có thì dùng dò và ghi evidence. Thẻ G3 liệt kê người duyệt phụ (nếu có) cạnh người dùng; không đổi quyền duyệt.
- `inline.md` và chế độ part subagent: cùng quy tắc auditor và sàn; không hỏi.
- `SKILL.md` của `plan-execution`: một dòng trỏ `references/quality-bar-setup.md` và mục Review.
- `engineering-plan-writing/references/plan-structure.md`, mục "Độ mịn step" và "Kind và chuỗi agent": Test step ghi lệnh lấy từ file theo `Phạm vi` (quy tắc ở mục "Quyết định của agent", dòng 5 và 19); thiếu file thì dùng dò và ghi `[giả định]`.

### G. Thay đổi trong workflow
- `workflows/feature/WORKFLOW.md`, Bước 1: "đọc `project-knowledge/quality-bar.md`; thiếu thì dò theo skill `plan-execution`, `references/quality-bar-setup.md`, không hỏi". Bước 2: thêm "luồng đầy đủ và thiếu file → thẻ quality-bar cùng tin nhắn gom". Mỗi câu cắt thêm ở chỗ khác để giữ dưới trần.
- `workflows/bugfix/WORKFLOW.md`, Bước 1: như feature. Bước 5: cỡ đủ và thiếu file → thẻ cùng lượt hỏi root cause.
- `workflows/bugfix/references/small.md`: một dòng "cỡ nhỏ: không hỏi và không ghi `project-knowledge/quality-bar.md`".
- Ngân sách ký tự: headroom 126 (feature) và 89 (bugfix). Mỗi thay đổi `WORKFLOW.md` phải ngắn; chi tiết vào reference. Đo lại sau build.

### H. Bản đồ file sẽ sửa

| File | Thay đổi | Đơn vị version |
|---|---|---|
| `core/skills/plan-execution/references/quality-bar-setup.md` | Mới (kèm `## Mục lục`) | core |
| `core/skills/plan-execution/SKILL.md` | Một dòng trỏ reference; mục Review | core |
| `core/skills/plan-execution/references/task-loop.md` | Cỡ và review theo cấu hình; sàn; auditor; công cụ quét | core |
| `core/skills/plan-execution/references/finish.md` | Full suite lấy lệnh từ file; thẻ G3 hiện người duyệt phụ | core |
| `core/skills/plan-execution/references/inline.md` | Auditor theo cấu hình | core |
| `core/skills/plan-execution/scripts/review-package.mjs` | `qualityBarLoosening` (mục E) | core |
| `core/skills/artifact-templates/references/quality-bar.template.md` | Cột `Phạm vi`; mục `## Review` | core |
| `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` | Chọn lệnh theo `Phạm vi`; chỉ đọc file | engineering |
| `workflows/feature/WORKFLOW.md` | Bước 1, 2 | workflows |
| `workflows/bugfix/WORKFLOW.md` | Bước 1, 5 | workflows |
| `workflows/bugfix/references/small.md` | Đường nhanh | workflows |
| `core/.manifest.json` | 1.40.1 → 1.41.0 | — |
| `plugins/engineering/.manifest.json` | 2.18.1 → 2.19.0 | — |
| `workflows/.manifest.json` | 3.21.1 → 3.22.0 | — |
| `plugins/_versions.lock.json` | Lock sau build | — |
| `test/content/46-quality-bar.pin.mjs` | Ca Review và Phạm vi | — |
| `test/content/61-quality-bar-setup.pin.mjs` | Mới: kiểm nội dung reference và template | — |
| `docs/specs/workflows/spec.md`, `docs/specs/artifact-templates/spec.md` | Ở bước gộp (`finish.md`), không làm trong request này | — |

Thứ tự lệnh khi thực thi (ghi vào plan): `npm run build` → `node cli/lib/versions.mjs --lock` → `node test/validate.mjs --build --only versions` → `npm test`.

## Ảnh hưởng spec
- workflows: đổi R7, đổi R20, thêm R33
- artifact-templates: thêm R22

Ý nghĩa: R7 (các bước `workflow-feature`, gồm Bước 1–2 nhận cấu hình quality-bar; [giả định] kiểm lại khi gộp); R20 (`qualityBarLoosening` báo mục Review và phạm vi); R33 (thẻ quality-bar: dò, một thẻ, đường nhanh, không hỏi khi đã có file hoặc ở subagent); R22 (template `quality-bar` có cột `Phạm vi` và mục `## Review`).

Spec sống được cập nhật ở bước gộp, theo `finish.md` và `docs-conventions.md`.

## Ngoài phạm vi và anti-goal
- Ngoài phạm vi: hỏi ở `aip init` hoặc wizard; `testCommands` của `aip-gate.json`; model reviewer; số vòng sửa; mục kiểm riêng của từng request; FE riêng; e2e; schema.
- Anti-goal: hỏi lại khi đã có file; đặt ngưỡng coverage số mặc định; cấu hình review hạ G1, G2, G3 hoặc bỏ review cuối; thêm chữ vào `description` làm rank-1 tụt dưới khoá.

## Ràng buộc
- Trần 14.999 ký tự cho `SKILL.md` build của `workflow-feature` và `workflow-bugfix`.
- `description` của mọi skill và workflow không đổi. `test/routing/rank1.lock.json` không đổi.
- Reference mới dài hơn 100 dòng có `## Mục lục` khớp các H2 (`test/contract/81-references`).
- Chỉ sửa nội dung projected và `review-package.mjs`; không đổi CLI, hook, adapter, `evals/`.
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF.

## Để builder quyết
- Cách trình bày khối câu hỏi trong tin nhắn (số dòng, dấu gạch đầu dòng), miễn đủ 3 câu và khuyến nghị đứng đầu.
- Cách tách hàm nội bộ trong `review-package.mjs` (miễn `qualityBarLoosening` giữ tên và cách gọi).
- Nội dung chính xác của chú thích và câu dẫn trong `quality-bar-setup.md`, miễn các cụm có tên trong AC giữ nguyên.
- Thứ tự file trong bảng mục D và các ví dụ.

## Kiểm thử
Từng AC và tầng kiểm:

| AC | Tầng | Lệnh hoặc cách kiểm |
|---|---|---|
| AC1.x, AC2.x, AC3.x, AC5.x, AC6.x | Pin nội dung (`61`) | `node test/validate.mjs --only quality-bar-setup`; grep trong AC |
| AC4.x | Pin nội dung (`61`, `46`) | grep trong AC |
| AC7.x | Unit `qualityBarLoosening` (`46`, có ca git thật) | `node test/validate.mjs --only quality-bar` |
| AC8.1, AC8.2 | Build và version | `npm run build`; `node cli/lib/versions.mjs --lock`; `node test/validate.mjs --build --only versions` |
| AC8.3 | Ngân sách ký tự | `node -e` trên `build/claude/plugins/workflows/skills/*/SKILL.md` |
| AC8.4 | Routing | `node scripts/routing-score.mjs`; `git diff` của lock và `description` |
| AC8.5 | Full suite | `npm test` ở worktree; `npm test` trên clone sạch (xem dưới) |
| AC8.6 | Phạm vi file | `git diff master --name-only` |
| S1–S4 | Trial kiểm tay | Chạy workflow trên project thử; ghi kết quả vào ledger; `not_run` nếu chưa chạy |

Kiểm full suite (lựa chọn của người dùng): chạy `npm test` cả ở worktree và trên clone sạch. Clone sạch: commit nhánh trước, rồi clone nhánh đó ra thư mục tạm không có `.claude/aip-gate.json`, chạy `npm test` ở đó. Clone sạch phải không có ca đỏ. Worktree có thể đỏ đúng ca `P4e AC1.3` do file cục bộ `.claude/aip-gate.json` (đã biết ở baseline).

Kiểm spec: `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-08-project-quality-bar-setup/` sau khi ghi tài liệu; không có W mới.

S4 (đề xuất thêm vào trial): task đụng đường dẫn nhạy cảm dưới cấu hình `chỉ cuối` vẫn có review từng task.

## Rủi ro và câu hỏi mở
- **Trần ký tự workflow (đã biết):** headroom 126 (feature) và 89 (bugfix). Vượt trần làm contract `test/contract/50-workflows.contract.mjs` đỏ. Giảm: đưa chi tiết vào reference; đo lại sau build.
- **Thẻ làm workflow dài hơn ở lần đầu (đã biết, từ brief):** giảm bằng tối đa 3 câu, cùng một tin nhắn, có "Bỏ qua phần hỏi".
- **Sàn có thể không được tuân theo (đã biết):** pin test chỉ kiểm văn bản. [Inference] theo quan sát chung, agent có thể bỏ qua một quy tắc có trong văn bản; kiểm bằng S4.
- **Đã chốt ở G1: hướng (b), commit riêng `docs(quality-bar)` làm commit đầu của nhánh.** Bối cảnh câu hỏi: Với `workflow-feature`, commit đầu có thể là commit của task 1. Khi đó file quality-bar nằm ngoài `**Files:**` của task 1, và `task-size.md` sẽ coi đổi ngoài danh sách là lý do nâng cỡ. Hai hướng: (a) giữ theo chữ brief, plan khai file ở task đầu; (b) commit riêng `docs(quality-bar)` làm commit đầu của nhánh. Người dùng chọn (b), lệch nhẹ khỏi chữ "cùng commit đầu" của brief.
- **[giả định] Dò lệnh đúng:** thẻ xác nhận là chốt cuối; người dùng sửa trước khi file được ghi.
- **[giả định] Ngưỡng coverage có sẵn trong cấu hình:** không có thì để trống, không đặt số.
- **[giả định] Người duyệt G3 phụ chỉ được ghi nhận:** không chặn merge; người dùng chấp nhận.
- **[giả định] Số 61 còn trống** cho pin mới; kiểm khi lập plan.
- **Mục R7 của spec `workflows`** đã đối chiếu khi gộp: R7 mô tả vòng task của feature; phần quality-bar nằm ở R33.
- **Thu hẹp phạm vi lệnh** được báo nhưng không chặn; người duyệt quyết.
- **Trial S1–S4** chưa chạy; kết quả hành vi trong hội thoại chưa có bằng chứng. [Unverified]

## Minor còn mở
- `quality-bar-setup.md` nêu khoá ngưỡng ngoài repo không nguồn, dòng lint không nêu khoá (F5); nhãn khuyến nghị và câu gộp Review lệch `ask-user.md` (F6) — task 2 (đã sửa ffe64dbb)
- Quyết định 3 lệch quyết định 16; `requirement.md`/`design.md` còn chữ "cần người duyệt chốt" — task 2 (đã sửa ở bước gộp)
- `finish.md` bước 4 dò khi không dòng nào khớp `Phạm vi` và chưa nêu cách ánh xạ component sang `Phạm vi` (F5); pin 61 không bắt câu phạm vi inline/part (F7) — task 3 (đã sửa ffe64dbb)
- `task-loop.md` bullet `chỉ cuối` "chỉ sàn là Lớn" đọc lệch với đối chiếu sau commit vẫn nâng task Nhỏ có file ngoài `**Files:**` — task 3 (đã sửa ffe64dbb)

## Minor đã phân loại (2026-12-08)
- `test/content/46-quality-bar.pin.mjs` thiếu ca `tắt` → `sonar` (không báo) và `be` → `fe` (báo đổi phạm vi) — task 1 — bỏ: bổ sung độ phủ
- Bước 1 của hai `WORKFLOW.md` chỉ ghi "không hỏi", chưa ghi "không ghi" (bugfix còn 7 ký tự dưới trần) (T4-F4); pin AC1.2 đếm trên toàn `small.md` (T4-F5) — task 4 — bỏ: bugfix còn 7 ký tự dưới trần ngân sách
- `qualityBarLoosening` chỉ so ngưỡng với dòng đầu khi một lệnh tách thành nhiều `Phạm vi` (`review-package.mjs:116-118`); vẫn có dòng "đổi phạm vi, cần xét" — review cuối — gộp follow-up F5 (quality-bar: `qualityBarLoosening` nhiều `Phạm vi`, mục FR/A-F hoãn)
- Nghi ngờ của tự rà soát (chưa tái hiện): không dò được lệnh nào thì không ghi file nên câu trả lời Q2/Q3 bị mất (theo quyết định 14); reviewer cuối chạy lệnh quét lấy từ cột `Lệnh` của file trong repo mà không có kiểm duyệt riêng — review cuối — gộp follow-up F5 (quality-bar: `qualityBarLoosening` nhiều `Phạm vi`, mục FR/A-F hoãn)
- Review cuối hoãn: FR-4 (chuẩn hoá thiếu NFC, khoá Review lạ), FR-6, FR-7, auditor A-F2, A-F3, A-F5..A-F7 (chi tiết ở `final-review-1.md` của workspace) — review cuối — gộp follow-up F5 (quality-bar: `qualityBarLoosening` nhiều `Phạm vi`, mục FR/A-F hoãn)
