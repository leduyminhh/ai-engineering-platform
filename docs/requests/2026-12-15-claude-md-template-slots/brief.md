# Brief: Chuẩn hoá lại template CLAUDE.md của `aip init` (thêm slot nội dung project)
- Ngày: 2026-12-15
- Trạng thái: approved

## Vấn đề và loại việc
Feature nhỏ trên nội dung chiếu ra (template), không đổi code CLI. Hai template `templates/init-minimal/CLAUDE.md`
(`aip init`, 29 dòng) và `templates/init/CLAUDE.md` (`aip init --full` và mọi skill `*-init`, 33 dòng), trần 35 (contract
`test/contract/30-templates.contract.mjs` mục 5e). Sau request `2026-12-04-claude-md-template` template chỉ còn: Project
(1 câu), Lệnh (build/test/lint), Quy ước riêng, Skill, Đặt chỉ dẫn ở đâu, Bảo trì. Thiếu các slot mà một project mới cần
ghi để agent làm đúng ngay phiên đầu.

Điểm đặc biệt: mỗi dòng template nạp vào context ở mọi phiên của project đích (cộng với khối baseline `AGENTS.md` qua
`@AGENTS.md`), nên thêm slot phải đổi lấy dòng hướng dẫn cho người.

## Vì sao bây giờ và thành công trông thế nào
- Lệch nội bộ: rule 1 của baseline (`core/agents/AGENTS.template.md`) nói "paths `CLAUDE.md` marks as protected" nhưng
  template không có chỗ ghi các path đó.
- Mục Testing của baseline nói "use the project's affected-tests script if it ships one"; template không có slot cho script đó.
- Hai link chết trỏ "mục Onboarding" đã bị xoá khỏi `templates/init/CLAUDE.md`: `templates/init/README.md` (kèm chữ
  `HỎI` viết hoa) và `plugins/engineering/skills/engineering-codebase-onboarding/SKILL.md:13`.

Thành công: hai template có đủ slot Project, Lệnh mở rộng, Bản đồ code, Không sửa, Quy ước riêng, Skill, Bảo trì (gọn);
vẫn ≤ 35 dòng; contract 5e cập nhật theo cấu trúc mới và xanh; `npm test` xanh; không còn link chết tới "mục Onboarding".

## Goal, non-goal, anti-goal
Goal:
- Thêm slot **Bản đồ code** (thư mục → vai trò, luồng chính, điều chỉ thấy khi đọc nhiều file).
- Thêm slot **Không sửa** (path sinh tự động/vendor/protected, kèm cách thay: sửa nguồn nào, chạy lệnh sinh nào).
- Mở rộng **Lệnh**: runtime, cài, chạy dev, chạy một test, test bị ảnh hưởng (bên cạnh build/test/lint).
- Rút "Đặt chỉ dẫn ở đâu" + "Bảo trì" (~9 dòng) còn ≤ 3 dòng, giữ ý: luật chặn được → hook; `CLAUDE.local.md` +
  `.gitignore`; sai lặp lại → thêm luật; dòng thừa hoặc `<…>` chưa điền → xoá; trần 35 dòng.
- Một dòng gợi ý cách điền placeholder lần đầu (xem Phần đoán).
- Sửa hai link chết trỏ "mục Onboarding", bỏ chữ viết hoa nhấn mạnh trong README template.
- Cập nhật contract 5e (AC5.1/AC6.1 hiện đòi mục "Đặt chỉ dẫn ở đâu" đủ bốn vị trí và câu `@import`) theo bản rút, và
  thêm kiểm có mặt các mục mới (Bản đồ code, Không sửa, dòng "một test" ở Lệnh).
- Đổi living spec `docs/specs/cli-wizard/spec.md` R10 (đang ghim mục "Đặt chỉ dẫn ở đâu" và "Bảo trì"); design ghi
  `## Ảnh hưởng spec` R10 (đổi).
- Bump version: plugin nào chiếu ra `templates/init/` thì bump (`cli/lib/plugins.mjs:213-215` ship nó vào mọi skill
  `*-init`: backend, frontend, data), thêm core nếu nội dung core đổi; rồi `node cli/lib/versions.mjs --lock`.

Non-goal:
- Không đổi `init.mjs` (không tự dò lệnh từ `package.json`/`pom.xml`/`pyproject.toml`).
- Không đổi khối baseline `AGENTS.template.md`.
- Không ghi lại CLAUDE.md của các project đã init (init không ghi đè CLAUDE.md có sẵn; người dùng tự chép slot mới).

Anti-goal:
- Không nới trần 35 dòng và trần tổ hợp 200 dòng. Trần tổ hợp ký tự (AC1.3, `30-templates.contract.mjs:202-203`) nâng
  13.000 → 13.500: người dùng chốt ngày 2026-12-15 vì hiện chỉ còn dư 133 ký tự (bản `--full`: 11.384 + 1.483 = 12.867).
- Không lặp luật cứng của baseline (contract AC2.3: không `main/master`, `.env`, `co-authored-by`).
- Không thêm từ viết hoa/in đậm nhấn mạnh (contract dòng nhấn mạnh).

## Hiện trạng và tham khảo đã thấy
Đã xem: `templates/init/CLAUDE.md`, `templates/init-minimal/CLAUDE.md`, `templates/init/README.md`, `cli/lib/init.mjs`
(CLAUDE.md có sẵn chỉ được thêm `@AGENTS.md`, không ghi đè), `test/contract/30-templates.contract.mjs:89-140`,
`test/init.test.mjs:131` (bản minimal phải khớp byte file được ghi), `docs/requests/2026-12-04-claude-md-template/design.md`
(quyết định cũ: hướng A, ngân sách 165 + 35, mục "Đặt chỉ dẫn ở đâu", "Bảo trì"), registry orchestrator.
Chưa xem: CLAUDE.md thật của các project đã chạy `aip init`; tài liệu Claude Code về `/init` và cách nạp CLAUDE.md
(không đi xem web).

Khung dự kiến (bản minimal, ~31 dòng; bản `--full` thêm mục Tài liệu 3 dòng → ~34):

```
# CLAUDE.md
@AGENTS.md
<1 dòng: baseline ở AGENTS.md, file này chỉ giữ quy ước riêng>
## Project        — 1 câu: làm gì, cho ai
## Lệnh           — runtime · cài · dev; build · lint · test · một test · test bị ảnh hưởng
## Bản đồ code    — `<thư mục>` → vai trò; luồng chính; điều phải đọc nhiều file mới thấy
## Không sửa      — `<path sinh tự động/vendor>` → sửa `<nguồn>` rồi chạy `<lệnh sinh>`
## Quy ước riêng  — lint đỏ → sửa rồi commit; <luật cụ thể, cấm thì nêu cách thay>
## Tài liệu       — (chỉ --full) project-knowledge/, docs/requests/, docs/decisions/
## Skill          — git-workflow khi commit/push/...; chưa có skill → hỏi trước khi aip install
## Bảo trì        — ≤ 3 dòng: hook / CLAUDE.local.md + .gitignore / thêm-xoá luật, ≤ 35 dòng, cách điền lần đầu
```

## Hướng đã cân nhắc
- **A (chọn): thêm 3 slot, rút mục meta, giữ trần 35.** Đủ nội dung cho phiên đầu, không tăng context. Đánh đổi: hướng
  dẫn cho người còn ít dòng; phải sửa contract AC5.1/AC6.1.
- B (loại): thêm slot, nới trần lên 50 và giữ mục meta. Loại vì tăng context mỗi phiên cho phần chỉ người đọc.
- C (loại): chỉ thêm slot "Không sửa" để vá lệch rule 1. Loại vì bỏ phần giá trị nhất (bản đồ code, lệnh một test).
- Điền placeholder: chọn giữ template + dòng gợi ý; loại hướng `init.mjs` tự dò lệnh (thêm code + test, dễ đoán sai).
- Link chết README: gom vào request này thay vì tách riêng.

## Quyết định của agent
- Câu mở ("Claude hay làm sai gì ở project đã init") không được trả lời: agent dựng slot theo lệch nội bộ và thực hành
  chung, chưa dựa trên lỗi quan sát ở project thật.
- Gom thêm link chết ở `engineering-codebase-onboarding/SKILL.md:13` (cùng loại lỗi với README người dùng đã đồng ý sửa).
- Tên mục "Không sửa" và "Bản đồ code" do agent đặt; design có thể đổi tên.
- Builder check (2026-12-15), các câu agent tự quyết:
  - `backend-init` ghi khối `structure` (≤ 8 dòng: stack, kiến trúc, `basePackage`) vào `CLAUDE.md` bằng `write-block`
    (`plugins/backend/skills/backend-init/references/new-project-structure.md` bước 11). Slot "Bản đồ code" không lặp
    khối đó: design nêu cách hai thứ sống chung (vd placeholder ghi "có khối `structure` thì chỉ ghi luồng chính"). Trần
    35 dòng chỉ đo file template, như contract hiện tại; khối do skill ghi sau không tính.
  - Bản `--full` giữ dòng trỏ `project-knowledge/code-convention.md` + ADR (rule 3 baseline dựa vào file này).
  - `phạm-vi: code-be` giữ như brief request 2026-12-04 (việc có sửa contract test JS; registry `workflow-feature` chỉ
    nhận phạm vi code).

## Phần đoán
- [giả định] Phần agent khó tự suy nhất và đáng ghi vào CLAUDE.md là bản đồ code + lệnh chạy một test (suy từ thực hành
  chung, chưa đo trên project thật).
- [giả định] Skill `engineering-codebase-onboarding` giúp điền placeholder lần đầu; thực tế skill này ghi README module và
  `project-knowledge/`, không ghi CLAUDE.md.
- [giả định] Contract 5e chỉ cần đổi điều kiện AC5.1/AC6.1; các test khác không ghim câu chữ của hai mục meta.

## Định tuyến
loại-việc: feature
phạm-vi: code-be
đầu-ra-mong-đợi: design và plan đã duyệt rồi hai template CLAUDE.md mới (≤ 35 dòng, thêm Bản đồ code, Không sửa, Lệnh mở rộng), contract 5e cập nhật, hai link chết đã sửa, npm test xanh
rủi-ro: contract 5e và spec R10 ghim cấu trúc mục meta; vượt trần 35 dòng hoặc 13.500 ký tự khi thêm slot; trùng nội dung với khối structure của backend-init; project đã init không nhận template mới
ứng-viên-route: [workflow-feature]
route-đã-duyệt: workflow-feature
