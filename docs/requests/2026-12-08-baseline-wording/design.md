# Thiết kế: Sửa lời baseline để theo được (rule 8 và template CLAUDE.md)
- Ngày: 2026-12-08
- Trạng thái: merged 0373fe83
- Requirement: không có (AC nằm trong file này, cỡ thay đổi nhỏ có design)

## Vấn đề và lý do

Báo cáo đo tuân thủ rule của 24 project dùng aip (`.aip/runs/project-rules-audit/report.md`, mục 3.1, 3.5, 4, 5) cho thấy hai chỗ lời rule làm agent khó theo:

1. **Rule 8 của baseline.** Rule "một lệnh Bash" nạp rồi vẫn bị vi phạm 29–34% [Đo]. 62–91% lệnh có `&&` là dạng `cd X && …` [Đo]; rule chỉ cấm `&&` mà không nói cách đổi thư mục thay thế, nên agent vẫn `cd` rồi nối. Nguyên nhân C5(b) của báo cáo, nhắm bằng đề xuất 2.
2. **Rule "đọc principles trước mọi việc".** Skill `principles` chỉ được gọi 1/13 phiên áp dụng, trong khi rule gắn thời điểm hành động ("khi commit … gọi `git-workflow`") được theo 25/25 (be-saga) và 113/116 (content-automation) [Đo, mẫu nhỏ]. Nhắm bằng đề xuất 3.

Phần commit không gọi `git-workflow` ở phía `plan-execution` do phiên khác làm; request này không đụng `core/skills/plan-execution/`, `core/skills/git-workflow/` hay `.claude/skills/aip-evolve/`.

### Ba điểm lệch giữa yêu cầu giao và repo hiện tại (đã kiểm)

- **L1 — Template không còn mục "Đọc trước khi làm".** `templates/init/CLAUDE.md` và `templates/init-minimal/CLAUDE.md` đã bị rút gọn ở commit `6e229064` (2026-12-05) và không còn mục đó; mục này chỉ còn trong `CLAUDE.md` của vài project đích (be-saga, content-automation, dashboard-web), do lần `aip init` cũ sinh ra. Thứ tương đương còn lại ở template là dòng đầu mục `## Skill`: `Nguyên tắc nền: skill principles (core:principles). Commit, push, branch, PR: skill git-workflow (core:git-workflow).` Dòng này không gắn thời điểm hành động. Request này sửa dòng đó, không "bỏ một mục".
- **L2 — Rule 8 hiện tại không có chữ "long".** Chữ "long" trong báo cáo (C5a) nằm ở `AGENTS.md` của be-documents, bản baseline cũ ("No **long** `&&` chains"), không phải template hiện tại ("No `&&` chains"). Template hiện tại còn ba chữ "long" không liên quan rule 8: `Long / ambiguous tasks` (dòng 36), `long-term memory` (dòng 114), `long sessions` (dòng 134). Điều kiện xong "chữ long không còn trong baseline sinh ra" đọc nguyên văn thì đòi viết lại ba chỗ đó, trái với "sửa bề mặt tối thiểu". Xem Q1.
- **L3 — Ngân sách độ dài gần hết.** Baseline hiện 10.998 / 11.000 ký tự (dư 2) và 150 / 165 dòng; tổ hợp với `templates/init/CLAUDE.md` là 12.485 / 12.500 ký tự (dư 15). Rule 8 mới phải không dài hơn rule cũ quá 2 ký tự; không nới ngưỡng (theo yêu cầu "giữ trong ngưỡng test đang kiểm").

## Quyết định đã chốt

- Chỉ sửa chữ trong năm file nguồn (hai file baseline giống hệt nhau, hai template CLAUDE.md, một contract test) cộng spec sống, manifest và lock; không đổi hook, script hay logic CLI.
- Không chạy `aip init` ở project khác, không sửa file ngoài repo này (yêu cầu giao). Việc đồng bộ 22 project làm sau khi nhánh merge.
- Không push, không merge; nhánh `feature/baseline-wording` để người dùng duyệt diff.

### Quyết định bổ sung trong lúc thực thi (Ruling của ledger)

- Task 3 bump thêm `plugins/backend/.manifest.json` (1.18.0 → 1.18.1) và `plugins/frontend/.manifest.json` (1.18.9 → 1.18.10): `backend-init` và `frontend-init` ship `AGENTS.template.md` nên hash build của hai plugin đổi, `versions.mjs --lock` từ chối khi chưa bump. Plan Task 3 đã ghi thêm hai file này.
- `npm test` nguyên văn ở cwd worktree thoát 1 vì một assertion `P4e AC1.3 Grep glob bí mật phụ thuộc full hiệu lực` (`test/contract/94-permission-modes.contract.mjs:110`) đọc cấu hình `aip-gate` mode `confined` của chủ máy qua cwd `.`; mã master cho cùng kết quả. Chạy lại: `node test/validate.mjs --only 94-permission-modes` (cwd worktree: 557 pass, 1 fail; cwd là repo git trống: 558 pass, 0 fail). Với cwd là repo git trống, `validate.mjs` toàn bộ cho 11725 pass, 0 fail và 16 bước còn lại của `npm test` thoát 0.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given `core/agents/AGENTS.template.md` When đọc rule 8 Then rule nêu cấm nối lệnh bằng `&&`, nêu đổi thư mục bằng `git -C <dir> …` hoặc đường dẫn tuyệt đối, và nêu `cd X && …` là dạng bị cấm; rule 8 không chứa chữ `long`.
- [ ] **AC1.2** — Given rule 8 mới When đo độ dài Then `AGENTS.template.md` còn ≤ 165 dòng và ≤ 11.000 ký tự, tổ hợp với mỗi CLAUDE.md template còn ≤ 200 dòng và ≤ 12.500 ký tự, tổ hợp có ≤ 3 dòng nhấn mạnh (các ngưỡng test hiện có không đổi).
- [ ] **AC1.3** — Given hai file baseline When so Then `AGENTS.md` ở gốc repo giống `core/agents/AGENTS.template.md` sau chuẩn hoá xuống dòng.
- [ ] **AC2.1** — Given `templates/init/CLAUDE.md` và `templates/init-minimal/CLAUDE.md` When đọc mục `## Skill` Then không còn câu yêu cầu đọc hay gọi skill `principles` không kèm thời điểm, và có một dòng nêu thời điểm hành động (commit, push, tạo hoặc chuyển branch, chuẩn bị PR, merge, release, hotfix) kèm lệnh gọi skill `git-workflow` (`core:git-workflow`).
- [ ] **AC2.2** — Given hai CLAUDE.md template mới When chạy contract `30-templates` Then các ngưỡng cũ vẫn xanh (≤ 35 dòng, import `@AGENTS.md`, không lặp luật cứng của baseline, đủ mục `Đặt chỉ dẫn ở đâu` và `Bảo trì`), và assertion cũ đòi pointer `principles` được thay bằng assertion đòi dòng `git-workflow` gắn thời điểm.
- [ ] **AC3.1** — Given nội dung chiếu ra đổi When chạy `node cli/lib/versions.mjs --lock` sau `npm run build` Then `core/.manifest.json` có version cao hơn bản trên master, `plugins/_versions.lock.json` khớp build, và `npm test` thoát 0.
- [ ] **AC3.2** — Given bản baseline sinh ra (`AGENTS.md` và `core/agents/AGENTS.template.md`) When chạy `grep -n -i -w long` Then rule 8 không có kết quả; các dòng còn lại (nếu Q1 chọn giữ) được liệt kê trong báo cuối kèm lý do không liên quan.

## Thiết kế

**Rule 8** (cả hai file baseline, cùng một sửa; hiện 134 ký tự gồm xuống dòng):

```
8. **One Bash command per call.** No `&&` (the user reviews each step); use `git -C <dir> …`
   or an absolute path, never `cd X && …`.
```

Đo bằng Node: 135 ký tự gồm chỗ xuống dòng, dài hơn bản cũ 1 ký tự, số dòng giữ nguyên, baseline thành 10.999 / 11.000 ký tự (dư 1). Dư quá ít: nếu phải sửa lại câu thì ưu tiên bỏ chỗ xuống dòng (một dòng, 133 ký tự) thay vì nới ngưỡng. Bỏ vế "the permission prompt shows the whole chain" vì "the user reviews each step" nói cùng ý ngắn hơn; câu mới thêm cách thay (`git -C`, đường dẫn tuyệt đối) mà báo cáo chỉ ra là phần thiếu. `**One Bash command per call.**` giữ in đậm như cũ, không thêm dòng nhấn mạnh (ngưỡng ≤ 3 của contract).

Không có chữ viết hoa nhấn mạnh hay cụm in đậm mới; `never` đứng ngoài cụm in đậm nên `emphasisLines` không đếm.

**Template CLAUDE.md** (`templates/init/CLAUDE.md` dòng 22 và `templates/init-minimal/CLAUDE.md` dòng 18): thay dòng đầu mục `## Skill` bằng:

```
- Khi commit, push, tạo/chuyển branch, chuẩn bị PR, merge, release, hotfix: gọi skill `git-workflow` (`core:git-workflow`).
```

Ngắn hơn dòng cũ 4 ký tự; tổ hợp với baseline mới (+1) còn 12.482 / 12.500 ký tự. Không còn nhắc `principles` ở template (Q2). Dòng thứ hai của mục (skill aip chưa có trong phiên → hỏi cài) giữ nguyên.

**Test** (`test/contract/30-templates.contract.mjs`): sửa hai assertion cũ ở mục 5c (dòng 86–89): bỏ đòi pointer `principles`, thay bằng đòi dòng `git-workflow` có thời điểm hành động ở cả hai template; thêm một assertion cho rule 8 (AC1.1: có `git -C`, đường dẫn tuyệt đối, `cd X && …`, không có `long` trong rule 8). Không thêm file test mới.

**Spec sống và phiên bản:** theo `## Ảnh hưởng spec`; bump `core/.manifest.json` (patch), `npm run build`, `node cli/lib/versions.mjs --lock`.

## Ảnh hưởng spec
- baseline: thêm R14 (rule 8 nêu cách đổi thư mục thay `cd X && …`; spec hiện chỉ ghi các quy tắc chung đầu file "chưa", nên đây là R mới thay vì đổi R có sẵn)
- cli-wizard: đổi R10 (dòng đầu mục `## Skill` của CLAUDE.md template gắn thời điểm hành động, bỏ pointer `principles`)

## Ngoài phạm vi và anti-goal

- Không sửa `core/skills/plan-execution/`, `core/skills/git-workflow/`, `core/hooks/`, `.claude/skills/aip-evolve/` (phiên khác).
- Không thêm hook ép `&&` (đề xuất 6 của báo cáo), không đưa tóm tắt rule vào brief worker (đề xuất 5), không phát hiện khối baseline cũ (đề xuất 7), không công cụ đo (đề xuất 8).
- Không đổi `adapters/_shared/lib.mjs` (digest nguyên tắc nền) và không đổi skill `principles`.
- Không cấm `;`, `||` hay pipe trong rule 8: báo cáo chỉ đo `&&`; mở rộng là đổi hành vi ngoài yêu cầu.
- Không viết lại ba chữ "long" không liên quan rule 8 (nếu Q1 chọn giữ).
- Không chạy `aip init` hay sửa file ở project khác; không sửa `CLAUDE.md` của be-saga, content-automation, dashboard-web.

## Ràng buộc

- Hai file baseline byte-identical (`CLAUDE.md` của repo nói rõ; test `30-templates` và `33-request-parts` kiểm).
- Ngưỡng độ dài hiện có giữ nguyên (xem L3); không nới.
- Văn bản template giữ ngôn ngữ hiện có: baseline tiếng Anh, template CLAUDE.md tiếng Việt có dấu.
- UTF-8 không BOM, LF.
- Version gate: đổi nội dung chiếu ra bắt buộc bump `core/.manifest.json` rồi `versions.mjs --lock`.

## Kiểm thử

| AC | Tầng | Cách kiểm |
|---|---|---|
| AC1.1 | contract | assertion mới ở `30-templates.contract.mjs` |
| AC1.2 | contract | các assertion độ dài và nhấn mạnh sẵn có (R9, R13) |
| AC1.3 | contract | assertion drift sẵn có (R1) |
| AC2.1, AC2.2 | contract | assertion mục 5c sửa ở `30-templates.contract.mjs` |
| AC3.1 | toàn bộ | `npm run build`, `versions.mjs --lock`, `npm test` |
| AC3.2 | lệnh | `grep -n -i -w long AGENTS.md core/agents/AGENTS.template.md`, dán output vào báo cuối |

## Để builder quyết

- Vị trí xuống dòng trong rule 8 (một hoặc hai dòng) miễn không vượt ngưỡng.
- Có đặt assertion rule 8 cùng khối 5e hay khối `AGENTS.md` ở đầu file test.

## Rủi ro và câu hỏi mở

- **Q1 — "long" còn lại ở ba chỗ không liên quan.** Khuyến nghị: giữ, chỉ yêu cầu rule 8 không có chữ `long` (AC3.2 như viết), liệt kê ba chỗ còn lại trong báo cuối. Hướng bị loại: viết lại ba chỗ cho `grep -w long` ra 0 dòng; đổi nội dung ngoài rule 8, và `long-term memory` / `long sessions` là thuật ngữ đang dùng ở spec và ADR 0003. Nếu bạn muốn nguyên văn "0 dòng", nói trước khi duyệt, tôi thêm một task.
- **Q2 — bỏ hẳn pointer `principles` ở template.** Khuyến nghị: bỏ (template chỉ còn dòng `git-workflow` gắn thời điểm). Hướng bị loại: giữ pointer `principles` kèm thời điểm bịa (ví dụ "khi viết spec") mà báo cáo không đo; thiếu bằng chứng nên không thêm. Digest nguyên tắc nền vẫn nằm trong mọi skill của aip nên nội dung không mất. [Inference] không có test nào khác ngoài `30-templates` đòi pointer này ở template (đã grep `test/`, chưa chạy `npm test` trước khi sửa).
- **Hiệu quả chưa đo.** [Inference] lời mới nhắm đúng 62–91% ca `cd X &&`; chỉ đo lại được sau khi đồng bộ 22 project và có phiên mới (đề xuất 8 của báo cáo, ngoài phạm vi).
- **Builder check bỏ qua:** việc sửa chữ ở năm file, không có giả định về thư viện hay hạ tầng cần spike; không chạy subagent builder để tiết kiệm. Nếu muốn chạy, nói ở cổng G1.
- **Master đã đi tiếp và trùng số version (review cuối, major, chưa xử lý).** Master `8941dde0` đã bump core 1.40.3, backend 1.18.1, frontend 1.18.10, đúng số của nhánh nhưng khác nội dung. Merge nhánh vào master sẽ conflict ở `plugins/_versions.lock.json` và AC3.1 ("version cao hơn bản trên master") không đạt cho tới khi bump lại (đề xuất core 1.40.4, backend 1.18.2, frontend 1.18.11), `npm run build`, `node cli/lib/versions.mjs --lock`, chạy lại test.
- **Câu hỏi review cuối:** dòng template mới (theo mẫu người dùng giao) gọi `git-workflow` cho cả release và hotfix, trong khi mô tả skill `git-workflow` ghi release/hotfix có version thuộc `git-release`. [Inference] tác hại thấp vì skill tự chuyển hướng; muốn đổi thì sửa chữ AC2.1 và dòng template (ngân sách còn 18 ký tự).
- **Rule 8 mới ngắn hơn bản cũ** nên mất vế lý do "permission prompt"; [Inference] không ảnh hưởng tuân thủ vì vế "the user reviews each step" còn nguyên ý.

## Minor còn mở
- assertion AC2.1 không bắt `core:principles` trong backtick — task 2 (đã sửa 2ddc39bc)
- assertion AC2.1 tìm dòng `git-workflow` trên cả file thay vì trong mục `## Skill`; review cuối đề xuất gom với dòng trên bằng `sectionOf` trong khối 5e — task 2 (đã sửa 2ddc39bc)
- comment ở `30-templates.contract.mjs` (assertion rule 8) nói "Bash tool đặt lại cwd mỗi lệnh" như sự thật trong khi báo cáo audit chỉ [Inference] và chỉ subagent mới bị đặt lại cwd (review cuối, nit; đã sửa 2ddc39bc)

## Minor đã phân loại (2026-12-08)
- assertion rule 8 không ghim vế `No &&` của AC1.1; chuỗi `cd X && …` đã buộc rule chứa `&&` nên chỉ là nit — task 1 — bỏ: nit, chuỗi `cd X && …` đã buộc rule chứa `&&`
- báo cáo Task 3 thiếu lệnh chạy trên master cho vế đỏ có sẵn, đã bù bằng Ruling kèm lệnh chạy lại — task 3 — bỏ: đã bù bằng Ruling kèm lệnh chạy lại
- `validation` của báo cáo Task 3 không có dòng `npm test` failed, sự thật nằm ở summary, remaining_risks và Ruling — task 3 — bỏ: sự thật nằm ở summary và Ruling
