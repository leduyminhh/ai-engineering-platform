# Requirement: floor tĩnh không đếm chú thích HTML khối (P10)

- Ngày: 2026-12-23
- Trạng thái: in-progress — nhánh feature/html-maintainer-notes
- Nguồn: đề xuất P10 của [assessment.md](../2026-12-22-claude56-instructions/assessment.md) (R24)

## Yêu cầu gốc

`scripts/floor-score.mjs` PHẢI đếm "chữ nạp sẵn" của các file Claude Code đọc làm chỉ dẫn mà không tính chú thích HTML dạng khối, vì chú thích đó không vào ngữ cảnh.

## Bối cảnh

- Hiện trạng: `floor-score.mjs:15-17` đếm toàn bộ nội dung file (xuống dòng chuẩn LF, code point). Ba thành phần đọc từ file: `baseline` (`core/agents/AGENTS.template.md`), `claudeMd` (`CLAUDE.md`), `claudeTemplates` (hai template `CLAUDE.md`). Chú thích HTML khối chỉ có ở `baseline`: hai marker `<!-- AI-ENGINEERING:BEGIN AGENTS_BASELINE -->` (dòng 6) và `<!-- AI-ENGINEERING:END AGENTS_BASELINE -->` (dòng 152). Đo bằng script đếm code point: mỗi marker nằm trọn một dòng, tổng 88 ký tự, 90 ký tự khi tính cả hai ký tự xuống dòng. `CLAUDE.md` của repo và hai template không có chú thích nào.
- Nguồn về hành vi của Claude Code (trang [Memory](https://code.claude.com/docs/en/memory), mục "How CLAUDE.md files load", đọc nguyên văn ngày 2026-12-23; phần cuối trang chỉ là bản tóm tắt):
  - Chú thích HTML dạng khối trong `CLAUDE.md` "are stripped before the content is injected into Claude's context"; dùng để ghi chú cho người bảo trì "without spending context tokens".
  - "Comments inside code blocks are preserved"; mở file bằng công cụ Read thì "comments remain visible".
  - **Trang không nói** chú thích trong file nạp bằng `@path` có bị bỏ không, và không nói về `.claude/rules/`, `SKILL.md`; trang không nói chú thích nằm giữa dòng (không phải khối) xử lý ra sao.
- Quan sát tại chỗ (một lần, phiên này): khối chỉ dẫn của `AGENTS.md` (nạp qua `@AGENTS.md` trong `CLAUDE.md`) hiện trong ngữ cảnh của tôi không có hai dòng marker, dù file trên đĩa có (`AGENTS.md:6` và `:152`); dòng trống trước dòng `## AI Engineering Baseline` còn nguyên. [Unverified] marker bị bỏ khi file được nạp qua `@import`, kể cả dòng xuống dòng của nó (suy từ quan sát này). Đây là một quan sát trên một phiên và một phiên bản Claude Code chưa ghi, không phải cam kết của tài liệu; không biết quy tắc chính xác cho chú thích có chữ cùng dòng hoặc chú thích không đóng.
- `floor.lock.json` hiện: `baseline` 11.436, tổng 45.547 (master `f17c14da`, đo bằng `node scripts/floor-score.mjs --json`). Contract `test/contract/59-floor.contract.mjs` kiểm mỗi thành phần và tổng không vượt khoá, và kiểm `lockDecision` (hạ thì ghi, tăng thì fail).
- Ràng buộc: spec sống `skill-quality/R12` mô tả cách đo; `scripts/` không phải nội dung chiếu ra plugin nên không đổi build (xác nhận bằng `node cli/lib/versions.mjs` sau khi sửa).

## Quyết định đã chốt

Của người dùng: làm P10 (câu "Làm P10 trước"). Phạm vi cụ thể (chỉ sửa cách đếm, không chuyển ghi chú vào chú thích) là quyết định của agent, người dùng sửa ở G1 (xem `design.md`).

## Yêu cầu

- Thêm hàm xuất `stripBlockComments(text)` trong `scripts/floor-score.mjs`; ba thành phần đọc từ file đếm qua hàm này.
- Quy tắc của hàm (chọn để khớp quan sát và tài liệu, không phải quy tắc đã xác nhận của Claude Code): xuống dòng chuẩn LF; chú thích `<!-- … -->` mà dòng đầu của nó chỉ có khoảng trắng đứng trước và dòng cuối chỉ có khoảng trắng đứng sau `-->` bị bỏ cùng ký tự xuống dòng của dòng cuối (nhiều dòng thì bỏ cả khối); chú thích nằm giữa dòng có chữ khác, chú thích không đóng, và mọi thứ trong fenced code block (``` hoặc ~~~) giữ nguyên.
- Khoá `floor.lock.json` hạ theo bằng `node scripts/floor-score.mjs --lock` (không sửa tay).
- Spec sống `skill-quality/R12` ghi quy tắc đếm mới.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given `stripBlockComments` When gọi với: (a) `a\n<!-- x -->\nb\n`; (b) `a\n  <!--\nx\n-->  \nb`; (c) `a <!-- x --> b\n`; (d) một fenced code block chứa `<!-- x -->`, cho cả ``` và ~~~; (e) `a\n<!-- x\nb\n` (không đóng); (f) `a\r\n<!-- x -->\r\nb` Then kết quả lần lượt là `a\nb\n`, `a\nb`, nguyên văn, nguyên văn, nguyên văn, `a\nb`.
- [ ] **AC1.2** — Given thay đổi code chỉ ở `scripts/floor-score.mjs`, contract `59-floor`, `floor.lock.json` và spec R12 (cộng tài liệu của request) When `node scripts/floor-score.mjs --json` Then `baseline` giảm đúng 90 ký tự, các thành phần khác không đổi, tổng giảm 90 (`calc: 11436 - 90 = 11346` và `calc: 45547 - 90 = 45457`, số đo thật ghi vào `report.md`); `node scripts/floor-score.mjs --lock` hạ khoá và `node scripts/floor-score.mjs` thoát 0.
- [ ] **AC1.3** — Given contract `59-floor` When `node test/validate.mjs --only floor` Then các ca của AC1.1 và ca `measureFloor().components.baseline` bằng số code point của `stripBlockComments` áp lên `core/agents/AGENTS.template.md` đều xanh.
- [ ] **AC2.1** — Given nhánh xong When `node cli/lib/versions.mjs` Then báo "versions lock khớp build" mà không cần bump plugin nào (`scripts/` không được chiếu ra build).
- [ ] **AC2.2** — Given nhánh xong When `npm test` Then thoát 0, không ca đỏ.
- [ ] **AC3.1** — Hành vi thật của Claude Code với chú thích ở file nạp qua `@import`, chú thích giữa dòng và chú thích trong `SKILL.md` không kiểm được từ repo: `report.md` ghi nhãn [Unverified] cho từng điều đó và ghi lại quan sát một lần ở phiên này như bằng chứng yếu.

## Ngoài phạm vi

- Chuyển nhãn "[Inference] team heuristics" (`AGENTS.md:133`) hay ghi chú nào khác vào chú thích HTML: xem phương án B ở `design.md`.
- Đổi marker `AI-ENGINEERING:BEGIN/END` hay logic khối quản lý (`managed-block`).
- Bỏ chú thích khỏi `SKILL.md` hoặc `.claude/rules/` khi đo: tài liệu không nói chú thích ở đó bị bỏ; vài file `SKILL.md` có chú thích (đếm chuỗi `<!--`: 5 lần ở 4 file kể cả `.claude/skills`) và floor không đo nội dung `SKILL.md` (chỉ `description`).
- Mọi thay đổi `core/agents/AGENTS.template.md`, `AGENTS.md`, template hay plugin.

## Kiểm thử

Viết test: một ca tham số hoá cho `stripBlockComments` (AC1.1) và một ca đo `baseline` (AC1.3) trong `test/contract/59-floor.contract.mjs`; test viết trước, chạy đỏ trước khi sửa script. Phần còn lại (floor, versions) kiểm bằng lệnh hiện có.
