# Requirement: Cài plugin Claude từ bản sao cố định, chặn build đè nguồn đang cài

## Yêu cầu gốc

Người dùng: "cài plugin cho máy này từ một bản sao cố định (copy, hoặc marketplace dist), chỉ cập nhật khi master đã merge. Có thể làm thêm một bước chặn: validate --build từ chối chạy khi build/ đang là nguồn plugin được cài. … Làm luôn". Route `workflow-feature`, cỡ thay đổi nhỏ: session chính ghi file này, không có `design.md` riêng.

## Bối cảnh (đã kiểm trên máy phát triển, chỉ đọc)

- `~/.claude/plugins/known_marketplaces.json` đăng ký marketplace `ai-engineering-platform` kiểu `directory`, `path` = `<repo>\build\claude`. Nguồn: `installClaudePlugin` gọi `claude plugin marketplace add <claudeMarketplaceDir()>`, mà `claudeMarketplaceDir()` = `<REPO_ROOT>/build/claude`.
- `installed_plugins.json` ghi `installPath` trong `~/.claude/plugins/cache/...`, nhưng Claude Code vẫn nạp skill và hook từ đường dẫn nguồn của marketplace directory: skill của chính phiên này nạp từ `<repo>\build\claude\plugins\core\skills\...`, và lỗi 09:46, 10:01 ngày 2026-12-21 ở project khác là `Cannot find module <repo>\build\claude\plugins\core\hooks\scripts\guard-bash.mjs`. [Inference] Đây là hành vi của Claude Code với marketplace directory; chưa đọc tài liệu chính thức xác nhận.
- `cli/build.mjs` gọi `rmrf(outDir)` rồi dựng lại. `npm test` mở đầu bằng `validate.mjs --build`, `aip install`/`aip update` gọi `ensureBuilt`. Mọi đường đều qua `cli/build.mjs`.
- Hệ quả: build hay test trong cây làm việc chính làm hook của mọi phiên Claude ở project khác lỗi vài giây, rồi chạy theo nội dung của nhánh đang checkout.

## Phạm vi

1. **R1 — Bản sao cố định.** Marketplace của claude plugin-mode (mọi scope) trỏ vào `<home>/.ai-engineering/marketplace/claude`, không vào `build/`. Bản sao được dựng bởi `aip install --as-plugin` và `aip update` (entry plugin-mode):
   - Nguồn là git checkout: lấy cây của commit `master` đã commit (đổi bằng biến `AIP_SNAPSHOT_REF`) qua index tạm (`GIT_INDEX_FILE` + `read-tree` + `checkout-index`), không đụng index, cây làm việc hay nhánh đang checkout; build bằng `cli/build.mjs` của chính commit đó với `--out <bản sao>.new`.
   - Nguồn là gói npm (không có `.git`): build của gói vào `--out <bản sao>.new`.
   - Đổi chỗ bằng rename (`claude` → `claude.old`, `claude.new` → `claude`, xoá `.old`); ghi `.aip-snapshot.json` `{ ref, commit, builtAt }`. Rename lỗi thì giữ bản cũ, xoá `.new`, báo lỗi rõ.
   - Marketplace đã đăng ký ở đường dẫn khác bản sao (máy hiện tại) thì `marketplace remove` rồi `marketplace add <bản sao>` trước khi cài lại plugin.
   - Plugin-mode không còn gọi `ensureBuilt('claude')` trên `build/` của repo.
2. **R2 — Bước chặn.** `cli/build.mjs` từ chối (exit 1, không xoá gì) khi thư mục output trùng, chứa, hoặc nằm trong `path` của một marketplace `directory` ở `<CLAUDE_CONFIG_DIR hoặc ~/.claude>/plugins/known_marketplaces.json`. Thông báo nêu marketplace, đường dẫn, và hai cách: build/test trong worktree, hoặc chuyển máy sang bản sao bằng `aip update -g`. Ghi đè tường minh: `AIP_ALLOW_INSTALLED_BUILD=1`. `validate.mjs --build`, `npm test`, `ensureBuilt` thừa hưởng vì cùng gọi `cli/build.mjs`.
3. **R3 — Tài liệu.** `README.md`/`README_VI.md` (mục cài plugin-mode), `docs/architecture.md`, `CLAUDE.md`: phiên phát triển build và test trong worktree; bản cài của máy chỉ đổi qua `aip update -g` sau khi merge `master`.
4. Version: nhánh chỉ đổi `cli/`, test và docs, không đổi nội dung chiếu, nên không bump; kiểm lock của `npm test` vẫn xanh.

Ngoài phạm vi: skills-mode global dùng junction vào `build/` (cùng loại rủi ro, ghi follow-up); nhánh `dist` trên GitHub; `aip check -g` in commit của bản sao; tự chạy `aip update -g` hay `claude plugin …` trên máy thật.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given repo git có `AIP_SNAPSHOT_REF=HEAD`, When dựng bản sao vào thư mục tạm, Then thư mục có `.claude-plugin/marketplace.json`, `.aip-snapshot.json` có `commit` = `git rev-parse HEAD`, không còn `claude.new`/`claude.old`; dựng lần hai cũng vậy.
- [ ] **AC1.2** — Given `claude` giả trên PATH, When `install({ mode: 'plugin' })` và `update()` plugin-mode, Then lệnh `marketplace add` nhận `<root>/.ai-engineering/marketplace/claude`, không chứa `build`.
- [ ] **AC1.3** — Given `known_marketplaces.json` giả đăng ký marketplace ở đường dẫn khác bản sao, When `update()` plugin-mode, Then `claude` giả nhận `marketplace remove` trước `marketplace add <bản sao>`; đăng ký đúng bản sao thì không có `remove`.
- [ ] **AC2.1** — Given `CLAUDE_CONFIG_DIR` giả đăng ký marketplace directory = thư mục `--out`, When `node cli/build.mjs --target claude --out <dir>`, Then exit khác 0, stderr nêu `AIP_ALLOW_INSTALLED_BUILD` và worktree, file mốc trong `<dir>` còn nguyên.
- [ ] **AC2.2** — Cùng điều kiện AC2.1 với `AIP_ALLOW_INSTALLED_BUILD=1`, Then exit 0 và `<dir>/.claude-plugin/marketplace.json` tồn tại.
- [ ] **AC3.1** — `CLAUDE.md`, `docs/architecture.md`, `README.md`, `README_VI.md` nêu: build và test trong worktree; `AIP_ALLOW_INSTALLED_BUILD`; bản sao ở `~/.ai-engineering/marketplace/claude` chỉ đổi qua `aip update -g` từ `master`.
- [ ] **AC4.1** — `npm test` xanh trong worktree của nhánh.

## Lệnh người dùng tự chạy sau merge (không chạy trong request)

Sau khi merge vào `master` và cây chính đã về `master` hoặc nhánh nào cũng được (bản sao lấy từ `master`):

1. `aip update -g` — dựng bản sao từ `master`, gỡ đăng ký marketplace ở `build\claude`, đăng ký lại ở `~/.ai-engineering/marketplace/claude`, cài lại plugin.
2. Kiểm: `claude plugin marketplace list` thấy `ai-engineering-platform` trỏ vào `~/.ai-engineering/marketplace/claude`.
3. Mở phiên Claude mới (hoặc `/plugin` → reload) ở các project đang mở.
