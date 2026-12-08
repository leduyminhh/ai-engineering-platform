# Spec: evolution

Cập nhật: 2026-12-08

## Mục đích

Mỗi request kết thúc để lại một bản ghi có cấu trúc về lỗi của chính aip (quy trình, phối hợp agent, kiểm chứng kết thúc), để sau này gom theo nhóm và đề xuất sửa skill, hook, workflow, template với sự duyệt của người.

## Phạm vi

- Gồm: bước tự rà soát cuối `workflow-feature` và `workflow-bugfix`; bảng phân loại lỗi; file `evol.jsonl` trong thư mục request và công cụ `evol.mjs`; lời nhắc của hook Stop, cảnh báo W28; ranh giới đóng gói của `evolution/`; skill dự án `aip-evolve`, `evolution/clusters.md` và tab "Lỗi của aip" (R4, R5).
- Không gồm: danh sách file được giữ khi dọn request (R6/W27, thuộc request closure-hygiene); cơ chế hook chung (`hooks-gates`) và `check-request` nói chung (`artifact-templates`).

## Yêu cầu

- **evolution/R1** — Cuối `workflow-feature` (bước 4b của `finish.md`, sau full suite, trước G3) và cuối `workflow-bugfix` (đầu Bước 9) có bước tự rà soát gồm năm bước theo `references/self-review.md`; bước này không chặn merge và không đánh số lại các bước hiện có; kết quả trình ở thẻ G3 bằng câu hỏi thứ hai (Đồng ý mọi sự cố / Sửa hoặc bác / Bỏ qua). Nguồn: [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) (thêm)
- **evolution/R2** — Bảng phân loại 13 loại lỗi thuộc 3 nhóm có một nguồn duy nhất `references/evol-taxonomy.json`; `evol.mjs validate` từ chối file `evol.jsonl` sai schema v1 (dòng đầu phải là `measure`, `evidence` tối đa 200 ký tự không backtick hay xuống dòng, cặp `origin`/loại hợp lệ); `evol.mjs append` chỉ ghi vào `docs/requests/<request>/evol.jsonl` khi có `--confirmed` và không ghi đè file có sẵn; `evol.mjs measure` sinh dòng số đo từ ledger hoặc từ diff. Nguồn: [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) (thêm)
- **evolution/R3** — Hook Stop nhắc đúng một lần mỗi phiên bằng `systemMessage` (không chặn) khi một request từ ngày `EVOL_SINCE` đã có `Plan: complete` mà thiếu `evol.jsonl`, trong giới hạn số thao tác đọc cố định và fail-open; `check-request.mjs` báo W28 cho request đã `merged` từ `EVOL_SINCE` mà thiếu `evol.jsonl`; thư mục chỉ có `evol.jsonl` không bị W1 và không là request mở; `pack-guard` từ chối `evolution/` trong gói npm; nội dung chiếu ra đổi thì bump version và cập nhật khoá versions. Nguồn: [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) (thêm)
- **evolution/R4** — Skill dự án `.claude/skills/aip-evolve/` (không ship) đọc `evol.jsonl` của ít nhất hai project, gom cụm theo (loại, `cause.id`), lọc tên project, đường dẫn, đoạn backtick và tên file lạ trước khi ghi `evolution/clusters.md` (bản xem trước của `write` cũng đã lọc; `report` chỉ in ra terminal, không lọc); `write` chỉ ghi `evolution/clusters.md` khi có `--yes`; `close` chỉ đổi một cụm sang đóng khi ref là ca `evals/`, file test, hook hoặc `check-request.mjs` có thật và `eval-baseline.mjs compare` thoát 0. Nguồn: [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) (thêm)
- **evolution/R5** — Tab "Lỗi của aip" của `aip status --review` chỉ đọc `evolution/clusters.md` ở gốc project, hiện như tab thứ năm và chỉ khi file có mặt; file thiếu thì không có tab và không báo lỗi. Nguồn: [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) (thêm)

## Lịch sử

| Ngày | Request | ID | Thêm/đổi/bỏ |
|---|---|---|---|
| 2026-12-07 | [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) | evolution/R1 | thêm |
| 2026-12-07 | [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) | evolution/R2 | thêm |
| 2026-12-07 | [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) | evolution/R3 | thêm |
| 2026-12-08 | [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) | evolution/R4 | thêm |
| 2026-12-08 | [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) | evolution/R5 | thêm |
