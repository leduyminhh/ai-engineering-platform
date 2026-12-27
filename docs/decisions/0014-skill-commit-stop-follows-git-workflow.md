# ADR-0014: Điểm dừng trước commit của 5 skill theo `git-workflow` bước 7

- Trạng thái: Accepted (2026-12-27)
- Ngày: 2026-12-27
- Người quyết định: chủ repo chọn phương án A ngày 2026-12-27
- Request: [2026-12-27-commit-stop-adr-eval-set](../requests/2026-12-27-commit-stop-adr-eval-set/design.md), P0c của [lộ trình nâng cấp](../requests/2026-12-25-aip-upgrade-roadmap/design.md)

## Bối cảnh và vấn đề

Audit ngày 2026-12-04 ghi hai finding F14 và F17 ([audit-report.md](../requests/2026-12-04-aip-standardize/research/audit-report.md)). Năm skill bảo dừng cho người duyệt diff trước mỗi commit và tự gọi đó là "chốt riêng của skill, áp cả trên feature branch":

| Skill | Chỗ nói dừng (master 7d9f6575) |
|---|---|
| `backend-testing` | dòng 30–31, hàng T5 (dòng 122), dòng 127 |
| `backend-migrate-architecture` | dòng 36–37, bước lô (dòng 148), hàng G6 (dòng 191) |
| `backend-migrate-vault-consul` | dòng 24–25, dòng 158 |
| `frontend-testing` | dòng 30–31, hàng T6 (dòng 118), dòng 125, dòng 129 |
| `frontend-migrate-architecture` | dòng 41–42, bước lô (dòng 107), hàng G6 (dòng 136) |

Hai nguồn khác nói ngược lại:

- `AGENTS.md` Safety: "commit each task on a feature branch without pausing"; người duyệt cả diff nhánh trước merge hoặc push. Chỉ nhánh protected mới dừng trước mỗi commit.
- `core:git-workflow` bước 7: dừng khi nhánh là protected **hoặc chưa có plan đã duyệt**; đang chạy plan đã duyệt trên nhánh feature thì commit theo task, không dừng.

Khi skill chạy một mình, không có plan, `git-workflow` đã dừng sẵn, nên câu của skill chỉ lặp lại. Khi skill chạy trong một plan đã duyệt (chế độ inline của `plan-execution`, hoặc workflow gọi skill), câu của skill trái baseline và làm vòng task dừng ở mỗi commit. Audit F30 cho thấy ba workflow cũng nói "kể cả trên feature branch" nhưng khớp `git-workflow` vì workflow không có plan đã duyệt; ADR này không đổi ba workflow đó.

Câu hỏi: 5 skill có giữ điểm dừng riêng không, và nếu giữ thì ghi ngoại lệ ở đâu?

## Yếu tố quyết định

- Một nguồn duy nhất cho luật dừng trước commit, để agent không phải chọn giữa hai câu trái nhau.
- Giữ cổng con người ở chỗ rủi ro thật: nhánh protected, và việc chưa có plan đã duyệt.
- Floor baseline có trần 48.000 ký tự cho cả lộ trình; câu thêm vào `AGENTS.md` tính vào floor của mọi project.
- Hai skill migrate dời code hoặc cấu hình hàng loạt theo lô; người dùng có thể muốn xem từng lô.

## Các phương án

1. **A. Bỏ câu dừng riêng, trỏ về `git-workflow` bước 7 (khuyến nghị).** Sửa 5 skill ở các chỗ trong bảng trên: thay câu "DỪNG … áp cả trên feature branch" bằng một câu trỏ về `git-workflow` (dừng ở nhánh protected hoặc khi chưa có plan đã duyệt). Hàng T5/T6/G6 trong bảng gate đổi cùng văn bản.
   - Ưu: một nguồn luật; skill chạy một mình vẫn dừng (vì không có plan); vòng task của plan đã duyệt không bị chặn ở mỗi commit. Không đổi `AGENTS.md`, floor không tăng.
   - Nhược: trong plan đã duyệt, các lô migrate được commit liền, người dùng chỉ xem diff cả nhánh ở G3. Muốn xem từng lô thì phải tự nói, hoặc chạy skill ngoài plan.
2. **B. Ghi ngoại lệ vào baseline.** Thêm vào `AGENTS.md` (và `core/agents/AGENTS.template.md`) một câu: 5 skill này dừng trước mỗi commit kể cả trên feature branch.
   - Ưu: giữ hành vi hiện tại, hết mâu thuẫn vì baseline thừa nhận ngoại lệ.
   - Nhược: baseline phải nêu tên skill của plugin, trái vai trò "luật chung"; tăng floor ở mọi project; vòng task có các skill này vẫn dừng ở mỗi commit.
3. **C. Tách theo rủi ro.** Hai skill testing theo A; hai skill migrate (dời cấu trúc `src/`, đổi cấu hình và secret) giữ dừng mỗi lô, ghi lý do trong chính skill và một dòng ngoại lệ ở `git-workflow` bước 7.
   - Ưu: giữ điểm xem từng lô ở việc dời hàng loạt.
   - Nhược: vẫn hai nguồn luật; `git-workflow` phải biết tên skill của plugin; `backend-migrate-vault-consul` chạy trong plan đã duyệt vẫn dừng mỗi task.
4. **D. Giữ nguyên.** Loại: mâu thuẫn còn đó, agent tiếp tục phải đoán.

## Quyết định

Chọn A. Lý do: yếu tố "một nguồn luật" và "không tăng floor" chỉ A đáp ứng, còn cổng con người cho skill chạy một mình vẫn giữ nhờ `git-workflow` bước 7. Nhược điểm của A (lô migrate trong plan không dừng) được bù bằng G3 duyệt diff cả nhánh, và người dùng vẫn chọn chạy skill ngoài plan khi muốn xem từng lô.

Áp quyết định vào 5 skill là việc của P1 trong lộ trình, không làm ở request này.

## Hệ quả

- Nếu chọn A: P1 sửa 15 chỗ trong 5 file `SKILL.md`, bump `backend` và `frontend`, chạy lại `skill-size`. Không đổi hook, không đổi `AGENTS.md`.
- Nếu chọn B hoặc C: floor tăng (B ở baseline, C ở `git-workflow`); P1 phải đo lại `floor-score` trước khi sửa phần khác.
- Eval: tập đo của P0c có 6 case thuộc `backend-testing`, `backend-migrate-architecture`, `backend-migrate-vault-consul`, `frontend-testing`, `frontend-migrate-architecture` liên quan việc dừng (`testing-red-test-reports-bug`, `migrate-arch-red-baseline-stops`, `vault-stops-for-mechanism`, `testing-needs-runner`, `testing-prod-bug-stays-red`, `migrate-micro-frontend-plan-only`). Các case này kiểm điểm dừng vì lý do khác (baseline đỏ, thiếu runner, cơ chế), không kiểm dừng trước commit, nên [giả định] A không làm chúng tụt.
- Rủi ro còn lại: chưa có eval nào kiểm riêng việc skill dừng hay không dừng trước commit; nếu cần bằng chứng hành vi, P1 hoặc P4 thêm case.
