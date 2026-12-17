# Baseline token diet

Đo ngày 2026-12-17. Ký tự đếm theo code point (`[...text].length`), không đếm byte.

- Commit HEAD lúc đo: `0ffa9fb6d58e5f9be4101449a17e461fdddf0ffd`
- `master`: `83aaa061b73d1b501f7f54982a582cba844d65f3`
- `git merge-base HEAD master`: `83aaa061b73d1b501f7f54982a582cba844d65f3` (bằng master, nhánh đã chứa master, không cần gộp)
- Khác biệt `83aaa061..HEAD` chỉ là 9 file trong `docs/requests/2026-12-17-token-diet/`, không đổi nội dung nào được đo.
- Đã chạy `npm run build` trước khi đo file đã build.

## Số đo nền

| Đại lượng | Số nền (design.md) | Lệnh | Số đo lại |
|---|---|---|---|
| Khoá routing | positive 83, negative 95 | đọc `test/routing/rank1.lock.json` | positive 83, negative 95 (khớp) |
| Routing hiện tại | 196/234 = 83%, 160/168 = 95% | `node scripts/routing-score.mjs` | 196/234 (83%), 160/168 (95%) (khớp) |
| Σ `description` skill xuất bản | 21.967 (routable 16.043, "Không dùng khi" 5.924), 55 skill | đoạn `node` dùng `loadCore`, `loadWorkflows`, `loadPlugins`, `offeredCatalog`; lệnh `scripts/floor-score.mjs` mà design nêu chưa có trong repo | 21.967 (16.043 / 5.924), 55 skill (khớp) |
| Σ `description` agent | 3.995, 17 agent | cùng đoạn `node`, duyệt `p.agents` | 3.995, 17 agent (khớp) |
| `CLAUDE.md` | 24.078 | `node -e` đếm code point | 24.078 (khớp) |
| `CLAUDE.md` mục `## Architecture` | 16.308 | `node -e` cắt từ `## Architecture` đến heading `#`/`##` kế tiếp | 16.308 (khớp) |
| `AGENTS.md` | 11.456 | `node -e` đếm code point | 11.456 (khớp) |
| `AGENTS.md` mục `### Testing` | 1.716 | như trên, cắt theo `###` | 1.716 (khớp) |
| `AGENTS.md` mục `### Comments` | 797 | như trên | 797 (khớp) |
| `SKILL.md` đã build (không tính `drafts/`) | 61 file, 18 file > 12.000 | đệ quy `build/claude/**/skills/*/SKILL.md`, loại `build/claude/drafts/` | 61 file, 18 file > 12.000 (khớp) |
| 8 skill đích | 14.320–17.056 | `SKILL.md` của `workflow-feature` 14.976, `workflow-bugfix` 14.992, `workflow-performance` 14.948, `workflow-security-review` 14.950, `workflow-orchestrator` 14.997, `plan-execution` 16.883, `artifact-templates` 17.056, `brainstorming` 14.320 | khoảng 14.320–17.056 (khớp) |
| `task-loop.md` | 42.156 | `node -e` đếm code point | 42.156 (khớp) |
| Tiền Anthropic 14 ngày, tiền model ngoài Anthropic | $202,26; deepseek-v4-flash $346,75 | không đo lại trong task này (`aip stats --usage` chạy ở checkout chính) | [Unverified] không đo lại |
| Test | `npm test` đỏ 1 ca (`P4e AC1.3`) | không chạy lại `npm test` trong task này | [Unverified] không đo lại |

Ghi chú về lệnh: design gọi `scripts/floor-score.mjs` và `scripts/skill-size.mjs`, hai file này chưa có trong repo (sẽ tạo ở part 03/04). Số đo ở bảng trên dùng `node` trực tiếp thay cho hai script đó.

## Đối chiếu khẳng định với code

| Khẳng định | file:line | Kết quả |
|---|---|---|
| Khoá routing positive 83, negative 95 | `test/routing/rank1.lock.json:3` và `:6` | khớp |
| Routing 196/234 và 160/168 | `scripts/routing-score.mjs` (đầu ra của lệnh) | khớp |
| Σ `description` lấy từ danh mục đã xuất bản | `cli/lib/install.mjs:402` (`offeredCatalog`) | khớp |
| Nguồn skill core, workflows, plugins | `cli/lib/plugins.mjs:95` (`loadCore`), `:288` (`loadWorkflows`), `:348` (`loadPlugins`) | khớp |
| `CLAUDE.md` 24.078 ký tự | `CLAUDE.md` (toàn file) | khớp |
| Mục Architecture 16.308 | `CLAUDE.md:53` (`## Architecture`) | khớp |
| `AGENTS.md` 11.456 ký tự | `AGENTS.md` (toàn file) | khớp |
| Testing 1.716 và Comments 797 | `AGENTS.md:56` (`### Testing`), `AGENTS.md:41` (`### Comments`) | khớp |
| 61 `SKILL.md` đã build, 18 file > 12.000 | `build/claude/plugins/*/skills/*/SKILL.md` (sinh bởi `cli/build.mjs`) | khớp |
| 8 skill đích nằm trong 14.320–17.056 | `build/claude/plugins/core/skills/{plan-execution,artifact-templates,brainstorming}/SKILL.md`, `build/claude/plugins/workflows/skills/workflow-{feature,bugfix,performance,security-review,orchestrator}/SKILL.md` | khớp |
| `task-loop.md` 42.156 ký tự | `core/skills/plan-execution/references/task-loop.md` | khớp |
| Lệnh `scripts/floor-score.mjs`, `scripts/skill-size.mjs` có sẵn | không có file nào trong `scripts/` | lệch (lệnh chưa tồn tại, dùng `node` thay thế) |
