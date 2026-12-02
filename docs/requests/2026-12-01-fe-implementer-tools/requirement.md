# Requirement: allowlist tools cho frontend-implementer
- Trạng thái: merged 8db0c795268f1075ab5d8fff030a7612a5e16dcf (lúc merge bump frontend 1.18.5 vì master đã ở 1.18.4 sau reference-toc)
## Yêu cầu gốc
Agent `frontend-implementer` PHẢI khai `tools` như 15 agent còn lại trong `plugins/*/agents/`, và hệ thống PHẢI có một test ở lớp contract bảo đảm mọi agent khai `tools`.
## Bối cảnh
- Brief chung: `docs/requests/2026-12-01-quality-score-improvements/brief.md` (nhánh `feature/eval-baseline`), mục 4, phần 4a. Rubric OWASP Agentic 2026 (ASI02/ASI03, quyền tối thiểu) trừ điểm an toàn của frontend vì agent này không có allowlist nên nhận mọi tool, kể cả schema mọi MCP tool (test cũ ghi ~33K token, đo 2026-10-30).
- `test/contract/80-frontmatter.contract.mjs` đang pin ngoại lệ `noTools === 'frontend-implementer'` với lý do "cần MCP Figma". Skill `frontend-implement` (`references/input-adapters.md`, Adapter B) dùng MCP tool của Figma trong session và hạ về Adapter C (ảnh) khi không có.
- Agent làm việc thật sự chỉ cần: đọc `project-knowledge/` và blueprint (Read, Grep, Glob), tạo/sửa file trong slice được giao (Edit, Write), chạy `tsc`/lint/build (Bash), nạp skill (Skill), cộng Figma MCP khi đầu vào là Figma. Không cần Agent, WebFetch, WebSearch hay MCP khác.
- Tài liệu Claude Code (`code.claude.com/docs/en/sub-agents`): wildcard `mcp__<server>__*` dùng được trong `tools`; không có cách khai độc lập tên server. Tên server Figma tuỳ máy (`figma` hoặc `plugin_figma_figma`). [Unverified] `tools` của plugin agent có được runtime áp dụng đúng với MCP hay không: chưa chạy thử.
## Ràng buộc
- Giữ đúng định dạng khoá của các agent khác: một dòng `tools: a, b, c` ở frontmatter nguồn.
- Quyết định G1 (người dùng chọn 2026-12-01): built-in `Read, Edit, Write, Bash, Grep, Glob, Skill` cộng `mcp__figma__*` và `mcp__plugin_figma_figma__*`. Người dùng có server Figma tên khác thì tự thêm wildcard của họ (ghi trong thân agent).
- Không đụng: description skill backend, `evals/`, `references/*.md`, `workflows/`.
- Bump `plugins/frontend/.manifest.json`, build, `node cli/lib/versions.mjs --lock`.
## Tiêu chí chấp nhận
- [ ] **AC1.1** — Given nguồn `plugins/frontend/agents/frontend-implementer.md` When đọc frontmatter Then có đúng một dòng `tools:` gồm `Read, Edit, Write, Bash, Grep, Glob, Skill, mcp__figma__*, mcp__plugin_figma_figma__*` và không có `Agent`.
- [ ] **AC1.2** — Given build `claude` When đọc `build/claude/plugins/frontend/agents/frontend-implementer.md` Then dòng `tools:` mang cùng danh sách và các ký tự `*`, `_` không bị đổi hay bao dấu nháy làm hỏng giá trị.
- [ ] **AC1.3** — Given `test/contract/80-frontmatter.contract.mjs` When thêm một agent không khai `tools` (hoặc gỡ `tools` của agent hiện có) Then test đỏ; với repo hiện tại danh sách agent thiếu `tools` rỗng và ngoại lệ `frontend-implementer` đã bị gỡ.
- [ ] **AC1.4** — Given build mới When chạy `node test/validate.mjs --build` Then chỉ còn lỗi đã biết `P4e AC1.3: Grep glob bí mật phụ thuộc full hiệu lực` (cấu hình cục bộ), không lỗi mới.
- [ ] **AC1.5** — Given build mới When chạy `claude plugin validate build/claude/plugins/frontend --strict` Then exit 0.
- [ ] **AC1.6** — Given đã bump version frontend When chạy `node cli/lib/versions.mjs --lock` rồi validate Then `plugins/_versions.lock.json` khớp build.
