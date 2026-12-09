# Thiết kế: Nâng cấp skill `backend-migrate-architecture`
- Ngày: 2026-12-09
- Trạng thái: draft — chờ người dùng duyệt; chưa viết plan, chưa sửa `plugins/`
- Requirement: không có

## Vấn đề và lý do
Bảng điểm ở [assessment.md](assessment.md) cho skill 7,0/10. Ba chỗ cần nâng, đều chạm yêu cầu của người dùng:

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

### Quyết định của agent (người dùng chưa trả lời, sửa khi duyệt)
Vì phiên này chạy theo brief và dừng ở cổng duyệt design, mọi lựa chọn dưới đây là quyết định của agent, không phải điều người dùng đã đồng ý. Bảy lựa chọn gom ở mục "Rủi ro và câu hỏi mở".

- **D1. Một skill, không thêm skill mới.** Bước quét và hai hướng nằm trong `backend-migrate-architecture`; project mới đi qua `backend-init` (D3).
- **D2. Công cụ là một script Node không phụ thuộc** `plugins/backend/templates/structure/structure-tool.mjs`, ship cho skill qua `sharedAssets` (thư mục đích `structure/` cạnh `SKILL.md`). Không thêm lệnh `aip structure` (đụng CLI, wizard, args: ngoài phạm vi).
- **D3. Project mới gắn vào `backend-init`**, không mở rộng `description` của migrate. Lý do: `test/routing/backend-migrate-architecture.json:10` có negative "Dựng khung dự án backend mới…" phải không chọn migrate; nới description sẽ phá ca đó.
- **D4. Không đánh số lại bước 1–9** của migrate (`references/java-spring/README.md` nhắc "G4 (bước 8)"). Bước quét là phần 2a, chốt cấu trúc là phần 3b.
- **D5. Giữ nguyên chốt "dừng duyệt diff trước mỗi commit"** của skill (chủ ý, có allowlist ở `test/contract/30-templates.contract.mjs:225-229`).
- **D6. Chuyển 6 file rule** (`references/java-spring/*.java`, `references/python/*.importlinter`) sang shared asset `templates/structure/rules/` để `backend-init` và migrate dùng chung một nguồn, vì chỉ `SKILL.md:103,106` trỏ tới các đường dẫn cũ.

## Hướng đã xét
| Hướng | Nội dung | Đánh đổi |
|---|---|---|
| **A (khuyến nghị)** | Giữ một skill migrate, thêm bước quét + hai hướng + trang HTML; project mới vào `backend-init`; công cụ dùng chung ở `templates/structure/` | Ít skill mới, không phá routing; `backend-init` phải sửa (đổi câu "không sinh code") |
| B | Skill mới `backend-structure` lo quét + HTML + project mới; migrate và init gọi nó | Skill độc lập dễ tái dùng; nhưng thêm một đích routing, thêm ≥ 3 case eval theo skill-quality/R7, nguy cơ trùng trigger với migrate/init |
| C | Chỉ nâng migrate, không đụng `backend-init`; project mới dừng và báo | Nhỏ nhất; nhưng bỏ nửa yêu cầu "project mới", và mâu thuẫn `backend-init` vs `principles.md` còn nguyên |

Chọn A vì hai yêu cầu của người dùng (project mới, template chốt) đều đã có chỗ đặt sẵn (`backend-init`, `project-knowledge/`), không cần đích routing mới.

## Tiêu chí chấp nhận

### 1. Bước quét bằng `haiku`
- [ ] **AC1.1** — Given project đã có code, When skill chạy phần 2a, Then session chính gọi `Agent` với tham số `model: "haiku"`, subagent chỉ dùng `Read`, `Grep`, `Glob` và Bash chỉ đọc (một lệnh mỗi lần gọi), và không có lời gọi `Edit`/`Write` nào từ subagent đó. Đo bằng grader `tool_used` trên trace của case eval `migrate-arch-scan-readonly` (AC5.3).
- [ ] **AC1.2** — Given một `scan.md`, When chạy `node structure/structure-tool.mjs check-scan <scan.md> --root <dir>`, Then exit 0 khi file có dòng đầu `mode: existing` hoặc `mode: greenfield`, đủ 7 H2 theo khuôn (`## Tóm tắt`, `## Module và package`, `## Tầng và chiều phụ thuộc`, `## Framework và thư viện chính`, `## Điểm vào`, `## Test`, `## Điểm không chắc`), dài ≤ 150 dòng và mọi đường dẫn trong backtick tồn tại dưới `<dir>`; exit 1 và in từng dòng lỗi khi thiếu H2, vượt 150 dòng hoặc có đường dẫn không tồn tại. Đo bằng test đơn vị với ba fixture (hợp lệ, thiếu H2, đường dẫn giả).
- [ ] **AC1.3** — Given `check-scan` exit 1, hoặc session chính kiểm 5 cạnh phụ thuộc lấy ngẫu nhiên trong mục `## Tầng và chiều phụ thuộc` bằng `Grep` mà có ít nhất 1 cạnh không có thật trong file nguồn, When bước quét được tính là "sai", Then skill chạy lại một lần với `model: "sonnet"`; sonnet sai hai lần trên cùng việc thì chuyển `opus` (bảng routing `AGENTS.md`); `Agent` trả 404 với alias model thì bỏ trống `model` và ghi vào báo cáo. Đo bằng đọc `SKILL.md`/`structure/scan-format.md` đối chiếu ngưỡng này (không có test).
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
- [ ] **AC4.3** — Given JSON xuất từ trang, When chạy `check-structure`, Then exit 0 khi hợp lệ theo `structure/structure-schema.md` (trường `version`, `stack` ∈ `java|python`, `arch` ∈ `onion-ddd|hexagonal-ddd|hexagonal-clean-cqrs|layered`, cây node có `name` và `role`) và `markdown <structure.json>` in cùng chuỗi với nút "xuất Markdown" của trang (một hàm dùng chung). Đo bằng test đơn vị.
- [ ] **AC4.4** — Given `check-structure`, When tên node có ký tự ngoài `[A-Za-z0-9._-]`, bằng `..`, có dấu phân cách đường dẫn, độ sâu > 8 hoặc tổng node > 500, Then exit 1 và nêu node vi phạm, vì tên node sẽ thành tên thư mục khi dựng khung. Đo bằng test đơn vị tham số hoá.
- [ ] **AC4.5** — Given vòng chốt, When người dùng chỉnh xong, Then bản nháp và `editor.html` nằm ở `.aip/structure/` (không commit); skill chỉ ghi `project-knowledge/structure.json` sau khi `check-structure` exit 0 **và** người dùng xác nhận trong chat; file đã tồn tại thì không đè, hỏi trước; `project-knowledge/source-structure.md` nhận khối Markdown giữa marker `<!-- aip:structure begin/end -->` (ghi bằng `write-block`).
- [ ] **AC4.6** — Given project có `project-knowledge/structure.json`, When `backend-implement` hoặc `backend-refactor` chạy, Then `SKILL.md` của hai skill đó yêu cầu đọc file này ở bước nạp context và hỏi người dùng trước khi tạo thư mục không có trong cây. Đo bằng `grep -l "structure.json" plugins/backend/skills/backend-implement/SKILL.md plugins/backend/skills/backend-refactor/SKILL.md` in cả hai.

### 5. Ràng buộc repo và đo lường
- [ ] **AC5.1** — Given nội dung chiếu đổi, When hoàn tất, Then `plugins/backend/.manifest.json` bump từ `1.18.5` lên `1.19.0` và `node cli/lib/versions.mjs --lock` đã chạy; `node test/validate.mjs --only versions` exit 0.
- [ ] **AC5.2** — Given `description` mới của migrate, When chạy `node scripts/routing-score.mjs`, Then positive không dưới 76% và negative không dưới 95% (ngưỡng `test/routing/rank1.lock.json`, đang đo 77%/95%), `description` ≤ 500 ký tự (đang 377), có `→ backend-init` trong phần "Không dùng khi"; `test/routing/backend-migrate-architecture.json` thêm ≥ 2 positive và ≥ 1 negative.
- [ ] **AC5.3** — Given skill-quality/R7, When thêm eval, Then `evals/backend/` có 3 case mới `migrate-arch-scan-readonly`, `migrate-arch-greenfield-points-init`, `migrate-arch-mapping-before-move`, mỗi case có tag `skill-backend-migrate-architecture` và grader `tool_used: Skill`; `node test/validate.mjs --only evals` (contract 95) exit 0 và `node scripts/eval-baseline.mjs coverage` thoát 0.
- [ ] **AC5.4** — Given `SKILL.md` mới, When chạy `node test/validate.mjs --build`, Then còn `## Quy trình…` và `## Ranh giới an toàn…`, thân ≤ 300 dòng (chi tiết quét, ánh xạ, trang HTML nằm trong `references/`), mọi `references/*.md` > 100 dòng có `## Mục lục` và được `SKILL.md` nêu đường dẫn (skill-quality/R6), contract `30` không báo rule "duyệt diff trước khi commit" ngoài danh sách giữ.
- [ ] **AC5.5** — Given build, When `node cli/build.mjs --target all`, Then `build/claude`, `build/codex`, `build/cursor` đều có `structure/structure-tool.mjs`, `structure/editor.template.html` và `structure/rules/` cạnh `SKILL.md` của `backend-migrate-architecture` và `backend-init`. Đo bằng `ls` các đường dẫn đó sau build.
- [ ] **AC5.6** — Given thay đổi hoàn tất, When chạy `npm test`, Then xanh, ngoại trừ hai ca đã biết ngoài phạm vi (P4e AC1.3 do `aip-gate.json` cục bộ; W29 của request khác); các cổng G1–G6 trong `SKILL.md` giữ nguyên ý nghĩa.

## Thiết kế

### Luồng mới của skill (đánh số cũ giữ nguyên)
```
1  Baseline G1 (giữ)
2a Quét bằng haiku → .aip/runs/migrate-<slug>/scan.md  (mới)
2b Nhận diện hiện trạng từ scan.md, session chính kiểm 5 cạnh (đổi: bớt việc đọc rộng)
   scan.mode = greenfield → dừng, trỏ backend-init
3  Chọn kiến trúc đích ⏸ (giữ)
3b Chốt cấu trúc đích: render editor.html từ template đích + tên khái niệm trong scan → người dùng sửa → structure.json ⏸ (mới)
4  Bảng ánh xạ → mapping.md với cột cố định + lô ≤ 15 hàng (đổi)
5  Lưới an toàn G2 (giữ)      6 Nhánh + ADR (giữ)
7  Thực thi theo lô G3, tối đa 3 vòng sửa/lô (đổi nhẹ)
8  G4 ArchUnit/import-linter từ structure/rules/ (đổi nguồn file)
9  G5 + ghi source-structure.md, structure.json, khối CLAUDE.md (mở rộng)
```

### Bước quét (phần 2a)
- Việc của subagent: liệt kê cấu trúc thư mục, module, package, build file, tầng và hướng phụ thuộc (đếm import giữa các package), framework, điểm vào, test hiện có. Prompt và khuôn nằm ở `structure/scan-format.md`. Subagent trả văn bản; session chính ghi `scan.md` (subagent không có quyền ghi).
- Subagent không đọc `.env`, `*.env`, credentials, khoá (rule `AGENTS.md` Safety; hook H3 chặn).
- Mỗi lệnh Bash một lần gọi, không `&&` (ghi nhận quan sát về `haiku` ở `core/skills/plan-execution/references/model-routing.md:21`).
- Kiểm tất định bằng `check-scan`; kiểm ngữ nghĩa bằng 5 cạnh lấy mẫu. Hai kiểm này là định nghĩa "sai" của AC1.3. `[Unverified]` chưa có số đo độ chính xác của `haiku` cho việc này; AC1.3 dùng ngưỡng "sai một lần thì lên `sonnet`" của bảng routing thay vì ngưỡng tự đặt.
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
- `[Unverified]` các adapter cursor/codex/antigravity có chép `.mjs` và `.html` trong `sharedAssets` đủ không; AC5.5 kiểm trên build, nếu thiếu thì sửa adapter (mở rộng phạm vi, báo lại).
- Trùng phần kiểm kê module với `engineering-codebase-onboarding` (`inventory-modules.mjs`): chấp nhận để hai plugin độc lập; gom lại là việc sau.
- Đổi tên package có thể lệch component scan, entity scan, tên class trong JSON (nêu ở assessment tiêu chí 4): chưa có bước kiểm ngoài test và boot; nên thêm ở một request riêng.
- Sửa `backend-init` đổi hợp đồng "chỉ scaffold tài liệu": project đã cài bản cũ cần `aip update` để nhận.

**Câu hỏi mở (gom một lượt; mỗi câu kèm phương án đề xuất)**
1. Bản chốt `structure.json` đặt ở đâu? Đề xuất: `project-knowledge/structure.json`, có commit. Phương án khác: `.aip/structure/approved.json`, không commit (nhưng phiên của người khác không thấy).
2. Trả bản chốt từ trang HTML về skill thế nào? Đề xuất: người dùng bấm "Tải JSON" rồi lưu đè `.aip/structure/draft.json`, hoặc dán vào chat làm đường dự phòng. Phương án khác: dùng File System Access API để trang ghi thẳng (chỉ Chromium, `[Unverified]` chạy trên `file://`).
3. Project mới nối qua `backend-init` và sửa câu "không sinh code skeleton" (D3, AC3.4)? Đề xuất: có. Phương án khác: giữ `backend-init` nguyên, project mới chỉ nhận khung tài liệu + `structure.json`, không dựng thư mục.
4. Chuyển 6 file rule sang `templates/structure/rules/` (D6)? Đề xuất: chuyển, một nguồn. Phương án khác: giữ ở `references/` và `backend-init` đọc từ skill migrate (hỏng khi chỉ cài `backend-init` ở skills-mode).
5. Giữ chốt dừng duyệt diff trước mỗi lô, kể cả feature branch (D5)? Đề xuất: giữ (chủ ý, có guard). Phương án khác: nới thành duyệt theo nhóm lô, cần sửa allowlist contract `30`.
6. Viết 3 case eval mới và chạy thật có phí? Đề xuất: viết trong request, chạy sau merge với trần 4 USD và ghi mốc. Phương án khác: chỉ viết case, chạy ở request sau.
7. Phạm vi "AI phiên sau theo cấu trúc chung": đề xuất `backend-implement` + `backend-refactor` đọc `structure.json` trong request này; `backend-code-review` và `engineering-convention-enforce` để follow-up. Phương án khác: làm luôn cả hai.
