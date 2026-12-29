# Spec: install-lifecycle

Cập nhật: 2026-12-28

## Mục đích

`aip install/uninstall/update/check` đặt nội dung đã build vào project hoặc home của người dùng mà không làm mất file của họ, và gỡ đúng những gì đã đặt.

## Phạm vi

- Gồm: `cli/lib/install.mjs`, `cli/lib/paths.mjs`, `cli/lib/managed-block.mjs`; manifest `.ai-engineering/manifest.json`; gỡ khối baseline legacy ở file chỉ dẫn global và cảnh báo khối baseline khi `check`; hàm so trạng thái khối baseline (R14).
- Không gồm: sinh file ở `build/` (`projection`), `aip init`, wizard và các lệnh `stats`/`mode` (`cli-wizard`), nội dung của `core/agents/AGENTS.template.md` (`baseline`).
- Không có request nào trong `docs/requests/` đưa ra năng lực này; mọi yêu cầu dưới đây được viết lại từ code và test hiện có, nên nguồn là đường dẫn code, không phải `design.md`.

## Yêu cầu

- **install-lifecycle/R1** — Mọi lệnh nhận scope `project` (mặc định, gốc = cwd) hoặc `global` (`-g`, gốc = home); biến `AIE_INSTALL_ROOT` ghi đè gốc scope. Nguồn: `cli/lib/paths.mjs` (`scopeRoot`), `test/install.test.mjs` [Unverified: request đã đưa ra].
- **install-lifecycle/R2** — Mỗi lần cài ghi vào `<scope-root>/.ai-engineering/manifest.json` các `files[]` và `links[]` của entry (`managed[]` chỉ còn ở manifest do bản cũ ghi, xem R6); `uninstall` chỉ xoá đường dẫn có trong manifest, không xoá đích của link, và dọn thư mục cha vừa rỗng. Nguồn: `cli/lib/install.mjs` (`install`, `uninstall`, `removeFileAndPruneEmpty`) [Unverified: chưa chạy uninstall thật để kiểm "không xoá đích của link"]; [2026-11-04-project-baseline-init](../../requests/2026-11-04-project-baseline-init/design.md) (đổi)
- **install-lifecycle/R3** — Khi đặt file, `install` không đè file đã tồn tại mà không do lần cài của chính nó đặt: file đó bị bỏ qua và báo trong danh sách skipped. Nguồn: `cli/lib/install.mjs` (`copyFileRec`).
- **install-lifecycle/R4** — Ưu tiên symlink (junction cho thư mục trên Windows); khi `aip` chạy từ trong `node_modules` thì copy thay vì link, và `update` không `git pull` (chỉ pull khi gốc có `.git` và không nằm trong `node_modules`). Nguồn: `cli/lib/install.mjs` (`linkDisabledForRoot`, `shouldGitPull`), `test/install.test.mjs`.
- **install-lifecycle/R5** — `install`, `uninstall` và `update` không ghi khối baseline vào file chỉ dẫn ở mọi scope. Khối nằm giữa marker `<!-- AI-ENGINEERING:BEGIN AGENTS_BASELINE -->` và `<!-- AI-ENGINEERING:END AGENTS_BASELINE -->`, do `aip init` ghi (`cli-wizard/R8`). Nguồn: `cli/lib/install.mjs` (không còn đường ghi khối), `cli/lib/init.mjs` (nơi ghi khối), `test/install.test.mjs`; [2026-11-04-project-baseline-init](../../requests/2026-11-04-project-baseline-init/design.md) (đổi)
- **install-lifecycle/R6** — `managed[]` do bản cũ ghi chỉ được gỡ ở scope global, khi entry bị thay hoặc gỡ (`uninstallEntries`) hoặc ở nhánh `plugin-refresh` của `update`; ở project không sửa file: entry bị thay hoặc gỡ mất cả entry, entry plugin-mode qua `update` bỏ trường `managed`, entry khác giữ `managed[]` tới khi bị đụng (không đường nào đọc trường này ở project). Không còn đếm tham chiếu. Nguồn: `cli/lib/install.mjs` (`cleanLegacyManaged`, `uninstallEntries`); [2026-11-04-project-baseline-init](../../requests/2026-11-04-project-baseline-init/design.md) (đổi)
- **install-lifecycle/R7** — Khi gỡ khối baseline legacy ở scope global, file chỉ dẫn là symlink/junction bị bỏ qua kèm cảnh báo và file đích không đổi byte; file có marker hỏng được giữ nguyên kèm cảnh báo, không ném. Mọi provider, kể cả `cursor` và `antigravity`, đều không nhận khối khi install (governance đã inline; `AGENTS.md` của antigravity là symlink vào `build/`, ghi sẽ sửa build output). Nguồn: `cli/lib/install.mjs` (`cleanLegacyManaged`); [2026-11-03-audit-mustfix](../../requests/2026-11-03-audit-mustfix/design.md) (đổi); [2026-11-04-project-baseline-init](../../requests/2026-11-04-project-baseline-init/design.md) (đổi)
- **install-lifecycle/R8** — `antigravity` không nằm trong `PROVIDERS` mặc định: không hiện trong wizard và không được cài khi chọn `all`; chỉ cài khi truyền tường minh `--provider antigravity`. Nguồn: `cli/lib/paths.mjs` (chú thích PENDING).
- **install-lifecycle/R9** — Workflow chỉ được cài cho `claude` và `codex` (`WORKFLOW_PROVIDERS`); khi chọn workflow, skill mà nó cần được kéo theo qua `expandWorkflowDeps`. Nguồn: `cli/lib/workflows.mjs`, `cli/lib/install.mjs` (`stripUnsupportedWorkflows`) [Unverified: phần mở rộng phụ thuộc chỉ chưa đọc thân hàm `expandWorkflowDeps`].
- **install-lifecycle/R10** — `aip check` (doctor Claude) chỉ so version với nguồn cho bản ghi `claude plugin list --json` thuộc scope đang kiểm: bản ghi có `projectPath` khác gốc của scope (project khác) bị bỏ; bản ghi scope user và bản ghi của chính gốc đó được giữ. Cảnh báo "đã cài dạng plugin" của install skills-mode dùng cùng bộ lọc. Nguồn: [2026-10-30-part-mode-trial-gaps](../../requests/2026-10-30-part-mode-trial-gaps/design.md) (thêm); test `test/contract/60-versions.contract.mjs`.
- **install-lifecycle/R11** — Manifest hỏng (JSON lỗi, hoặc không có mảng `installs`) làm lệnh ném lỗi nêu manifest và giữ nguyên file, không bị coi là trống; manifest ghi qua file tạm rồi rename. `install` ghi manifest sau từng provider, nên lỗi ở provider sau không làm mất dấu provider đã xong. Nguồn: [2026-11-03-audit-mustfix](../../requests/2026-11-03-audit-mustfix/design.md) (thêm); [2026-11-04-project-baseline-init](../../requests/2026-11-04-project-baseline-init/design.md) (đổi)
- **install-lifecycle/R12** — Cờ `--provider`, `--plugin`, `--skill`, `--target` thiếu giá trị (hết đối số, giá trị bắt đầu bằng `-`, hoặc dạng `=` rỗng) bị `parse` từ chối thay vì rơi về "không lọc". Nguồn: [2026-11-03-audit-mustfix](../../requests/2026-11-03-audit-mustfix/design.md) (thêm)
- **install-lifecycle/R13** — `aip check` (doctor) chỉ đọc, không ném và thoát mã 0; cảnh báo khi: file global `~/.claude/CLAUDE.md` hoặc `~/.codex/AGENTS.md` còn khối baseline (ở mọi scope; gợi ý `aip update -g`, lệnh này chỉ gỡ được khi manifest global còn entry ghi file đó trong `managed[]`, không thì xoá tay vùng giữa marker); ở scope project, `AGENTS.md` có khối khác template (so sau chuẩn hoá `\r\n`, gợi ý `aip init`), `CLAUDE.md` thiếu `@AGENTS.md` (chỉ khi `AGENTS.md` có khối hợp lệ, gợi ý `aip init`) hoặc còn khối hợp lệ (luôn báo, kể cả khi `AGENTS.md` chưa có hoặc không có marker, gợi ý `aip init`); `AGENTS.md`/`CLAUDE.md` là symlink/junction thì bỏ qua như `aip init` (không gợi ý init cho file đó; khi `AGENTS.md` là link, `CLAUDE.md` chỉ còn cảnh báo marker hỏng, không xét import hay khối); marker hỏng ở các file trên (kể cả `CLAUDE.md` khi chưa có `AGENTS.md`). Project chưa có `AGENTS.md`, hoặc `AGENTS.md` không có marker, thì không báo "thiếu `@AGENTS.md`" và không có cảnh báo nào khác ngoài "còn khối" ở `CLAUDE.md`. Nguồn: [2026-11-04-project-baseline-init](../../requests/2026-11-04-project-baseline-init/design.md) (thêm); `test/install.test.mjs`.

- **install-lifecycle/R14** — Trạng thái khối baseline của `AGENTS.md` do một hàm thuần `baselineStatus` trong `cli/lib/managed-block.mjs` quyết định, trả `none` (không có marker), `broken` (marker hỏng), `current` (khối giống template) hoặc `stale` (khác template); so sau khi chuẩn hoá `\r\n` về `\n`, marker không mang băm hay phiên bản. `baselineDigest` là sha256 của khối đã chuẩn hoá đó. `aip check` dùng `baselineStatus` cho cảnh báo của R13. Khi build cho Claude, adapter ghi `plugins/core/hooks/baseline.json` dạng `{ "sha256": … }` (băm khối của `core/agents/AGENTS.template.md`) để hook `session-start` đối chiếu mà không import từ `cli/` (hooks-gates/R26); test parity giữ hai cách băm cùng kết quả. Không ghi gì ngoài hai marker. Nguồn: [2026-12-08-rules-audit-tool](../../requests/2026-12-08-rules-audit-tool/design.md) (thêm); `test/managed-block.test.mjs`, `test/contract/90-hooks.contract.mjs`
- **install-lifecycle/R15** — Khi cài Antigravity, mọi skill được chọn có mặt trong `docs/workflow/`, dù bản build của skill là thư mục `<id>/` hay file phẳng `<id>.md`. Nguồn: [2026-12-28-provider-install-fixes](../../requests/2026-12-28-provider-install-fixes/design.md) (thêm); `test/install.test.mjs`
- **install-lifecycle/R16** — Với Cursor và Antigravity, bản core riêng (rule `core-00-principles.mdc`; `AGENTS.md` và `docs/workflow/` của bundle core) chỉ được đặt khi không có plugin nào khác được chọn: cài thêm plugin thì bản core riêng được gỡ, gỡ hết plugin thì đặt lại. Nguồn: [2026-12-28-provider-install-fixes](../../requests/2026-12-28-provider-install-fixes/design.md) (thêm); `test/install.test.mjs`
- **install-lifecycle/R17** — Khi gỡ hoặc cài lại, `AGENTS.md` là file thường có marker khối baseline được giữ nguyên byte kèm cảnh báo, dù manifest ghi nó là file (bản cài copy) hay là link đã bị thay bằng file thường; file rời khỏi manifest, nên bản cài sau không đặt đè `AGENTS.md` của nó. Không có marker thì file được gỡ như các file khác. Nguồn: [2026-12-28-provider-install-fixes](../../requests/2026-12-28-provider-install-fixes/design.md) (thêm); `test/install.test.mjs`
- **install-lifecycle/R18** — Mục trong `files[]` và `links[]` của manifest trỏ ra ngoài gốc cài không được dùng để xoá: aip bỏ qua kèm cảnh báo và vẫn gỡ các mục nằm trong gốc. Phép kiểm so chuỗi đường dẫn, không phân giải junction hay symlink của thư mục cha; đường dẫn tuyệt đối luôn bị bỏ qua. Nguồn: [2026-12-28-provider-install-fixes](../../requests/2026-12-28-provider-install-fixes/design.md) (thêm); `test/install.test.mjs`
- **install-lifecycle/R19** — Entry plugin-mode của manifest có `plugins`, `marketplace` hoặc `cliScope` chứa ký tự ngoài chữ, số, `.`, `_`, `-` (hoặc bắt đầu bằng ký tự không phải chữ, số) bị bỏ qua cả entry kèm cảnh báo, nên giá trị đó không đi vào dòng lệnh `claude`. Nguồn: [2026-12-28-provider-install-fixes](../../requests/2026-12-28-provider-install-fixes/design.md) (thêm); `test/install.test.mjs`

## Lịch sử

| Ngày | Request | ID | Thêm/đổi/bỏ |
|---|---|---|---|
| 2026-10-23 | không có request gốc (backfill từ code) | install-lifecycle/R1 | thêm |
| 2026-10-23 | không có request gốc (backfill từ code) | install-lifecycle/R2 | thêm |
| 2026-10-23 | không có request gốc (backfill từ code) | install-lifecycle/R3 | thêm |
| 2026-10-23 | không có request gốc (backfill từ code) | install-lifecycle/R4 | thêm |
| 2026-10-23 | không có request gốc (backfill từ code) | install-lifecycle/R5 | thêm |
| 2026-10-23 | không có request gốc (backfill từ code) | install-lifecycle/R6 | thêm |
| 2026-10-23 | không có request gốc (backfill từ code) | install-lifecycle/R7 | thêm |
| 2026-10-23 | không có request gốc (backfill từ code) | install-lifecycle/R8 | thêm |
| 2026-10-23 | không có request gốc (backfill từ code) | install-lifecycle/R9 | thêm |
| 2026-10-30 | [2026-10-30-part-mode-trial-gaps](../../requests/2026-10-30-part-mode-trial-gaps/design.md) | install-lifecycle/R10 | thêm |
| 2026-11-03 | [2026-11-03-audit-mustfix](../../requests/2026-11-03-audit-mustfix/design.md) | install-lifecycle/R7 | đổi |
| 2026-11-03 | [2026-11-03-audit-mustfix](../../requests/2026-11-03-audit-mustfix/design.md) | install-lifecycle/R11 | thêm |
| 2026-11-03 | [2026-11-03-audit-mustfix](../../requests/2026-11-03-audit-mustfix/design.md) | install-lifecycle/R12 | thêm |
| 2026-11-04 | [2026-11-04-project-baseline-init](../../requests/2026-11-04-project-baseline-init/design.md) | install-lifecycle/R2 | đổi |
| 2026-11-04 | [2026-11-04-project-baseline-init](../../requests/2026-11-04-project-baseline-init/design.md) | install-lifecycle/R5 | đổi |
| 2026-11-04 | [2026-11-04-project-baseline-init](../../requests/2026-11-04-project-baseline-init/design.md) | install-lifecycle/R6 | đổi |
| 2026-11-04 | [2026-11-04-project-baseline-init](../../requests/2026-11-04-project-baseline-init/design.md) | install-lifecycle/R7 | đổi |
| 2026-11-04 | [2026-11-04-project-baseline-init](../../requests/2026-11-04-project-baseline-init/design.md) | install-lifecycle/R11 | đổi |
| 2026-11-04 | [2026-11-04-project-baseline-init](../../requests/2026-11-04-project-baseline-init/design.md) | install-lifecycle/R13 | thêm |
| 2026-12-08 | [2026-12-08-rules-audit-tool](../../requests/2026-12-08-rules-audit-tool/design.md) | install-lifecycle/R14 | thêm |
| 2026-12-28 | [2026-12-28-provider-install-fixes](../../requests/2026-12-28-provider-install-fixes/design.md) | install-lifecycle/R15 | thêm |
| 2026-12-28 | [2026-12-28-provider-install-fixes](../../requests/2026-12-28-provider-install-fixes/design.md) | install-lifecycle/R16 | thêm |
| 2026-12-28 | [2026-12-28-provider-install-fixes](../../requests/2026-12-28-provider-install-fixes/design.md) | install-lifecycle/R17 | thêm |
| 2026-12-28 | [2026-12-28-provider-install-fixes](../../requests/2026-12-28-provider-install-fixes/design.md) | install-lifecycle/R18 | thêm |
| 2026-12-28 | [2026-12-28-provider-install-fixes](../../requests/2026-12-28-provider-install-fixes/design.md) | install-lifecycle/R19 | thêm |
