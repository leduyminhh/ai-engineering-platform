# Báo cáo: ghi chú xử lý refusal cho việc bảo mật (P8)

- Ngày: 2026-12-23
- Nhánh: `feature/refusal-notes`
- Requirement: [requirement.md](requirement.md); thiết kế: [design.md](design.md)

## Kết quả ngắn

Ba `references/` có thêm đoạn về `stop_reason: "refusal"`: nhận biết, việc người dùng làm với Cyber Verification Program, việc agent làm và không làm. Không đổi thân `SKILL.md` hay `WORKFLOW.md`. Hành vi của agent khi gặp refusal thật chưa đo.

## Bảng AC → bằng chứng

| AC | Kết quả | Bằng chứng |
|---|---|---|
| AC1.1 | đạt | `workflows/security-review/references/error-matrix.md` (một hàng bảng và mục **Refusal**), `plugins/engineering/skills/engineering-quality-gate/references/triage-and-fix.md` (H2 "Khi classifier từ chối (refusal)", mục lục cập nhật), `core/skills/using-aip/references/agents-in-ci.md` (`### Refusals in CI`); mỗi nơi có bốn ý: nhận biết (`stop_reason: "refusal"`, `stop_details.category`), người dùng làm (Cyber Verification Program, `https://support.claude.com/en/articles/14604842`), agent làm (`blocked`, category ở `summary`, phần chưa quét ở `remaining_risks`), agent không làm (không diễn đạt lại, không bịa finding, không báo xong). Số dòng khớp `grep -cE "refusal|Unverified"`: 4 (`agents-in-ci.md`), 4 (`triage-and-fix.md`), 3 (`error-matrix.md`). Bản đầu thiếu phần "agent làm" ở `agents-in-ci.md`; đã thêm sau review cuối |
| AC1.2 | đạt | nhãn [Unverified] cho mã HTTP, cách Claude Code và `claude -p` hiển thị `refusal`, điều kiện và thời gian duyệt chương trình, chương trình có áp cho Sonnet 5.6 hay không; cả ba đoạn nêu `cyber` chỉ có ở trang Opus 5.6 |
| AC2.1 | đạt | `node scripts/floor-score.mjs --json` tổng 45.461 (`calc: 11436 + 4854 + 3173 + 20252 + 4578 + 1168 = 45461`), bằng trước khi sửa; `node scripts/skill-size.mjs` exit 0 |
| AC2.2 | đạt | `core` 1.60.2 → 1.60.3, `engineering` 2.25.1 → 2.25.2, `workflows` 3.28.0 → 3.28.1 (sau khi gộp master ngày 2026-12-24 và master có P2: `core` 1.62.2, `engineering` 2.26.1, `workflows` 3.29.1); `npm run build`; `node cli/lib/versions.mjs --lock`; rồi `node cli/lib/versions.mjs` báo "versions lock khớp build" |
| AC2.3 | đạt | `npm test` exit 0, 14.366 pass, 0 fail (bằng số đo ở P7 trên cùng nội dung code, vì chỉ thêm văn bản và không thêm test) |
| AC3.1 | chưa đo hành vi model | eval chạy model đang bị chặn đăng nhập sandbox (P1); không thử việc bảo mật thật trên mục tiêu thật để gây refusal |

## Kiểm tra trước khi chạy `npm test`

Chạy theo nhóm sau khi thêm ba đoạn: `node test/validate.mjs --only references` 294 pass, 0 fail (contract mục lục `81-references`); `--only workflows` 284 pass, 0 fail (có AC6.1 quét `error-matrix.md`); `--only agent-permissions` 9 pass, 0 fail; `--only self-sufficient` 339 pass, 0 fail (pin AC6.2 đọc `error-matrix.md` của workflow bảo mật).

## Sửa sau review cuối

Review cuối (opus) có 1 major và 5 minor, đã sửa một lượt: `agents-in-ci.md` thêm phần "agent làm" (`blocked`, category ở `summary`, câu hỏi ở `questions`); thêm nhãn [Unverified] cho "`cyber` có xảy ra trên Sonnet 5.6"; "đổi hướng" định nghĩa lại thành cách đi tiếp khác, không phải viết lại cùng yêu cầu, và Cyber Verification Program chỉ mời khi category là `cyber`; câu "quyết định của agent" đổi thành quy tắc của aip; thêm trường hợp worker bị từ chối không trả được `agent_result`. Sau sửa chạy lại build, lock và `npm test` (xem mục "Chạy lại sau vòng sửa").

## Chạy lại sau vòng sửa

Sau review cuối và sau lượt quét độc lập (sửa thêm: nêu rõ ngoại lệ so với luật đầu ra hỏng của contract, đổi "baseline" thành "aip", thêm mục này): `npm run build`, `node cli/lib/versions.mjs --lock`, `node cli/lib/versions.mjs` báo "versions lock khớp build"; floor 45.461; `npm test` exit 0, 14.366 pass, 0 fail (chạy sau lần sửa cuối, trên nội dung `references/` như sẽ commit).

## Điều chưa kiểm hoặc chưa đo

- **[Unverified]** mã HTTP của refusal: trang nói "normal response", không nêu mã.
- **[Unverified]** Claude Code và `claude -p` hiển thị `refusal` ra sao: không thấy trên bốn trang đã đọc.
- **[Unverified]** điều kiện, thời gian duyệt Cyber Verification Program: chưa mở trang `support.claude.com`. Chương trình chỉ được nhắc ở trang Opus 5.6.
- **[Unverified]** `cyber` có áp cho Sonnet 5.6 hay không: hai trang Sonnet không nêu category này; trang đó chỉ nhắc Life Sciences Verification Program (cho `bio`).
- Câu "không diễn đạt lại để vượt classifier" là quy tắc của aip, không phải điều nguồn nói (ba đoạn đã ghi như vậy). Nguồn Opus có đoạn ghi chú nhắm vào model ("even reworded"), không phải lời khuyên cho người dùng.
- **[Inference]** agent chỉ đọc đoạn này khi một skill hay workflow nạp reference đó: `triage-and-fix.md` khi vào vòng triage, `error-matrix.md` khi gặp lỗi, `agents-in-ci.md` khi thiết lập CI. Nếu refusal xảy ra trước khi reference được nạp thì agent không có chỉ dẫn; chưa có phép đo.
- Hai đoạn (`error-matrix.md`, `agents-in-ci.md`) nêu một ngoại lệ có chủ ý so với luật đầu ra hỏng của `core/principles/workflow-output-contract.md` (giao lại worker tối đa 2 lần): worker bị từ chối không được giao lại cùng yêu cầu. Contract chưa nêu refusal; sửa contract là follow-up.
- Ba đoạn lặp ý và có thể lệch nhau theo thời gian; chấp nhận vì mỗi đoạn ngắn và skill, workflow phải tự đủ khi cài riêng.

## Rút lui

`git revert` commit sửa ba file và commit bump, rồi `npm run build` và `node cli/lib/versions.mjs --lock`.

## Follow-up (ngoài phạm vi)

- Thêm refusal vào `workflow-output-contract.md` (luật đầu ra hỏng) để ngoại lệ ở hai reference có chỗ dựa; đổi contract là request riêng.
- Đọc trang Cyber Verification Program để thay [Unverified] bằng điều kiện thật.
- Soát skill đòi "ghi suy luận" (`reasoning_extraction`, N9) ở request riêng.
- Eval chạy model cho tình huống refusal khi P1 mở được.
