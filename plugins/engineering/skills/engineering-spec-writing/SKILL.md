---
name: engineering-spec-writing
description: "Làm rõ requirement ở session chính, đề xuất vài hướng thiết kế rồi viết requirement/design.md vào docs/requests/<ngày>-<slug>/ với AC đo được. Bỏ qua phần hỏi thì tự chọn hướng; cần bộ BA đầy đủ/SAP thì handoff FIS. Dùng khi người dùng muốn \"viết spec\", \"đặc tả yêu cầu\", \"làm rõ requirement\", \"feature spec\", \"PRD gọn\". Không dùng khi cần ghi quyết định kiến trúc → engineering-adr."
order: 1
title: "[Đặc tả] Spec Writing — làm rõ yêu cầu + viết feature/requirement spec"
runsIn: plan
invoke: per-request
argument-hint: "[mô tả yêu cầu]"
---

# Spec Writing (skill dùng chung)

**Làm rõ yêu cầu ở session chính**, rồi **viết một feature/requirement spec GỌN** vào `docs/requests/<ngày>-<slug>/`.
Docs-only, mức FEATURE (tính năng cần gì, đo bằng gì, chạm data/contract ở đâu, rủi ro/giả định), portable ra mọi
provider; không dựng bộ artifact BA/SAP sâu.

Hỏi, tóm tắt, đề xuất hướng và builder check **chỉ chạy ở session chính**: subagent không hội thoại được với người
dùng. Agent `engineering-spec-analyst` chỉ **ghi** tài liệu từ đầu vào đã chốt (bước 7–8).

Gọi ở giai đoạn **plan**. Phân rã story/task → `engineering-task-breakdown`; `plan.md` sau khi design được duyệt →
`engineering-plan-writing`.

## Ranh giới an toàn

- **Docs-only** — không sinh code, không phân rã story; không đụng CLI/adapter/engine.
- **KHÔNG bịa yêu cầu.** Thiếu thông tin quan trọng → hỏi gom thẻ (references/elicitation.md); phần suy đoán đánh dấu
  **[giả định]** và đưa vào câu hỏi mở. Người dùng **bỏ qua phần hỏi** thì mọi lựa chọn của agent ghi là
  **quyết định của agent**, không trình bày như điều người dùng đã đồng ý.
- Acceptance criteria **đo được** (Given/When/Then hoặc tiêu chí kiểm được); không tuyên bố tuyệt đối.
- Bám scaffold `docs/requests/_TEMPLATE` + `docs/decisions/_TEMPLATE.md`, không dựng cấu trúc song song. `_TEMPLATE`
  có sẵn của project thắng template core cho `requirement.md`: khác template của `artifact-templates` thì nêu trong
  báo cáo và gợi ý cập nhật, KHÔNG ghi đè (ngoại lệ `design.md`/`plan.md`: references/spec-structure.md).
- Defer `project-knowledge/` + `code-convention.md` cho skill init.
- Con người **duyệt** spec trước khi dùng làm nguồn: theo `ask-user.md` của skill `plan-execution`
  (`core:plan-execution`), mở file ở pane rồi hỏi bằng lựa chọn bấm được theo hàng G1 của bảng cổng, chạy độc lập thì
  thêm lựa chọn chạy skill kế. `requirement.md` và `design.md` chung một thẻ G1, `plan.md` có thẻ G2 riêng.

## Quy trình — làm rõ rồi viết spec

**A. Làm rõ (session chính)**

1. **Nạp context (trước khi hỏi).** Đọc `project-knowledge/` (`project-overview.md`, `domain-context.md`),
   `docs/decisions/`, `docs/contracts/`, `CLAUDE.md`. Tìm trong repo không cần xin phép; chỉ xin khi ra ngoài repo
   (web). Xác định **feature cần đặc tả** + **đối tượng đọc**. Thiếu `project-knowledge/` → nói rõ và đề nghị chạy
   init trước, hoặc viết với giả định và ghi rõ.

2. **Cổng "đủ thông tin" + lối thoát.** Theo mục "Cổng "đủ thông tin" + lối thoát" của skill `brainstorming`
   (`core:brainstorming`), file `references/clarify-core.md`: yêu cầu đã rõ và nhỏ → **không chạy workflow**, làm
   thẳng; ngược lại tin nhắn đầu gồm dòng **bỏ qua phần hỏi** và một câu mở. Riêng skill này: người dùng chọn bỏ qua →
   bỏ bước 3–4, **không hỏi thêm câu nào** trước checkpoint (kể cả ở bước 9): agent **tự chọn hướng ở bước 5** (vẫn
   ghi 2–3 hướng + khuyến nghị + đánh đổi, không dừng chờ chọn), viết tài liệu với mọi lựa chọn là **quyết định của
   agent**, nêu nổi bật ở checkpoint (nêu riêng lựa chọn công nghệ/nền tảng quan trọng).

3. **Hỏi gom một thẻ.** Mọi câu còn thiếu vào **một thẻ** theo `ask-user.md` (tối đa 4 câu, mỗi câu kèm đáp án khuyến
   nghị, đúng một câu mở); không hỏi từng câu qua nhiều lượt. Neo vào tình huống cụ thể; đoán để họ sửa thường tốt hơn
   hỏi. Tám nhóm của [references/elicitation.md](references/elicitation.md) là **vùng phủ**, không đọc ra thành câu.
   Ưu tiên câu mở khoá AC. Ca biên theo mục "Rà ca biên" của `references/clarify-core.md`: ca có mặc định dẫn code đi
   vào tin nhắn hỏi gom đầu tiên. Chuyện kỹ thuật/nền tảng: hỏi người dùng muốn tự chọn hay giao agent.

4. **Playback.** Theo mục "Playback — tóm tắt lại từng phần" của `references/clarify-core.md`: tóm tắt lại từng phần,
   đánh dấu **[giả định]**, kết bằng "sai hoặc thiếu gì?".

5. **Đề xuất 2–3 hướng + 1 khuyến nghị + đánh đổi** — đặt **sau playback**. Theo mục
   "Đề xuất 2–3 hướng — đặt sau playback" của `references/clarify-core.md`, gồm ghi chú **lệch có chủ đích** (đừng bỏ). Riêng skill này: cả hướng
   được chọn lẫn hướng bị loại (kèm đánh đổi và lý do) đều ghi vào `design.md`; hướng người dùng chốt → mục Quyết định
   đã chốt. Cần diagram → skill **`engineering-diagram`**, chỉ khi nhìn tốt hơn đọc.

6. **Xếp cỡ việc** (việc lớn lên giữa chừng thì dừng, nâng cỡ).
   - **Việc rõ và nhỏ** → không chạy workflow (đã xử lý ở bước 2).
   - **Thay đổi nhỏ** → chỉ `requirement.md` (AC nằm ở đây) + checkpoint trong chat; không có `design.md`, không có `plan.md`.
   - **Dự án** → `requirement.md` + `design.md` + `plan.md`; `requirement.md` và `design.md` chung một gate người duyệt, `plan.md` một gate riêng.
   - **Dự án lớn, nhiều chức năng độc lập** → một thư mục request chia part, có mục `## Bảng part` (references/spec-structure.md mục "Chia part").

   AC chỉ nằm một nơi: `requirement.md` khi có; `design.md` chỉ chứa AC nếu không có `requirement.md`.

**B. Ghi tài liệu**

7. **Giao `engineering-spec-analyst` ghi tài liệu.** Gói đầu vào đã chốt (mục tiêu, phạm vi, câu trả lời, hướng đã
   chọn, **quyết định của agent**, **[giả định]**, cỡ việc); agent ghi `requirement.md` (+ `design.md` khi cỡ dự án)
   theo [references/spec-structure.md](references/spec-structure.md), Tiếng Việt CÓ DẤU, thiếu đầu vào thì trả
   `blocked` + `questions[]`. Mỗi AC mang ID `AC<n>.<m>`, viết Given/When/Then; AC nêu kết quả số phải kèm khối
   `calc: <biểu thức> = <kết quả>` trong backtick (`check-request.mjs` tính lại, W22). `## Ảnh hưởng spec` điền theo
   mục "Điền `design.md`" của file đó: đọc `docs/specs/README.md` trước, năng lực chưa có spec khai
   `- <năng-lực>: thêm R1`, "repo chưa có spec" không phải lý do `Không ảnh hưởng`; báo cáo nêu năng lực mới cần
   `spec.md`. Skill này KHÔNG dựng `plan.md`.

8. **Ghi ADR cho quyết định lớn** (chọn phương án, đánh đổi phạm vi, ràng buộc kỹ thuật lớn) bằng skill
   **`engineering-adr`**; spec chỉ link tới ADR và contract/data-model.

**C. Kiểm**

9. **Builder check (một lần, trước checkpoint design/spec).** Gọi **một subagent MỚI** (general-purpose) đóng vai
   người lập plan theo [references/builder-check.md](references/builder-check.md): chỉ liệt kê câu hỏi mà đoán sai sẽ
   hỏng. Phân 3 nhóm: **đã trả lời** (ghi vào tài liệu) / **nhỏ** (ghi **quyết định của agent**) / **của người dùng**
   (chỉ nhóm này đi hỏi, **gom vào đúng một tin nhắn**). Người dùng đã **bỏ qua phần hỏi** → không hỏi: nhóm "của
   người dùng" cũng ghi là **quyết định của agent** kèm mặc định và nêu nổi bật ở checkpoint. Trừ tính năng người dùng
   nêu mà design chỉ làm một phần: vẫn nêu ở checkpoint như điều chưa được duyệt, không ghi là quyết định của agent.
   **Không có tool subagent** → session chính tự đọc như builder theo cùng prompt.

   **Spike giả định (sau builder check, trước checkpoint).** Mỗi giả định [Unverified] về thư viện, framework hay hạ
   tầng mà hướng đã chọn dựa vào (đoán sai thì phải đổi hướng) được kiểm bằng một spike trước checkpoint: test/script
   nhỏ, tối đa khoảng 15 phút mỗi giả định, không đưa vào nhánh nếu không cần giữ. Ghi kết quả vào `design.md` kèm
   lệnh chạy lại; bị bác thì sửa hướng. Giả định về công cụ hoặc thư viện (gói npm, công cụ sinh code, CLI) chỉ kiểm
   bằng lệnh đọc hoặc chạy thử trong thư mục tạm ngoài project: không cài vào project, không `npx --yes` hay chạy gói
   chưa được người dùng duyệt. Không spike được (thiếu hạ tầng, quá giới hạn, cần vượt ranh giới đó) thì nêu ở
   checkpoint như rủi ro chặn hướng.

10. **Verify.** Chạy [references/checklist.md](references/checklist.md) và
    `node <thư mục skill artifact-templates>/scripts/check-request.mjs docs/requests/<yyyy-mm-dd>-<slug>/`.
    Kiểm AC mâu thuẫn theo mục tương ứng của checklist.md. Nêu rõ phần còn thiếu; con người **duyệt**.

## Dấu hiệu đang tự biện minh

| Suy nghĩ | Thực tế |
|---|---|
| "Yêu cầu rõ rồi, viết spec luôn" | Qua cổng "đủ thông tin" trước; chỉ việc rõ và nhỏ mới bỏ quy trình. |
| "Chỗ này tôi đoán được, khỏi hỏi" | Ghi **[giả định]** kèm cơ sở và đưa vào câu hỏi mở. |
| "AC này khó đo, viết chung chung cũng được" | AC phải đo được; có kết quả số thì kèm `calc:`. |
| "Hỏi thêm vài lượt cho chắc" | Gom một thẻ mỗi lượt; builder check chỉ chạy một lần. |

## Quan hệ với các skill khác

- **`engineering-adr`**: quyết định đáng lưu → ghi ADR.
- **`workflow-feature`**: làm feature end-to-end.
- **`engineering-task-breakdown`**: phân rã story/task.
- **`engineering-plan-writing`**: viết `plan.md` sau khi design được duyệt.
- Cần PRD/BRD/FSD đầy đủ hoặc đặc tả SAP → handoff FIS (references/spec-structure.md mục "Handoff FIS").

## Verification (trước khi báo hoàn thành)

- Đã nạp context, qua cổng "đủ thông tin"; phần suy đoán là **[giả định]**, lựa chọn của agent là **quyết định của agent**.
- `design.md` (cỡ dự án) ghi 2–3 hướng + 1 khuyến nghị + đánh đổi, gồm cả hướng bị loại — khi người dùng bỏ qua phần
  hỏi thì ghi là **quyết định của agent**, không bỏ phần này.
- Đã chạy đúng một lần builder check; câu hỏi của người dùng gom trong một tin nhắn.
- Mỗi AC có ID `AC<n>.<m>`, đo được; đã chạy `check-request.mjs` và nêu từng dòng `WARN` còn lại (không có Node →
  `not_run` kèm lý do).
- Spec đúng chỗ, bám `_TEMPLATE`, tiếng Việt còn dấu, rủi ro/câu hỏi mở liệt kê rõ; con người duyệt.

## Bản đồ tài liệu

- [references/spec-structure.md](references/spec-structure.md): mục của spec, AC, `design.md`, `_TEMPLATE`, chia part, handoff FIS.
- [references/elicitation.md](references/elicitation.md): cách hỏi + tám nhóm vùng phủ.
- [references/builder-check.md](references/builder-check.md): prompt builder check.
- [references/checklist.md](references/checklist.md): Definition of Done cho spec.
