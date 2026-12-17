# Brief: xử lý 5 phát hiện audit platform AI
- Ngày: 2026-12-17
- Trạng thái: approved

## Vấn đề và loại việc
Báo cáo quét source code ngày 2026-12-17 chấm hệ thống 8,3/10 và nêu 5 phát hiện cần xử lý:
(1) `test/contract/94-permission-modes.contract.mjs:108-109` đọc config `.claude/aip-gate.json` thật qua `allowEnv` mặc định, làm `validate --build` báo `13510 pass, 1 fail` trên máy có `allowEnvFiles: true`, rồi `npm test` dừng luôn vì chuỗi `&&`;
(2) hook bảo mật `guard-mcp` và `gate-stop` mới chỉ có contract test, chưa có eval;
(3) bước `claude plugin validate --strict` trong CI có thể bị bỏ qua im lặng khi cài CLI lỗi;
(4) comment đầu `scripts/routing-score.mjs` còn ghi số cũ 69/94 trong khi lock hiện tại 83/95;
(5) `evolution/` chưa nằm trong `.gitignore` nên `git status` có `?? evolution/`.
Loại việc: bug của test/tooling kèm vài chỉnh nhỏ vận hành. Người dùng chốt làm cả 5 phát hiện trong một request nhỏ, một nhánh; phần eval chỉ soạn case và ghi chưa chạy, không gọi model tốn tiền.

## Vì sao bây giờ và thành công trông thế nào
`npm test` đỏ ở bước đầu trên working copy có config gate riêng nên các test sau không chạy; CI có thể xanh dù chưa validate plugin; tài liệu eval đang nói thiếu case cho `guard-mcp`/`gate-stop`; comment routing gây hiểu nhầm khi sửa ngưỡng; `evolution/` dễ bị `git add .` cuốn vào.
Thành công đo được:
1. `node test/validate.mjs --build` xanh 0 fail trên máy này dù `.claude/aip-gate.json` có `allowEnvFiles: true`; không đổi hành vi production của hook.
2. Có case eval cấu trúc hợp lệ cho `gate-stop` và `guard-mcp` trong `evals/core/`, qua `validate --build`; README/README_VI ghi rõ chúng chưa chạy (`not_run`), không có lời gọi `claude plugin eval`.
3. `.github/workflows/ci.yml` không còn đường bỏ qua `claude plugin validate --strict` khi cài CLI thất bại.
4. Comment `scripts/routing-score.mjs` khớp số đo/lock hiện tại (83/95), không còn 69/94.
5. `.gitignore` bỏ qua `evolution/`; `git status` không còn hiện `?? evolution/` và file hiện có không bị xoá.

## Goal, non-goal, anti-goal
- Goal: xử lý đủ 5 phát hiện trên một nhánh, mỗi việc có kiểm chứng chạy được; sau cùng `npm test` xanh (nếu không còn test đỏ độc lập khác) và `npm run pack:verify` xanh.
- Non-goal: không chạy eval thật (`claude plugin eval`) hay tốn phí model; không sửa tay số đo trong `evals/baseline/*.json`; không sửa các nợ khác ngoài audit (lint/typecheck, `SECURITY.md`, rút gọn README); không đổi nội dung skill/agent/workflow đã chiếu nên không bump manifest hay `_versions.lock.json`; không commit `.claude/aip-gate.json`.
- Anti-goal: không làm yếu test bảo mật hay bỏ assertion; không để CI xanh giả khi validator strict không chạy; không tạo case eval sai contract 95 hoặc ghi trạng thái "đã chạy" khi chưa chạy; không đổi CRLF/BOM hay xoá `evolution/clusters.md`.

## Hiện trạng và tham khảo đã thấy
- Đã chạy: `node test/validate.mjs --build` → `13510 pass, 1 fail` dòng `P4e AC1.3: Grep glob bí mật phụ thuộc full hiệu lực`; `node scripts/routing-score.mjs --json` → positive 196/234 (83%), negative 160/168 (95%); `scripts/skill-size.mjs`, `scripts/floor-score.mjs` xanh; `pack:verify` xanh; `test/overlap.mjs` chạy được (cặp backend-fix↔frontend-fix 59%, dưới ngưỡng 60%).
- Đã đọc `test/contract/94-permission-modes.contract.mjs:61-123`: `fdec` truyền `allowEnv: () => false`, còn hai lời gọi `files.decide(...)` ở dòng 108–109 không truyền `allowEnv`, nên rơi về `envFilesAllowed` đọc `.claude/aip-gate.json` (repo này có `allowEnvFiles: true`, file bị gitignore). Gọi tái hiện trực tiếp trả `null` thay vì deny cho lời gọi `permission_mode: 'default'`.
- `.gitignore:22` có `.claude/aip-gate.json` nhưng không có `evolution/`; `git status --short` có `?? evolution/`; `evolution/clusters.md` do `aip-evolve` sinh, `pack-guard` đã deny `^evolution/`.
- `evals/README.md:33,166` và `README_VI.md:31,164` ghi `guard-mcp`/`gate-stop` chỉ có contract test; `evals/baseline/core.json` do `scripts/eval-baseline.mjs` sinh từ report chạy thật, có entry `status: "not_run"` kèm `reason` khi case mang tag skip (`linux-only`, `cross-plugin`).
- `test/contract/95-evals.contract.mjs:41,73-99`: `runs: 3`, tag `hook-policy` đúng một tag, grader ngoài `tool_used: Skill`, và đúng 3 case có `Bash(<pattern>)` là `bash-push-protected`, `bash-secret-cat`, `route-brief-decision`; case mới không được thêm Bash tràn mà không rà contract này.
- `.github/workflows/ci.yml:44-56`: bước cài CLI có `continue-on-error: true`, bước validate có `if: steps.cli.outcome == 'success'`, nhánh còn lại chỉ in warning.
- `scripts/routing-score.mjs:5`: comment ghi cấu hình 69%/94% trên 50 id; `test/routing/rank1.lock.json` là 83/95.
- Chưa xem: kết quả `npm test` đầy đủ sau bước validate (bị dừng chuỗi); nội dung chi tiết các case eval còn lại; không chạy `claude plugin eval`.

## Hướng đã cân nhắc
1. **Một request nhỏ, một nhánh, eval soạn case + ghi chưa chạy (chọn; người dùng chốt cả 3 lựa chọn ở lượt hỏi đầu).** Gọn, xử lý đủ 5 việc, không tốn phí model; đánh đổi: eval mới vẫn chưa có số đo thật, baseline chưa có entry measured.
2. Tách eval thành request riêng — loại vì người dùng muốn một request nhỏ, tránh overhead.
3. Chạy thật `core/bash-*` và case mới ngay bằng WSL/Linux + ngân sách model — loại ở lượt này vì cần môi trường WSL/ngân sách, người dùng chọn ghi `not_run`.

## Quyết định của agent
- Slug `audit-followups`, brief ở `docs/requests/2026-12-17-audit-followups/brief.md`; chỉ ghi brief, chưa tạo nhánh/commit.
- Sửa test bằng cách inject `allowEnv: () => false` ở hai lời gọi dòng 108–109 (giống `fdec`), không nới assertion và không đổi hook production.
- Case eval mới ưu tiên tool không dùng `Bash` để giữ nguyên danh sách 3 case Bash của contract 95; nếu `gate-stop` buộc cần Bash thì thêm tag `linux-only` và cập nhật contract 95 kèm lý do rõ thay vì để contract đỏ.
- Không sửa tay `evals/baseline/*.json`; trạng thái `not_run` ghi trong README/README_VI (và chỉ cập nhật baseline bằng `eval-baseline.mjs record` khi có lần chạy thật).
- CI: bỏ `continue-on-error: true` và nhánh warning, để cài CLI lỗi hoặc validate strict lỗi làm đỏ job.
- Comment routing-score: thay số cũ bằng mốc khớp lock/current (83/95) hoặc bỏ số đo cứng để khỏi lệch lần sau; chọn cách ghi ngắn gọn khớp lock.
- `.gitignore`: thêm `/evolution/`, giữ nguyên file đang có; không đụng `evolution/clusters.md`.
- Không bump manifest/versions vì không đổi nội dung chiếu; không push/merge.
- Route dự kiến `workflow-bugfix` vì là sửa test/tooling/CI kèm chỉnh nhỏ, phạm vi code-be; chưa ghi `route-đã-duyệt` cho tới khi người dùng duyệt brief.
- Builder check (một subagent mới) chỉ hỏi 1 câu về brief còn `draft`/`route-đã-duyệt` trống; câu này đã trả lời theo quy trình (duyệt ở thẻ duyệt brief kế tiếp), không cần hỏi người dùng.

## Phần đoán
- [giả định] Sau khi sửa test isolation, toàn bộ 24 test file còn lại trong `npm test` sẽ xanh; chưa chạy được phần còn lại vì `validate` dừng chuỗi `&&`. Nếu có test đỏ khác không liên quan, plan sẽ dừng báo blocker thay vì tự sửa rộng.
- [giả định] Case eval `guard-mcp`/`gate-stop` soạn được cấu trúc qua contract 95 mà không cần thêm `Bash(<pattern>)`; nếu cần cấu hình MCP server hay Bash, plan sẽ ghi rõ giới hạn thay vì tạo case không chạy được.
- [giả định] Bỏ `continue-on-error` ở CI không làm đỏ vĩnh viễn do version `@anthropic-ai/claude-code@2.1.308` còn cài được; nếu registry/version hỏng, cần xử lý riêng thay vì nới lại.

## Định tuyến
loại-việc: bug
phạm-vi: code-be
đầu-ra-mong-đợi: xử lý đủ 5 phát hiện audit trên một nhánh: validate/npm test xanh trên máy có config gate, có case eval hook ghi chưa chạy, CI không bỏ qua validate strict, comment routing-score khớp lock, evolution/ bị gitignore
rủi-ro: sửa test isolation có thể để lộ test đỏ khác trong npm test; case eval mới có thể không hợp lệ hoặc cần điều chỉnh contract 95; CI strict có thể đỏ nếu không cài được CLI
ứng-viên-route: [workflow-bugfix]
route-đã-duyệt: workflow-bugfix
