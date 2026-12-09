# Spec: evolution

Cập nhật: 2026-12-08

## Mục đích

Mỗi request kết thúc để lại một bản ghi có cấu trúc về lỗi của chính aip (quy trình, phối hợp agent, kiểm chứng kết thúc), để sau này gom theo nhóm và đề xuất sửa skill, hook, workflow, template với sự duyệt của người.

## Phạm vi

- Gồm: bước tự rà soát cuối `workflow-feature` và `workflow-bugfix`; bảng phân loại lỗi; file `evol.jsonl` trong thư mục request và công cụ `evol.mjs`; lời nhắc của hook Stop, cảnh báo W28; ranh giới đóng gói của `evolution/`; skill dự án `aip-evolve`, `evolution/clusters.md` và tab "Lỗi của aip" (R4, R5).
- Không gồm: danh sách file được giữ khi dọn request (R6/W27, thuộc request closure-hygiene); cơ chế hook chung (`hooks-gates`) và `check-request` nói chung (`artifact-templates`).

## Yêu cầu

- **evolution/R1** — Cuối `workflow-feature` (bước 4b của `finish.md`, sau full suite, trước G3) và cuối `workflow-bugfix` (đầu Bước 9) có bước tự rà soát gồm năm bước theo `references/self-review.md`; bước này không chặn merge và không đánh số lại các bước hiện có; kết quả trình ở thẻ G3 bằng câu hỏi thứ hai (Đồng ý mọi sự cố / Sửa hoặc bác / Bỏ qua). Bước 5 (chấm lỗi) nhận thêm hai đầu vào: tín hiệu runtime từ `runtime-signals.mjs scan --out` (file tạm ngoài repo, xoá sau khi chấm) và dòng `Sự cố:` của ledger từ `ledger.mjs <requestDir> --incidents`. Thẻ G3 có thêm một dòng số phiên ghép và số tín hiệu; dòng này không là câu hỏi và không chặn merge. Nguồn: [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) (thêm), [runtime-signal-capture](../../requests/2026-12-08-runtime-signal-capture/design.md) (đổi)
- **evolution/R2** — Bảng phân loại 13 loại lỗi thuộc 3 nhóm có một nguồn duy nhất `references/evol-taxonomy.json`; `evol.mjs validate` từ chối file `evol.jsonl` sai schema v1 (dòng đầu phải là `measure`, `evidence` tối đa 200 ký tự không backtick hay xuống dòng, cặp `origin`/loại hợp lệ); `origin` có thêm `runtime` (không ép loại); `validate` từ chối `evidence` hay `proposal` khớp mẫu bí mật chắc chắn của `secret-scrub.mjs` (chỉ báo tên mẫu, không in đoạn khớp); `evol.mjs append` chỉ ghi vào `docs/requests/<request>/evol.jsonl` khi có `--confirmed` và không ghi đè file có sẵn; `evol.mjs measure` sinh dòng số đo từ ledger hoặc từ diff. Nguồn: [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) (thêm), [runtime-signal-capture](../../requests/2026-12-08-runtime-signal-capture/design.md) (đổi)
- **evolution/R3** — Hook Stop nhắc đúng một lần mỗi phiên bằng `systemMessage` (không chặn) khi một request từ ngày `EVOL_SINCE` đã có `Plan: complete` mà thiếu `evol.jsonl`, trong giới hạn số thao tác đọc cố định và fail-open; `check-request.mjs` báo W28 cho request đã `merged` từ `EVOL_SINCE` mà thiếu `evol.jsonl`; thư mục chỉ có `evol.jsonl` không bị W1 và không là request mở; `pack-guard` từ chối `evolution/` trong gói npm; nội dung chiếu ra đổi thì bump version và cập nhật khoá versions. Nguồn: [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) (thêm)
- **evolution/R4** — Skill dự án `.claude/skills/aip-evolve/` (không ship) đọc `evol.jsonl` của ít nhất hai project, gom cụm theo (loại, `cause.id`), lọc tên project, đường dẫn, đoạn backtick và tên file lạ trước khi ghi `evolution/clusters.md` (bản xem trước của `write` cũng đã lọc; `report` chỉ in ra terminal, không lọc); `write` chỉ ghi `evolution/clusters.md` khi có `--yes`; `close` chỉ đổi một cụm sang đóng khi ref là ca `evals/`, file test, hook hoặc `check-request.mjs` có thật và `eval-baseline.mjs compare` thoát 0. Nguồn: [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) (thêm)
- **evolution/R5** — Tab "Lỗi của aip" của `aip status --review` chỉ đọc `evolution/clusters.md` ở gốc project, hiện như tab thứ năm và chỉ khi file có mặt; file thiếu thì không có tab và không báo lỗi. Nguồn: [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) (thêm)
- **evolution/R6** — `core/skills/plan-execution/scripts/runtime-signals.mjs scan <requestDir> [--claude-dir <dir>] [--out <file>]` đọc transcript Claude Code (mặc định `CLAUDE_CONFIG_DIR` hoặc `~/.claude`, chỉ đọc) và tách bốn loại tín hiệu: `user-rejected` (người dùng từ chối một lần gọi tool; ghi tên tool, trích đoạn kết quả tool và `nextPrompt`, không ghi input của tool), `interrupt` (dòng `[Request interrupted by user`), `correction` (câu sửa theo mẫu tiếng Việt và tiếng Anh, heuristic) và `self-admit` (agent tự nhận sai, đọc cả subagent). Ba loại đầu chỉ lấy từ phiên chính. Phiên ghép theo `gitBranch` của từng dòng (`feature/<slug>`, `fix/<slug>`, `worktree-<slug>-p<nn>`), dòng ở nhánh của request khác bị bỏ; dòng ở nhánh khác (vd `master`) chỉ lấy khi phiên có dòng người dùng nhắc `docs/requests/<request>` hoặc `.aip/runs/<request>`, và chỉ từ 00:00Z của ngày trong tên request. Mỗi trích đoạn và `nextPrompt` được lọc bí mật (`secret-scrub.mjs`) trước khi cắt tối đa 300 ký tự. Trần 50 tín hiệu mỗi request, cắt theo thứ tự `user-rejected` > `interrupt` > `self-admit` > `correction`; số bị bỏ ghi ở `droppedCount`. `--out` ghi JSON ra file, đường dẫn nằm trong repo bị từ chối (thoát 2); không có `--out` thì in ra stdout. `ledger.mjs <requestDir> --incidents` chỉ đọc và in các dòng `Sự cố:` của root và part. Nguồn: [runtime-signal-capture](../../requests/2026-12-08-runtime-signal-capture/design.md) (thêm)

## Lịch sử

| Ngày | Request | ID | Thêm/đổi/bỏ |
|---|---|---|---|
| 2026-12-07 | [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) | evolution/R1 | thêm |
| 2026-12-07 | [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) | evolution/R2 | thêm |
| 2026-12-07 | [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) | evolution/R3 | thêm |
| 2026-12-08 | [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) | evolution/R4 | thêm |
| 2026-12-08 | [aip-evolution-loop](../../requests/2026-12-07-aip-evolution-loop/design.md) | evolution/R5 | thêm |
| 2026-12-08 | [runtime-signal-capture](../../requests/2026-12-08-runtime-signal-capture/design.md) | evolution/R1 | đổi |
| 2026-12-08 | [runtime-signal-capture](../../requests/2026-12-08-runtime-signal-capture/design.md) | evolution/R2 | đổi |
| 2026-12-08 | [runtime-signal-capture](../../requests/2026-12-08-runtime-signal-capture/design.md) | evolution/R6 | thêm |
