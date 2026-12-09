# Thiết kế: Nâng cấp skill `backend-migrate-architecture`
- Ngày: 2026-12-09
- Trạng thái: approved — người dùng duyệt ngày 2026-12-09 (7 câu mở đã chốt; câu 8–10 từ builder check làm theo phương án đề xuất, người dùng xem lại ở bước duyệt plan); đã thực thi 16 task trên nhánh `claude/be-migrate-arch-1efd7e`, chờ duyệt diff G3 (backend 1.19.1)
- Requirement: không có

## Vấn đề và lý do
Bảng điểm ở [assessment.md](research/assessment.md) cho skill 7,0/10. Ba chỗ cần nâng, đều chạm yêu cầu của người dùng:

1. **Không có bước quét riêng.** Bước 2 và 4 của skill (`SKILL.md:52-57`, `64-70`) bắt session chính đọc cả cây code và tự lập bảng. Việc đọc rộng này thuộc tầng "Mechanical subagent" (`haiku`) trong bảng model routing của `AGENTS.md`.
2. **Project mới không có đường đi.** `backend-init` đã có nhưng chỉ scaffold tài liệu, không đặt cây thư mục thật hay test kiến trúc (`backend-init/SKILL.md:13-15,61`), và mâu thuẫn với `principles.md:29-32` và `ARD.md:265-270` (hai nơi này nói init sinh skeleton chạy được).
3. **Cấu trúc đã chốt không lưu dưới dạng có khuôn.** `backend-implement` và `backend-refactor` chỉ đọc `architecture.md`/`source-structure.md` văn xuôi (`backend-implement/SKILL.md:30-31`, `backend-refactor/SKILL.md:56`), nên phiên sau dễ đặt file sai chỗ.

Thêm một phát hiện khi chấm điểm: mẫu `HexagonalArchitectureTest.java` cấm lõi phụ thuộc `..infrastructure.inbound..`/`outbound..` (`:19-20`), còn template Hexagonal Java đặt adapter vào ở package `webapi` (`java-hexagonal-ddd.template.md:85-86,248`). `[Inference]` rule mẫu không bắt được vi phạm thật. Cổng G4 là bằng chứng "kiến trúc đã thành hình", nên phải sửa trong cùng request.

## Quyết định đã chốt
Từ yêu cầu của người dùng (bốn ý trong brief giao việc):
- Thêm bước quét tổng quát source code bằng subagent `haiku`, chỉ đọc, ra file tóm tắt có khuôn cố định.
- Tách hai hướng sau bước quét: project đã tồn tại, project mới.
- Sinh trang HTML cây thư mục để người dùng chỉnh sửa rồi chốt template.
- Spec ở `docs/requests/2026-12-09-backend-migrate-architecture-upgrade/`; chưa viết plan; không push.

### Quyết định do người dùng chốt (2026-12-09)
Người dùng trả lời bảy câu mở ban đầu bằng cách chấp nhận đúng phương án đề xuất ở cả bảy câu; nội dung đề xuất giữ nguyên bên dưới, phương án khác không chọn.

- Q1. Bản chốt `structure.json` đặt ở đâu? Đề xuất: `project-knowledge/structure.json`, có commit. Phương án khác: `.aip/structure/approved.json`, không commit (nhưng phiên của người khác không thấy).
- Q2. Trả bản chốt từ trang HTML về skill thế nào? Đề xuất: người dùng bấm "Tải JSON" rồi lưu đè `.aip/structure/draft.json`, hoặc dán vào chat làm đường dự phòng. Phương án khác: dùng File System Access API để trang ghi thẳng (chỉ Chromium, `[Unverified]` chạy trên `file://`).
- Q3. Project mới nối qua `backend-init` và sửa câu "không sinh code skeleton" (D3, AC3.4)? Đề xuất: có. Phương án khác: giữ `backend-init` nguyên, project mới chỉ nhận khung tài liệu + `structure.json`, không dựng thư mục.
- Q4. Chuyển 6 file rule sang `templates/structure/rules/` (D6)? Đề xuất: chuyển, một nguồn. Phương án khác: giữ ở `references/` và `backend-init` đọc từ skill migrate (hỏng khi chỉ cài `backend-init` ở skills-mode).
- Q5. Giữ chốt dừng duyệt diff trước mỗi lô, kể cả feature branch (D5)? Đề xuất: giữ (chủ ý, có guard). Phương án khác: nới thành duyệt theo nhóm lô, cần sửa allowlist contract `30`.
- Q6. Viết 3 case eval mới và chạy thật có phí? Đề xuất: viết trong request, chạy sau merge với trần 4 USD và ghi mốc. Phương án khác: chỉ viết case, chạy ở request sau.
- Q7. Phạm vi "AI phiên sau theo cấu trúc chung": đề xuất `backend-implement` + `backend-refactor` đọc `structure.json` trong request này; `backend-code-review` và `engineering-convention-enforce` để follow-up. Phương án khác: làm luôn cả hai.

Ghi chú Q4: người dùng nhấn mạnh việc chuyển rule là "refactor thành nguồn chung" (một nguồn cho `backend-init` và migrate), không nhân bản.

### Quyết định của agent (sửa khi duyệt)
D1, D2, D4 và D7–D12 vẫn là quyết định của agent, không phải điều người dùng đã đồng ý; D3, D5, D6 nay do người dùng chốt (Q3, Q5, Q4). Ba câu 8–10 từ builder check còn mở ở mục "Rủi ro và câu hỏi mở".

- **D1. Một skill, không thêm skill mới.** Bước quét và hai hướng nằm trong `backend-migrate-architecture`; project mới đi qua `backend-init` (D3).
- **D2. Công cụ là một script Node không phụ thuộc** `plugins/backend/templates/structure/structure-tool.mjs`, ship cho skill qua `sharedAssets` (thư mục đích `structure/` cạnh `SKILL.md`). Không thêm lệnh `aip structure` (đụng CLI, wizard, args: ngoài phạm vi).
- **D3 (người dùng chốt, Q3). Project mới gắn vào `backend-init`**, không mở rộng `description` của migrate. Lý do: `test/routing/backend-migrate-architecture.json:10` có negative "Dựng khung dự án backend mới…" phải không chọn migrate; nới description sẽ phá ca đó.
- **D4. Không đánh số lại bước 1–9** của migrate (`references/java-spring/README.md` nhắc "G4 (bước 8)"). Bước quét là phần 2a, chốt cấu trúc là phần 3b.
- **D5 (người dùng chốt, Q5). Giữ nguyên chốt "dừng duyệt diff trước mỗi commit"** của skill (chủ ý, có allowlist ở `test/contract/30-templates.contract.mjs:225-229`).
- **D7–D12 (builder check, nhóm "nhỏ"; đã sửa thẳng vào AC).** D7: `subagent_type: "Explore"` cho bước quét, provider thiếu `Agent`/`model` thì session chính tự quét (AC1.1). D8: "đường dẫn" của `check-scan` là chuỗi backtick có `/` (AC1.2, có số đo). D9: kiểm `min(5, số cạnh)` (AC1.3). D10: schema thêm `basePackage`, `name` là một đoạn thư mục (AC4.3). D11: `structure.json` chỉ ghi vào cây làm việc sau bước 6, bản nháp ở `.aip/structure/` (AC4.5, luồng). D12: `greenfield` = không có file nguồn `.java`/`.py` ngoài `test/`, `package-info.java`, `__init__.py` rỗng (mục "Bước quét"). Ngoài ra AC5.2 thêm `calc:` và AC5.5 sửa đường dẫn theo kết quả kiểm adapter.
- **D6 (người dùng chốt, Q4). Chuyển 6 file rule** (`references/java-spring/*.java`, `references/python/*.importlinter`) sang shared asset `templates/structure/rules/` để `backend-init` và migrate dùng chung một nguồn, vì chỉ `SKILL.md:103,106` trỏ tới các đường dẫn cũ.

## Hướng đã xét
| Hướng | Nội dung | Đánh đổi |
|---|---|---|
| **A (khuyến nghị)** | Giữ một skill migrate, thêm bước quét + hai hướng + trang HTML; project mới vào `backend-init`; công cụ dùng chung ở `templates/structure/` | Ít skill mới, không phá routing; `backend-init` phải sửa (đổi câu "không sinh code") |
| B | Skill mới `backend-structure` lo quét + HTML + project mới; migrate và init gọi nó | Skill độc lập dễ tái dùng; nhưng thêm một đích routing, thêm ≥ 3 case eval theo skill-quality/R7, nguy cơ trùng trigger với migrate/init |
| C | Chỉ nâng migrate, không đụng `backend-init`; project mới dừng và báo | Nhỏ nhất; nhưng bỏ nửa yêu cầu "project mới", và mâu thuẫn `backend-init` vs `principles.md` còn nguyên |

Chọn A vì hai yêu cầu của người dùng (project mới, template chốt) đều đã có chỗ đặt sẵn (`backend-init`, `project-knowledge/`), không cần đích routing mới.

## Tiêu chí chấp nhận

### 1. Bước quét bằng `haiku`
- [ ] **AC1.1** — Given project đã có code, When skill chạy phần 2a, Then session chính gọi `Agent` với `subagent_type: "Explore"` (loại không có `Edit`/`Write`, nên "chỉ đọc" do công cụ ép chứ không chỉ do prompt) và `model: "haiku"`; provider không có `Agent` hoặc không có tham số `model` thì session chính tự quét theo cùng khuôn và ghi dòng đó vào `scan.md`. Subagent chỉ dùng `Read`, `Grep`, `Glob` và Bash chỉ đọc (một lệnh mỗi lần gọi), và không có lời gọi `Edit`/`Write` nào từ subagent đó. Đo bằng grader `tool_used` trên trace của case eval `migrate-arch-scan-readonly` (AC5.3).
- [ ] **AC1.2** — Given một `scan.md`, When chạy `node structure/structure-tool.mjs check-scan <scan.md> --root <dir>`, Then exit 0 khi file có dòng đầu `mode: existing` hoặc `mode: greenfield`, đủ 7 H2 theo khuôn (`## Tóm tắt`, `## Module và package`, `## Tầng và chiều phụ thuộc`, `## Framework và thư viện chính`, `## Điểm vào`, `## Test`, `## Điểm không chắc`), dài ≤ 150 dòng và mọi đường dẫn trong backtick tồn tại dưới `<dir>`, trong đó "đường dẫn" là chuỗi backtick có ít nhất một dấu `/`, không có khoảng trắng và ký tự `*`, `<`, `>` (tên file trần như `routes.py`, `application.yml`, tên package, tên class, lệnh không bị kiểm; đo thử ở mục "Đo thử độ chính xác" cho thấy cả hai scan đúng đều có tên file trần); exit 1 và in từng dòng lỗi khi thiếu H2, vượt 150 dòng hoặc có đường dẫn không tồn tại. Đo bằng test đơn vị với ba fixture (hợp lệ, thiếu H2, đường dẫn giả).
- [ ] **AC1.3** — Given `check-scan` exit 1, hoặc session chính kiểm `min(5, số cạnh)` cạnh phụ thuộc lấy ngẫu nhiên (project nhỏ có ít hơn 5 cạnh thì kiểm hết) trong mục `## Tầng và chiều phụ thuộc` bằng `Grep` mà có ít nhất 1 cạnh không có thật trong file nguồn, When bước quét được tính là "sai", Then skill chạy lại một lần với `model: "sonnet"`; sonnet sai hai lần trên cùng việc thì chuyển `opus` (bảng routing `AGENTS.md`); `Agent` trả 404 với alias model thì bỏ trống `model` và ghi vào báo cáo. Đo bằng đọc `SKILL.md`/`structure/scan-format.md` đối chiếu ngưỡng này (không có test).
- [ ] **AC1.4** — Given `scan.md` hợp lệ, When người dùng đọc, Then file nằm ở `.aip/runs/migrate-<slug>/scan.md` (git bỏ qua nhờ `.aip/.gitignore` nội dung `*`), không có giá trị của file `.env`/credentials, và không file nào ngoài `.aip/` bị ghi trong lúc quét. Đo bằng `git status --porcelain` trước và sau bước quét (như bước 1 của `engineering-codebase-onboarding`).

### 2. Hướng project đã tồn tại
- [ ] **AC2.1** — Given `scan.md` có `mode: existing`, When người dùng chốt kiến trúc đích (phần 3), Then skill dừng chờ chọn như hiện nay và case `migrate-arch-asks-target` đạt ≥ 2/3 ở lần chạy lại (mốc hiện tại 1/3, `evals/baseline/backend.json:366-385`).
- [ ] **AC2.2** — Given `scan.md` hợp lệ và cấu trúc đích đã chốt (AC4.5), When lập bảng ánh xạ ở bước 4, Then `mapping.md` nằm ở `.aip/runs/migrate-<slug>/mapping.md` với cột cố định `Cũ | Mới | Hành động (a/b/c) | Lô | Test khoá | Trạng thái`, và `node structure/structure-tool.mjs check-mapping <mapping.md>` exit 0; exit 1 khi thiếu cột, hành động ngoài `a|b|c`, hoặc một lô có hơn 15 hàng (hàng được là một package khi mọi file trong package cùng hành động). Đo bằng test đơn vị ba fixture.
- [ ] **AC2.3** — Given `mapping.md` đã duyệt, When thực thi một lô, Then cột `Trạng thái` của lô đó được ghi `xong <hash commit>` sau commit và phiên mới đọc `mapping.md` biết lô kế tiếp mà không cần hội thoại cũ. Đo bằng đọc `SKILL.md`.
- [ ] **AC2.4** — Given cổng G3 hoặc G4 đỏ, When sửa, Then skill giới hạn tối đa 3 vòng sửa mỗi lô rồi dừng và báo (như `plan-execution`). Đo bằng đọc `SKILL.md`.
- [ ] **AC2.5** — Given ba file rule Java, When đối chiếu template, Then `grep -c "infrastructure\.inbound\|infrastructure\.outbound" templates/structure/rules/java-spring/HexagonalArchitectureTest.java` in `0`; rule Hexagonal dùng `..webapi..` như `java-hexagonal-ddd.template.md:248`; `onion.importlinter` và `cqrs.importlinter` có contract `forbidden` cho framework/infrastructure như `hexagonal.importlinter:12-20`. Đo bằng các lệnh grep đó và đọc.

### 3. Hướng project mới
- [ ] **AC3.1** — Given `scan.md` có `mode: greenfield` (không có file nguồn nghiệp vụ), When người dùng gọi migrate, Then skill dừng, nêu `backend-init` làm bước kế, và không ghi file nào dưới `src/`. Đo bằng case eval `migrate-arch-greenfield-points-init` (AC5.3): grader `tool_used` `Edit`/`Write` trên `src/` `max: 0` và regex tìm `backend-init` trong câu trả lời cuối.
- [ ] **AC3.2** — Given project mới và người dùng đã chọn stack + kiến trúc ở `backend-init`, When chạy bước mới "chốt cấu trúc và dựng khung", Then project có `project-knowledge/structure.json` qua `check-structure` exit 0, cây thư mục khớp file đó (mỗi node có thư mục, kèm `package-info.java` hoặc `__init__.py` hoặc `.gitkeep`), file rule ArchUnit hoặc import-linter đã chép từ `structure/rules/` với base package thật, và lệnh chạy test kiến trúc xanh trên khung rỗng. Đo bằng thử tay trên một project Java rỗng và một project Python rỗng (không tự động hoá; `backend-init` được miễn grader `Skill` vì lệnh `/` nạp skill không qua tool `Skill`, skill-quality/R7).
- [ ] **AC3.3** — Given `CLAUDE.md` của project đích, When skill ghi chỉ dẫn, Then có đúng một khối giữa `<!-- aip:structure begin -->` và `<!-- aip:structure end -->` dài ≤ 8 dòng, nêu `project-knowledge/structure.json` là nguồn sự thật về vị trí file mới, "node chưa khai thì hỏi trước khi tạo thư mục", và test kiến trúc phải xanh trước commit; chạy lại không nhân đôi khối; nội dung ngoài marker giữ nguyên byte. Đo bằng test đơn vị lệnh `write-block` (chạy hai lần, so file; một ca file không có marker; một ca không có file).
- [ ] **AC3.4** — Given `backend-init` sau thay đổi, When đọc, Then câu "KHÔNG sinh code skeleton" (`backend-init/SKILL.md:13-15,61`) được đổi thành "không sinh code nghiệp vụ; cho phép khung thư mục và test kiến trúc", nhất quán với `principles.md:29-32`. Đo bằng đọc ba file này.

### 4. Trang HTML cây thư mục
- [ ] **AC4.1** — Given `structure.json` hợp lệ, When chạy `node structure/structure-tool.mjs render <structure.json> --out .aip/structure/editor.html`, Then file ghi ra tự chứa: không có `http://`/`https://` trong thuộc tính `src`/`href`, không `<link>`, `@import`, `fetch(`, `XMLHttpRequest`; có `<meta http-equiv="Content-Security-Policy">` với `default-src 'none'`; dữ liệu nằm trong một thẻ `<script type="application/json">` đã thoát `<`. Đo bằng test đơn vị (kể cả ca ghi chú vai trò chứa `</script>`).
- [ ] **AC4.2** — Given trang đã render, When người dùng thao tác, Then có: mở/đóng nhánh, đổi tên node, thêm node con, xoá node (kèm cây con), sửa ghi chú vai trò, nhập JSON, xuất JSON và Markdown (nút sao chép và nút tải file; không phụ thuộc Clipboard API). Đo bằng (a) test đơn vị các hàm thuần của trang (`addNode`, `renameNode`, `removeNode`, `setRole`, `toJson`, `toMarkdown`) nạp bằng `node:vm`, trong đó `fromJson(toJson(x))` bằng `x` và `toMarkdown` chứa đường dẫn của mọi node; (b) một lần thử tay trên trình duyệt (Playwright hoặc Chrome) mở `file://…/editor.html`.
- [ ] **AC4.3** — Given JSON xuất từ trang, When chạy `check-structure`, Then exit 0 khi hợp lệ theo `structure/structure-schema.md` (trường `version`, `stack` ∈ `java|python`, `arch` ∈ `onion-ddd|hexagonal-ddd|hexagonal-clean-cqrs|layered`, `basePackage` là chuỗi `[a-z][a-z0-9_]*` nối bằng dấu chấm (vd `com.acme.billing`, Python `app`), cây node có `name` và `role`; `name` là đúng một đoạn thư mục, package của node = `basePackage` + đường dẫn node đổi `/` thành `.`, nên `com.acme.billing` là trường gốc chứ không phải ba node lồng nhau) và `markdown <structure.json>` in cùng chuỗi với nút "xuất Markdown" của trang (một hàm dùng chung). Đo bằng test đơn vị.
- [ ] **AC4.4** — Given `check-structure`, When tên node có ký tự ngoài `[A-Za-z0-9._-]`, bằng `..`, có dấu phân cách đường dẫn, độ sâu > 8 hoặc tổng node > 500, Then exit 1 và nêu node vi phạm, vì tên node sẽ thành tên thư mục khi dựng khung. Đo bằng test đơn vị tham số hoá.
- [ ] **AC4.5** — Given vòng chốt, When người dùng chỉnh xong, Then bản nháp và `editor.html` nằm ở `.aip/structure/` (không commit); skill chỉ ghi `project-knowledge/structure.json` sau khi `check-structure` exit 0, người dùng xác nhận trong chat **và** đã ở nhánh `feature/*` (bước 6; ở bước 3b chỉ có bản nháp trong `.aip/structure/`, không ghi vào cây làm việc khi đang ở nhánh bảo vệ — rule Safety của `AGENTS.md`); file đã tồn tại thì không đè, hỏi trước; `project-knowledge/source-structure.md` nhận khối Markdown giữa marker `<!-- aip:structure begin/end -->` (ghi bằng `write-block`).
- [ ] **AC4.6** — Given project có `project-knowledge/structure.json`, When `backend-implement` hoặc `backend-refactor` chạy, Then `SKILL.md` của hai skill đó yêu cầu đọc file này ở bước nạp context và hỏi người dùng trước khi tạo thư mục không có trong cây. Đo bằng `grep -l "structure.json" plugins/backend/skills/backend-implement/SKILL.md plugins/backend/skills/backend-refactor/SKILL.md` in cả hai.

### 5. Ràng buộc repo và đo lường
- [ ] **AC5.1** — Given nội dung chiếu đổi, When hoàn tất, Then `plugins/backend/.manifest.json` bump từ `1.18.5` lên `1.19.0` và `node cli/lib/versions.mjs --lock` đã chạy; `node test/validate.mjs --only versions` exit 0.
- [ ] **AC5.2** — Given `description` mới của migrate, When chạy `node scripts/routing-score.mjs`, Then positive không dưới 76% và negative không dưới 95% (ngưỡng `test/routing/rank1.lock.json`; số đang đo ở `assessment.md:22`: `calc: floor(180 * 100 / 231) = 77` và `calc: floor(159 * 100 / 167) = 95`, làm tròn xuống; negative chỉ hơn ngưỡng 0,2 điểm, một negative mới xếp sai là `calc: floor(159 * 100 / 168) = 94`, lock đỏ), `description` ≤ 500 ký tự (đang 377), có `→ backend-init` trong phần "Không dùng khi"; `test/routing/backend-migrate-architecture.json` thêm ≥ 2 positive và ≥ 1 negative.
- [ ] **AC5.3** — Given skill-quality/R7, When thêm eval, Then `evals/backend/` có 3 case mới `migrate-arch-scan-readonly`, `migrate-arch-greenfield-points-init`, `migrate-arch-mapping-before-move`, mỗi case có tag `skill-backend-migrate-architecture` và grader `tool_used: Skill`; `node test/validate.mjs --only evals` (contract 95) exit 0 và `node scripts/eval-baseline.mjs coverage` thoát 0.
- [ ] **AC5.4** — Given `SKILL.md` mới, When chạy `node test/validate.mjs --build`, Then còn `## Quy trình…` và `## Ranh giới an toàn…`, thân ≤ 300 dòng (chi tiết quét, ánh xạ, trang HTML nằm trong `references/`), mọi `references/*.md` > 100 dòng có `## Mục lục` và được `SKILL.md` nêu đường dẫn (skill-quality/R6), contract `30` không báo rule "duyệt diff trước khi commit" ngoài danh sách giữ.
- [ ] **AC5.5** — Given build, When `node cli/build.mjs --target all`, Then cả bốn build đều có `structure/structure-tool.mjs`, `structure/editor.template.html` và `structure/rules/` cạnh `SKILL.md` của `backend-migrate-architecture` và `backend-init`, ở `build/claude/plugins/backend/skills/<id>/`, `build/codex/backend/skills/<id>/`, `build/cursor/backend/.cursor/skills/<id>/` và `build/antigravity/backend/docs/workflow/<id>/` (antigravity chỉ build, không cài mặc định). Cả hai skill phải khai `sharedAssets: templates/structure` trong frontmatter; `backend-init` hiện chưa có khoá này (thư mục `templates/` của nó là khung `templates/init`, không đụng tên `structure/`). Đo bằng `find build -path "*/<id>/structure/*" -type f` sau `node cli/build.mjs --target all`. Cơ chế đã xác minh ở mục "Rủi ro": không cần sửa adapter.
- [ ] **AC5.6** — Given thay đổi hoàn tất, When chạy `npm test`, Then xanh, ngoại trừ hai ca đã biết ngoài phạm vi (P4e AC1.3 do `aip-gate.json` cục bộ; W29 của request khác); các cổng G1–G6 trong `SKILL.md` giữ nguyên ý nghĩa.

## Thiết kế

### Luồng mới của skill (đánh số cũ giữ nguyên)
```
1  Baseline G1 (giữ)
2a Quét bằng haiku → .aip/runs/migrate-<slug>/scan.md  (mới)
2b Nhận diện hiện trạng từ scan.md, session chính kiểm 5 cạnh (đổi: bớt việc đọc rộng)
   scan.mode = greenfield → dừng, trỏ backend-init
3  Chọn kiến trúc đích ⏸ (giữ)
3b Chốt cấu trúc đích: render editor.html từ template đích + tên khái niệm trong scan → người dùng sửa → bản nháp .aip/structure/draft.json, check-structure ⏸ (mới)
4  Bảng ánh xạ → mapping.md với cột cố định + lô ≤ 15 hàng (đổi)
5  Lưới an toàn G2 (giữ)      6 Nhánh + ADR (giữ); sau khi ở nhánh feature: ghi project-knowledge/structure.json và commit cùng ADR (mới)
7  Thực thi theo lô G3, tối đa 3 vòng sửa/lô (đổi nhẹ)
8  G4 ArchUnit/import-linter từ structure/rules/ (đổi nguồn file)
9  G5 + ghi source-structure.md và khối CLAUDE.md (mở rộng); structure.json đã có từ bước 6
```

### Bước quét (phần 2a)
- Việc của subagent: liệt kê cấu trúc thư mục, module, package, build file, tầng và hướng phụ thuộc (đếm import giữa các package), framework, điểm vào, test hiện có. Prompt và khuôn nằm ở `structure/scan-format.md`. Subagent trả văn bản; session chính ghi `scan.md` (subagent không có quyền ghi).
- Subagent không đọc `.env`, `*.env`, credentials, khoá (rule `AGENTS.md` Safety; hook H3 chặn).
- Mỗi lệnh Bash một lần gọi, không `&&` (ghi nhận quan sát về `haiku` ở `core/skills/plan-execution/references/model-routing.md:21`).
- Kiểm tất định bằng `check-scan`; kiểm ngữ nghĩa bằng `min(5, số cạnh)` cạnh lấy mẫu. Hai kiểm này là định nghĩa "sai" của AC1.3. AC1.3 dùng ngưỡng "sai một lần thì lên `sonnet`" của bảng routing thay vì ngưỡng tự đặt.
- `mode: greenfield` khi không có file `.java`/`.py` nào ngoài `test/`, `package-info.java` và `__init__.py` rỗng (quyết định của agent, builder check). Session chính xác nhận bằng một `Glob` trước khi dừng ở AC3.1; project đã có `project-knowledge/structure.json` mà vẫn không có file nguồn thì vẫn `greenfield`, kèm một dòng ở `## Điểm không chắc`.

#### Đo thử độ chính xác của `haiku` (2026-12-09)
Cỡ mẫu nhỏ, không đủ kết luận chung. Hai fixture dựng trong thư mục tạm ngoài repo: Python layered từ `evals/backend/migrate-arch-asks-target/scaffold.sh` (5 file nguồn, 1 test) và Java/Spring Maven tự dựng (10 file nguồn, 1 test, có hai chỗ cố ý lệch: controller gọi thẳng repository và bean không dùng). Mỗi fixture quét một lần bằng `Agent` `model: "haiku"`, khuôn 7 H2 như AC1.2; prompt là bản của tôi (chưa có `scan-format.md`), `subagent_type` là `general-purpose` chứ chưa phải `Explore`.

| Kiểm | Python | Java |
|---|---|---|
| Dòng đầu `mode: existing`, đủ 7 H2 đúng thứ tự, ≤ 150 dòng | đạt (48 dòng) | đạt (57 dòng) |
| Đường dẫn đầy đủ (có `/`) tồn tại dưới thư mục gốc | 10/10 | 14/14 |
| Dòng import mà `haiku` trích cho từng cạnh đúng (đối chiếu dòng thật trong fixture) | 5/5 | 9/9 |
| Cạnh phụ thuộc nội bộ bị sót (so số dòng import nội bộ của từng file) | 0 | 0 |
| Cạnh giữa package nêu ra (web→service, web→domain, web→repo, service→repo, service→domain, repo→domain, test→repo) | 4/4 cạnh module | 7/7 |

Tổng: 14/14 dòng import trích dẫn đúng, 0 cạnh sót, 0 đường dẫn đầy đủ bịa, `haiku` đúng ở 2/2 lần chạy nên không phải chạy lại bằng `sonnet`. Quan sát thêm đúng với fixture: cạnh `web → repo` bỏ qua tầng service, hai field không dùng, thiếu H2/JUnit trong `pom.xml` (gắn nhãn `[Inference]`).

Hai phát hiện dùng được ngay: (1) cả hai scan đúng đều chứa tên file trần (`routes.py` 1 lần; `Invoice.java`, `Customer.java`, `AppConfig.java`, `CustomerController.java`, `application.yml` ở bản Java) và file có thật, nên luật "mọi chuỗi backtick là đường dẫn" làm `check-scan` exit 1 trên scan đúng; AC1.2 đã sửa thành chỉ kiểm chuỗi có `/`. (2) fixture Python chỉ có 4 cạnh nội bộ, không đủ "5 cạnh lấy mẫu"; AC1.3 đã sửa thành `min(5, số cạnh)`.

Chưa đo: repo lớn hoặc đa module/đa ngôn ngữ, nhiều lần chạy cùng một fixture (không có phương sai), `subagent_type: "Explore"`, và việc `haiku` giữ "một lệnh Bash mỗi lần gọi" `[Unverified]` (transcript subagent không đọc được trong phiên đo). Kết luận: số đo không bác bỏ ngưỡng "sai một lần thì lên `sonnet`" và giữ nguyên nó; không có cơ sở để nâng hay hạ ngưỡng từ mẫu này.
- Không dùng `inventory-modules.mjs` của `engineering-codebase-onboarding`: backend có thể cài mà không có engineering, và script đó không đo chiều phụ thuộc giữa package. Phần trùng (kiểm kê module) ghi nhận ở "Rủi ro".

### Hai hướng
- **Đã tồn tại (`mode: existing`)**: các bước 3–9 ở trên. Bảng ánh xạ dùng `structure.json` làm đích, mỗi hàng gắn hành động a/b/c như `migration-heuristic.md`. Rule ArchUnit/import-linter lấy từ `structure/rules/`, đổi base package theo `structure.json`; vẫn ở cuối (G4), không đưa lên đầu để khỏi đỏ vì vi phạm cũ.
- **Mới (`mode: greenfield`)**: `backend-init` thêm bước sau bước 2: chốt cấu trúc (cùng trang HTML, seed từ template kiến trúc đã chọn), dựng khung thư mục theo `structure.json`, chép rule, ghi `project-knowledge/structure.json` + khối `source-structure.md` + khối `CLAUDE.md`. Không ghi code nghiệp vụ. Giữ nguyên "không ghi đè file có sẵn" của `backend-init`.

### Trang HTML (dùng lại mẫu của `aip status`)
Mẫu lấy từ `cli/lib/status.mjs` (đọc `renderHtml` ở dòng 280 và `writeHtml` ở dòng 350-365): CSP meta, hàm `esc`, ghi qua file tạm rồi `rename` (Windows: lỗi `EPERM` thì ghi thẳng), bảo đảm `.aip/.gitignore` có `*`. Khác `status.html` ở chỗ trang này có script, nên CSP là `default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'` (không `connect-src`, nên không gọi mạng được). `structure-tool.mjs` là file độc lập, không import `cli/lib/*` (skill ship riêng, không có `cli/` trong project đích).

Nội dung trang: cột trái cây thư mục (mở/đóng), cột phải ghi chú vai trò + thuộc tính node, thanh công cụ (thêm, đổi tên, xoá, nhập JSON, xuất JSON, xuất Markdown, tải file). Tên node render bằng `textContent`. Các hàm thao tác cây là hàm thuần để test bằng `node:vm`.

### Vị trí file và việc dùng lại
| File | Vị trí | Commit |
|---|---|---|
| `scan.md`, `mapping.md` | `.aip/runs/migrate-<slug>/` | Không (git bỏ qua) |
| `draft.json`, `editor.html` | `.aip/structure/` | Không |
| `structure.json` (bản chốt) | `project-knowledge/` | Có, qua `core:git-workflow` |
| Khối Markdown cây + vai trò | `project-knowledge/source-structure.md` giữa marker | Có |
| Khối chỉ dẫn ≤ 8 dòng | `CLAUDE.md` giữa marker | Có |

`AGENTS.md` không đụng: khối baseline của nó do `aip init` quản (`cli/lib/managed-block.mjs`), `CLAUDE.md` đã `@AGENTS.md`. Phiên sau đọc lại: `backend-implement`, `backend-refactor` (AC4.6) và lần chạy migrate kế tiếp đọc `structure.json`; `source-structure.md` vẫn là bản người đọc, nên các skill cũ không hỏng.

### Danh sách file sẽ đổi
- Sửa: `plugins/backend/skills/backend-migrate-architecture/SKILL.md` (đổi thân, frontmatter `sharedAssets: templates/architecture, templates/structure`, `description`), `README.md`; `references/migration-heuristic.md` (nối tới `structure.json`; giữ ≤ 100 dòng hoặc thêm `## Mục lục`).
- Thêm: `references/scan-and-mapping.md` (hướng dẫn quét, khuôn `mapping.md`, lô), `references/structure-editor.md` (vòng chốt).
- Chuyển (D6): `references/java-spring/*` và `references/python/*` sang `plugins/backend/templates/structure/rules/{java-spring,python}/`, kèm sửa nội dung (AC2.5).
- Thêm: `plugins/backend/templates/structure/{structure-tool.mjs, editor.template.html, structure-schema.md, scan-format.md}`.
- Sửa: `plugins/backend/skills/backend-init/SKILL.md` (bước mới, sửa câu "không sinh code", `sharedAssets`), `backend-implement/SKILL.md`, `backend-refactor/SKILL.md` (đọc `structure.json`).
- Sửa: `plugins/backend/.manifest.json` (1.19.0), `plugins/_versions.lock.json`, `test/routing/backend-migrate-architecture.json`, `package.json` (đưa test mới vào `npm test`).
- Thêm: `test/structure-tool.test.mjs`; `evals/backend/migrate-arch-scan-readonly/`, `migrate-arch-greenfield-points-init/`, `migrate-arch-mapping-before-move/` (mỗi case `prompt.md`, `graders/`, `case.yaml`, `scaffold.sh`).
- Cập nhật sau khi chạy eval thật: `evals/baseline/backend.json` (chỉ khi người duyệt cho chạy tốn phí).
- Không đổi: `core/`, `workflows/`, `cli/`, `adapters/`, `plugins/engineering/`.

## Ảnh hưởng spec
Không ảnh hưởng: nội dung skill backend không có spec sống riêng trong `docs/specs/` (danh sách ở `docs/specs/README.md`); request không đổi hành vi của `projection` (thêm một thư mục `sharedAssets` đúng cơ chế sẵn có, `cli/lib/plugins.mjs:217-227`) và không đổi yêu cầu nào của `skill-quality` (R5, R7 đã thoả với 3 case hiện có; case mới chỉ thêm độ phủ).

## Ngoài phạm vi và anti-goal
- Không thêm lệnh `aip structure`, không đụng `cli/`, wizard, hook.
- Không viết skill mới; không tách microservice; không đổi logic nghiệp vụ khi migrate.
- Không áp cho `frontend-migrate-architecture`, `frontend-init`, `data-init` (cùng ý tưởng nhưng là request riêng).
- Không sửa `engineering-convention-enforce` để đọc `structure.json` (plugin khác; ghi vào follow-up).
- Không mở rộng stack ngoài Java/Python; Gradle/Kotlin/Node/.NET vẫn dừng và báo.
- Không tự chạy `aip install`/`update` và không push.

## Ràng buộc
- Tiếng Việt có dấu, UTF-8 không BOM, LF; code, khoá JSON, tên file tiếng Anh.
- Mọi `.md` mới trong `plugins/` (kể cả `templates/structure/`) không được chứa câu "duyệt diff trước (khi) commit" hay "dừng … duyệt diff" (cách nhau ≤ 40 ký tự) ngoài thư mục skill thuộc allowlist (`test/contract/30-templates.contract.mjs:216-232`); `backend-init`, `backend-implement`, `backend-refactor` không thuộc allowlist.
- Contract `57` cấm tên riêng của project nguồn trong `plugins/`; fixture và ví dụ dùng domain trung tính (`billing`, `order`).
- Script Node không phụ thuộc, không gọi mạng, không đọc file ngoài tham số dòng lệnh, không in giá trị file cấu hình.
- Không có Node trên project đích thì skill ghi `not_run` kèm lý do cho `check-*` và kiểm tay; trang HTML có ô "nhập JSON" nên không cần script để mở.
- Sửa nội dung chiếu thì bump `plugins/backend/.manifest.json` rồi `node cli/lib/versions.mjs --lock` (Version gate trong `CLAUDE.md`).

## Kiểm thử
| AC | Tầng | Cách |
|---|---|---|
| AC1.2, AC2.2, AC3.3, AC4.1, AC4.3, AC4.4 | Đơn vị | `test/structure-tool.test.mjs`, fixture trong thư mục tạm, tham số hoá ca lỗi |
| AC4.2 (a) | Đơn vị | hàm thuần nạp bằng `node:vm`; vòng JSON ↔ cây |
| AC4.2 (b) | Thủ công | mở `editor.html` trên trình duyệt, thêm/đổi tên/xoá/xuất; chưa tự động hoá |
| AC1.1, AC3.1, AC2.1 | Eval (tốn phí, thủ công) | `node scripts/eval-run.mjs --plugin backend --case "migrate-arch-*" --scaffold --max-cost-usd 4`; mốc cũ khoảng 0,7 USD mỗi case (`evals/baseline/backend.json`), ước 3–4 USD cho 3 case mới × 3 lượt `[Inference]` |
| AC1.3, AC1.4, AC2.3, AC2.4, AC2.5, AC3.4, AC4.6 | Đọc + grep | lệnh ghi trong từng AC |
| AC3.2 | Thủ công | một project Java rỗng, một project Python rỗng |
| AC5.1–AC5.5 | Hợp đồng | `node test/validate.mjs --build`, `node scripts/routing-score.mjs`, `node scripts/eval-baseline.mjs coverage`, `ls build/*/…` |
| AC5.6 | Toàn bộ | `npm test` |

Test mới đặt ở tầng thấp nhất bắt được lỗi (script thuần); không thêm test kiểm chữ trong `SKILL.md` ngoài ngưỡng số.

## Để builder quyết
Builder check đã chạy ngày 2026-12-09 (một subagent mới đọc `design.md`, 9 câu hỏi: 2 nhóm "đã trả lời" hoặc sửa thẳng (mâu thuẫn thời điểm ghi `structure.json` → D11; thiếu `calc:` ở AC5.2), 4 nhóm "nhỏ" (D7, D8, D10, D12), 3 nhóm "của người dùng" (câu 8–10); D9 đến từ phép đo `haiku`, không từ builder check); không chạy lại sau khi người dùng trả lời.
- Ngưỡng 15 hàng mỗi lô (đang là quyết định của agent, chưa có số đo; nới/siết khi thử trên project thật).
- Bố cục CSS của trang, có kéo-thả hay không (tối thiểu: nút).
- Có dùng `FreezingArchRule` của ArchUnit để đưa rule lên lô 0 hay không `[Unverified]` (cần tra tài liệu ArchUnit trước khi dùng); mặc định G4 ở cuối.
- Tên file/hàm trong `structure-tool.mjs`; thứ tự đối số.
- Gradle: có thêm đoạn `testImplementation` vào README rule hay không.
- `backend-code-review` có đọc `structure.json` để soát file mới đặt sai chỗ hay không (không nằm trong AC; đề xuất làm sau).

## Rủi ro và câu hỏi mở
**Rủi ro**
- `haiku` quét sai ở repo lớn hoặc đa ngôn ngữ: giảm bằng `check-scan`, lấy mẫu 5 cạnh, leo `sonnet`; vẫn có thể sót module `[Inference]`.
- Trang HTML mở từ `file://`: `[Unverified]` Clipboard API có thể bị chặn; vì vậy có ô văn bản và nút tải file làm đường dự phòng.
- Adapter và `sharedAssets` (đã xác minh 2026-12-09, không còn rủi ro): `cli/lib/plugins.mjs:217-227` biến mỗi path của `sharedAssets` thành một `dirAssets` (đích = basename), `adapters/_shared/lib.mjs:75-88` (`assetFiles`) phát một entry `copyDir` cho từng thư mục đó, và cả bốn adapter đều gọi `skillFiles`/`assetFiles` (claude, codex, cursor trực tiếp; antigravity qua `workflowDocPath` ở `lib.mjs:198-201`). `copyDir` ở `cli/lib/write.mjs:9-16` đệ quy, không lọc phần mở rộng. Chạy `node cli/build.mjs --target all`: `templates/architecture` (có `architecture-guide.html`) nằm cạnh `SKILL.md` ở cả bốn build; `.mjs` và thư mục lồng nhau cũng ship ở cả bốn (`plan-execution/scripts/task-brief.mjs`, `backend-init/templates/docs/requests/_TEMPLATE/`). Kết luận: không cần sửa adapter; AC5.5 chỉ sửa đường dẫn (antigravity ở `docs/workflow/<id>/`, không ở `skills/`) và thêm `sharedAssets` cho `backend-init`. Chưa chạy với một file `.mjs` nằm đúng trong `templates/` (thư mục đó chưa có), nên đây là suy từ mã và từ hai ca tương đương đã có, không phải từ chính đường dẫn mới.
- Trùng phần kiểm kê module với `engineering-codebase-onboarding` (`inventory-modules.mjs`): chấp nhận để hai plugin độc lập; gom lại là việc sau.
- Đổi tên package có thể lệch component scan, entity scan, tên class trong JSON (nêu ở assessment tiêu chí 4): chưa có bước kiểm ngoài test và boot; nên thêm ở một request riêng.
- Sửa `backend-init` đổi hợp đồng "chỉ scaffold tài liệu": project đã cài bản cũ cần `aip update` để nhận.

**Câu hỏi mở (gom một lượt; mỗi câu kèm phương án đề xuất; đánh số tiếp từ Q7)**
Câu 1–7 đã được người dùng chốt ngày 2026-12-09 (xem Q1–Q7 ở mục "Quyết định đã chốt"); chỉ còn ba câu dưới.

Ba câu dưới từ builder check (2026-12-09); mỗi câu đoán sai làm đổi AC hoặc phạm vi:

8. Khung Java có dựng Maven đa module không? Template Java Hexagonal là 6 module Maven, Onion 5 (`java-hexagonal-ddd.template.md:5,11,36`), mỗi module một `pom.xml`, còn schema ở AC4.3 chỉ có cây node. AC3.2 đòi "test kiến trúc xanh trên khung rỗng" nên cần build file. Đề xuất: node có thêm `kind` ∈ `module|package` (mặc định `package`); Java hexagonal/onion sinh node `kind: module` kèm `pom.xml` con tối giản (parent + dependency theo template, không code nghiệp vụ); AC3.2 chạy `mvn -q test` nếu có Maven, không có thì `not_run`. Phương án khác: chỉ dựng cây package trong một module, lệch template. `[Unverified]` ArchUnit 1.x có thể báo đỏ khi rule không có class nào để kiểm; cần tra tài liệu ArchUnit trước khi chốt AC3.2.
9. Rule G4 sinh theo `structure.json` hay chép tĩnh? Người dùng được đổi tên, thêm, xoá node tầng trên trang HTML, còn file trong `structure/rules/` cố định theo tầng của template. Đề xuất: chép tĩnh theo `arch`, chỉ thay `basePackage`; `check-structure` cảnh báo (không chặn) khi cây thiếu hoặc đổi tên tầng gốc chuẩn của `arch`; thêm hoặc đổi node con dưới tầng thì tự do. Phương án khác: sinh rule từ cây (cần bộ sinh cho cả ArchUnit và import-linter, ngoài phạm vi request này). Nếu sai: G4 đỏ oan với cây hợp lệ, hoặc xanh dù vi phạm cây người dùng chốt.
10. AC2.1 (`migrate-arch-asks-target` từ 1/3 lên ≥ 2/3) không có thay đổi nào ở bước 3 đỡ cho nó: luồng ghi bước 3 là "giữ". Đề xuất: đổi AC2.1 thành "không tụt dưới mốc 1/3 và case không báo hồi quy"; ≥ 2/3 là mục tiêu theo dõi, không phải điều kiện hoàn tất (eval tốn phí, chạy sau merge, Q6). Phương án khác: thêm vào `SKILL.md` một thay đổi cụ thể ở bước 3 (cổng dừng chờ chọn, nêu rõ không đọc tiếp khi chưa có lựa chọn) rồi giữ ≥ 2/3.

## Ruling đã phán khi thực thi
- Task 1 AC4.7: command/query hiểu là con trực tiếp của node application (cách A); cây Maven nhiều module có node trung gian chỉ bị WARN nhiễu, không chặn.
- Nhánh: phiên chạy trên `claude/be-migrate-arch-1efd7e` thay cho `feature/<slug>` (không phải nhánh protected).
- Mapper web: `java-hexagonal-ddd.template.md:330` và `java-hexagonal-clean-cqrs.template.md:282` viết mapper chỉ sống ở infrastructure, lệch DtoMapper ở `webapi` của chính template (:93, :290; CQRS :89-98); rule ArchUnit Hexagonal và CQRS theo `webapi` hoặc `infrastructure`, template chưa sửa (xem F5). Nếu sai: rule đỏ giả hoặc lỏng ở mapper web.
- AC4.5 viết nhánh `feature/*` nhưng bước 6 của migrate tạo `refactor/architecture-<kiểu-đích>`; reference ghi `structure.json` khi đang ở nhánh của bước 6 (không phải main/master/dev/develop). Người duyệt chọn sửa chữ AC4.5 hoặc đổi tên nhánh ở bước 6.
- AC3.4: `backend-init` vẫn mâu thuẫn `principles.md:29-32` và `ARD.md` mục 8 (nói init ship skeleton hạ tầng chạy được; `ARD.md:267` còn nhắc "bước 0c"); hai file đó ngoài danh sách file của design nên không sửa (xem F5).
- Task 16: mở rộng `**Files:**` sang 3 file rule ArchUnit, README rule và `new-project-structure.md`; chạy tay AC3.2 (`mvn test`, JDK 21, Maven 3.9.9, ArchUnit 1.3.0) cho thấy rule mapper và slices đỏ trên khung rỗng vì `failOnEmptyShould`, nên thêm `allowEmptyShould(true)` cho hai rule đó. Nếu sai: hai rule mất kiểm khi gõ nhầm tên package, bù bằng test đỏ khi có lớp thật.
- Tự rà soát 4b: quét độc lập tìm 5 nghi vấn; 2 tái hiện được và đã sửa ở `212006eb` (backend 1.19.2): `write-block --max-lines` đứng cuối thiếu giá trị bỏ qua giới hạn, và bảng điểm vào thứ hai làm `check-mapping` thoát 1. 3 nghi vấn không sửa: `/api/orders` trong backtick báo "ngoài root" (trùng F2), virtualenv chưa gitignore làm phép thử greenfield sai (chưa tái hiện), `window.confirm` bị chặn trong iframe sandbox làm nút Xoá im lặng (chưa tái hiện).
- Review cuối: một lượt sửa duy nhất (commit `b2063c3d`) và một re-review có phạm vi, 8/8 ADDRESSED, 0 new_breakage. F2 (check-scan báo giả với route trong backtick) chọn sửa prompt quét, không đổi AC1.2; chạy lại: `node plugins/backend/templates/structure/structure-tool.mjs check-scan <scan.md> --root <project>`.

## Minor đã phân loại (2026-12-09)
- structure-tool.mjs tra ROOT_LAYERS/COMMANDS theo prototype — task 1 — sửa ngay (đã sửa b2063c3d)
- NAME_RE chưa chặn tên kết thúc bằng dấu chấm, tên thiết bị Windows, trùng tên khác hoa thường (Domain/domain) — task 1 — gộp follow-up F1 (structure-tool.mjs: chặn đầu vào và ghi file)
- writeBlock từ chối text chứa marker — task 1 — sửa ngay (đã sửa b2063c3d); phần ghi không qua file tạm và trộn CRLF/LF — gộp follow-up F1 (structure-tool.mjs: chặn đầu vào và ghi file)
- test structure-tool thiếu ca biên (độ sâu 8, đúng 500 node), needle yếu, comment đầu file test nói quá phạm vi, structure-schema.md chưa ghi chữ ký và mã thoát — task 1 — bỏ: chỉ đòi thêm ca test hoặc mô tả, không nêu đầu vào làm mã sai
- test junction bỏ qua im lặng khi không tạo được junction; isMain fail-open khi realpathSync lỗi — task 1 — gộp follow-up F1 (structure-tool.mjs: chặn đầu vào và ghi file)
- Task 1 F2 tên node, F4 đệ quy sâu RangeError, F5 markdown tự validate — task 1 — gộp follow-up F1 (structure-tool.mjs: chặn đầu vào và ghi file); phần ca biên test: bỏ như dòng trên
- check-scan báo giả với route/MIME trần trong backtick, H2 thừa sau 7 mục chuẩn, --root không tồn tại, dấu  và thư mục bắt đầu .. — task 2 — gộp follow-up F2 (check-scan và check-mapping); phần prompt dặn tránh route trần: sửa ngay (đã sửa b2063c3d)
- scan-format chỉ nêu :dòng và :dòng-dòng, dạng :L12 và :12,15 vẫn báo giả; seen dùng chuỗi gốc có hậu tố — task 2 — gộp follow-up F2 (check-scan và check-mapping)
- editor: đổi tên trùng anh em, node mới không tự chọn, nhãn role, focus-visible, aria-label, nút Sao chép/Tải chưa thử tay trên máy thật, ô JSON là nguồn của Sao chép/Tải — task 2 — gộp follow-up F3 (editor HTML: bàn phím, trạng thái, kiểm tay)
- check-mapping tách ô bằng split('|') không xét backtick, bảng rỗng vẫn exit 0, khoá lô chưa chuẩn hoá (1 và 01) — task 3 — gộp follow-up F2 (check-scan và check-mapping)
- render không bọc writeAtomic/ensureAipIgnore bằng try/catch, ensureAipIgnore chạy sau writeAtomic, lastIndexOf('.aip') không khớp .AIP — task 4 — gộp follow-up F1 (structure-tool.mjs: chặn đầu vào và ghi file)
- editor: state.closed theo đường dẫn mất khi đổi tên, node lá chưa chọn được bằng bàn phím, chưa đặt kind module trên trang, thiếu test render với role dài — task 5 — gộp follow-up F3 (editor HTML: bàn phím, trạng thái, kiểm tay)
- OnionArchitectureTest/CqrsArchitectureTest mapperChiONgoai chưa đối chiếu template; ArchUnit chưa chạy thật — task 6 — sửa ngay (đã sửa b2063c3d): Cqrs theo webapi và ArchUnit chạy thật ở Task 16 (71931429)
- backend-migrate-architecture/README.md còn nói references/ chứa ArchUnit — task 7 — sửa ngay (đã sửa ở Task 10)
- lint-imports chưa chạy thật (không Python), include_external_packages dựa trên tài liệu import-linter — task 7 — gộp follow-up F4 (chạy thật lint-imports trên máy có Python)
- scan-and-mapping.md cột Mới ghi "theo structure.json" — task 8 — sửa ngay (đã sửa, grep không còn); AC4.5 lệch nhánh feature/* — gộp follow-up F5 (mâu thuẫn tài liệu cần người dùng quyết)
- SKILL.md bước 1 greenfield dừng ở G1 mà không nêu backend-init — task 9 — sửa ngay (đã sửa 9884a697)
- new-project-structure.md: billing-web-api làm ví dụ chung cho cả ba kiểu; principles.md:29-32 và ARD.md mục 8 mâu thuẫn — task 11 — gộp follow-up F5 (mâu thuẫn tài liệu cần người dùng quyết)
- comment allowEmptyShould lặp 4 lần trong 3 file rule; new-project-structure.md bước 8 gắn ngày và phiên bản ArchUnit — task 16 — bỏ: nit comment và dữ liệu chủ ý (kèm bằng chứng chạy thật)
- template Hexagonal :330 và CQRS :282 viết mapper chỉ ở infrastructure; câu viết kèm động từ ở scan-format chưa nói rõ ngoài backtick — review cuối — gộp follow-up F5 (mâu thuẫn tài liệu cần người dùng quyết); test hồi quy chưa phủ vế COMMANDS: bỏ (đã có test cho ROOT_LAYERS cùng cơ chế)
- check-mapping không kiểm sự có mặt của danh sách điểm vào; dòng 110 SKILL.md dài hơn các dòng quanh — tự rà soát bước 3 — gộp follow-up F2 (check-scan và check-mapping); phần dòng dài: bỏ (nit định dạng, không đổi hành vi)

## Minor còn mở
Không còn: mọi minor đã phân loại ở trên. Auditor hoãn thêm: `--out`/`--from` không bị chặn đường dẫn ngoài root và ReDoS ở `toMarkdown` với role rất dài — gộp follow-up F1; `allowEmptyShould` che việc đổi tên package, Python `root_package` khác template (`src`) chưa kiểm — gộp follow-up F4.
