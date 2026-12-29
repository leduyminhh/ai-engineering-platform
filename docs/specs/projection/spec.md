# Spec: projection

Cập nhật: 2026-12-29

## Mục đích

Chiếu nội dung canonical (`plugins/`, `core/`, `workflows/`) thành file native của từng provider qua adapter thuần, và giữ phiên bản projected nhất quán với nội dung.

## Phạm vi

- Gồm: `cli/build.mjs`, `adapters/*/adapter.mjs`, `adapters/_shared/`, khoá `model`/`effort` của agent khi chiếu, việc ship `graph.json`, cổng phiên bản (`plugins/_versions.lock.json`).
- Không gồm: cài file đã build vào project đích (`install-lifecycle`), nội dung workflow và `graph.json` (`workflows`), hook của core (`hooks-gates`).
- Phạm vi spec: các request `docs/requests/` chỉ chạm một phần projection; R1, R6, R7 không có request gốc nên nguồn là code và test (xem chú thích từng dòng).

## Yêu cầu

- **projection/R1** — Mỗi adapter trong `adapters/<provider>/adapter.mjs` là hàm thuần `build(plugins, ctx) → fileEntry[]`; `cli/build.mjs` tự phát hiện adapter theo quy ước thư mục và là nơi duy nhất ghi file ra `build/<provider>/`. Nguồn: không có request gốc; xác minh ở `cli/build.mjs`, `adapters/` [Unverified: request đã đưa ra].
- **projection/R2** — Mọi agent nguồn khai `model` (`sonnet|opus|haiku|fable|inherit` hoặc ID `claude-*`); agent `sonnet` khai thêm `effort`; validator báo lỗi nêu tên agent khi thiếu `model`, `model` ngoài tập, `sonnet` mà không khai `effort` thuộc `low|medium|high|xhigh|max`, `opus` mà `effort` khác `medium`/`high`, hoặc `inherit` mà body không nêu lý do. Mức `effort` của từng agent `sonnet` theo [ADR-0013](../../decisions/0013-explicit-agent-effort.md). Nguồn: [2026-10-21-model-session-routing](../../requests/2026-10-21-model-session-routing/design.md) (thêm), [2026-12-23-effort-explicit](../../requests/2026-12-23-effort-explicit/design.md) (đổi)
- **projection/R3** — Build Claude ghi `model` và `effort` của agent vào frontmatter; build Codex chỉ ghi `model_reasoning_effort` khi agent không có `model` hoặc là `inherit`, nên effort của tầng model Claude không sang Codex. Nguồn: [2026-10-21-model-session-routing](../../requests/2026-10-21-model-session-routing/design.md) (thêm)
- **projection/R4** — `graph.json` của workflow được chiếu byte-for-byte cạnh `SKILL.md` của workflow ở build Claude và Codex (`WORKFLOW_PROVIDERS`); Cursor và Antigravity không có. Nguồn: [2026-10-20-workflow-graph](../../requests/2026-10-20-workflow-graph/design.md) (thêm)
- **projection/R5** — `aip build` thoát mã 1 khi `graph.json` của một workflow không hợp lệ theo `checkGraph`/`checkGraphAgainstBody`. Nguồn: [2026-10-23-supervisor-worker-contract](../../requests/2026-10-23-supervisor-worker-contract/design.md) (thêm) [Unverified: design không có AC riêng cho mã thoát; xác minh ở `cli/build.mjs:104` và commit 4afeaa7]
- **projection/R6** — `node cli/lib/versions.mjs --lock` từ chối ghi `plugins/_versions.lock.json` khi hash build của một plugin đổi mà `version` trong `.manifest.json` không cao hơn version trong lock của nhánh gốc (`git show <ref>:plugins/_versions.lock.json`, `<ref>` mặc định `master`, đổi bằng `--base <ref>`; ref bắt đầu bằng `-` thì thoát 2), nên mỗi nhánh bump một lần; không đọc được lock nhánh gốc thì in cảnh báo và áp luật cũ (version chưa đổi so với lock trên nhánh thì từ chối). Không ghi khi build thiếu plugin đã có trong lock; `npm test` đỏ nếu lock lệch build. Nguồn: code `cli/lib/versions.mjs` (`planLock`, `lockDecision`, `readBaseLock`) và `test/contract/60-versions.contract.mjs`; đổi bởi [2026-12-18-execution-weight-cut](../../requests/2026-12-18-execution-weight-cut/design.md)
- **projection/R7** — Skill draft (chưa có trong `plugins/_published.json`) build vào `build/claude/drafts/<plugin>/…` thay vì cây chính, trừ khi truyền `--include-draft`. Nguồn: không có request gốc; xác minh ở `cli/build.mjs` [Unverified: request đã đưa ra; hành vi `_published.json` ở phía wizard thuộc `cli-wizard`/`install-lifecycle`, chưa kiểm].
- **projection/R8** — Ngoài bản của từng plugin, build Cursor phát `core/.cursor/rules/core-00-principles.mdc` (`alwaysApply: true`, principles core) và build Antigravity phát bundle `core/` gồm `AGENTS.md` và `docs/workflow/` chứa skill core; hai bản này chỉ dùng cho bản cài riêng core (install-lifecycle/R16). Nguồn: [2026-12-28-provider-install-fixes](../../requests/2026-12-28-provider-install-fixes/design.md) (thêm); `test/contract/20-build.contract.mjs`, `test/install.test.mjs`
- **projection/R9** — Bản chiếu Codex, Cursor, Antigravity lọc khỏi file hướng dẫn (`.md`, `.mdc`, `.toml`) ở tầng adapter các chuỗi và đoạn riêng Claude có trong danh sách cố định của `adapters/_shared/neutral.mjs`: một số tên model, tên công cụ, permission mode, cờ dòng lệnh, tên hook, kiểu gọi `plugin:skill`, cùng các đoạn và câu khai đích danh về tính năng của Claude hoặc hook của aip; nội dung ngoài danh sách giữ nguyên. Script, `*.template.md` và file dưới `*-init/templates/` giữ nguyên byte; bản Claude không lọc. Nguồn: [2026-12-29-provider-content-filter](../../requests/2026-12-29-provider-content-filter/design.md) (thêm); `test/contract/61-provider-neutral.contract.mjs`

## Lịch sử

| Ngày | Request | ID | Thêm/đổi/bỏ |
|---|---|---|---|
| 2026-10-23 | [2026-10-21-model-session-routing](../../requests/2026-10-21-model-session-routing/design.md) | projection/R2 | thêm |
| 2026-10-23 | [2026-10-21-model-session-routing](../../requests/2026-10-21-model-session-routing/design.md) | projection/R3 | thêm |
| 2026-10-23 | [2026-10-20-workflow-graph](../../requests/2026-10-20-workflow-graph/design.md) | projection/R4 | thêm |
| 2026-10-23 | [2026-10-23-supervisor-worker-contract](../../requests/2026-10-23-supervisor-worker-contract/design.md) | projection/R5 | thêm |
| 2026-12-18 | [2026-12-18-execution-weight-cut](../../requests/2026-12-18-execution-weight-cut/design.md) | projection/R6 | đổi |
| 2026-12-23 | [2026-12-23-effort-explicit](../../requests/2026-12-23-effort-explicit/design.md) | projection/R2 | đổi |
| 2026-12-28 | [2026-12-28-provider-install-fixes](../../requests/2026-12-28-provider-install-fixes/design.md) | projection/R8 | thêm |
| 2026-12-29 | [2026-12-29-provider-content-filter](../../requests/2026-12-29-provider-content-filter/design.md) | projection/R9 | thêm |
