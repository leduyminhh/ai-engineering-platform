# AI Engineering Platform

`ai-engineering-platform` (CLI: `aip`) là nền tảng plugin giữ **một nguồn sự thật
duy nhất** cho nội dung năng lực AI-agent và chiếu (project) nó ra layout gốc của
**Codex, Claude Code, Cursor, và Google Antigravity**. Viết năng lực MỘT LẦN dưới
`plugins/` và `core/`; CLI sinh skill/marketplace/rules/workflow cho từng provider
vào project đích. `aip init` ghi khối baseline "AI Engineering" vào `AGENTS.md` của project
đó; `CLAUDE.md` import file này.

Pure ESM, **zero runtime dependency**, không có bước build. Node.js 20+.

> English: xem [README.md](README.md).

## Bắt đầu nhanh

```bash
git clone https://github.com/leduyminhh/ai-engineering-platform.git
cd ai-engineering-platform
npm install        # không biên dịch gì — chỉ cài dev tooling
npm test           # mọi suite phải pass
npm link           # đưa `aip` lên PATH
```

Cài năng lực vào project khác:

```bash
cd /duong-dan/project
aip                                   # wizard tương tác
# hoặc non-interactive:
aip install --provider claude --plugin backend --yes
aip install --provider all --plugin all --yes
aip install --provider codex --plugin all -g   # scope global
# chọn skill lẻ (plugin/skill):
aip install --provider claude --skill backend/backend-init,core/git-workflow --yes
aip uninstall --skill backend/backend-migrate-architecture --yes
```

`aip` và `ai-engineering-platform` gọi cùng một CLI. `aip --help` in hướng dẫn.

## Cài từ npm

Người dùng cuối không cần clone repo — gói `ai-engineering-platform` phát hành trên npm
registry, hai bin `aip` và `ai-engineering-platform` trỏ cùng một CLI.

> **Gói npm chỉ ship core** — nguyên tắc nền tảng và skill `git-workflow` / `git-release` / `artifact-templates` / `plan-execution` / `using-aip` / `git-worktree` / `branch-finish` / `aip-status` / `brainstorming`
> (`core:principles` + `core:git-workflow` + `core:git-release` + `core:artifact-templates` + `core:plan-execution` + `core:using-aip` + `core:git-worktree` + `core:branch-finish` + `core:aip-status` + `core:brainstorming`). Các plugin (`backend`, `frontend`, `engineering`,
> `ops`, `data`) và workflow **không** có trong gói; hãy cài từ source:
> `git clone` + `npm link` (xem [Bắt đầu nhanh](#bắt-đầu-nhanh)), rồi `aip install --plugin all`, hoặc
> `aip --all` để mở wizard với mọi skill kể cả draft.

**1. Kiểm tra Node.js** — cần **v20 trở lên**:

```bash
node --version
```

**2. Cài global** (một lần mỗi máy; npm đặt bin vào PATH):

```bash
npm install -g ai-engineering-platform
```

**3. Xác minh cài đặt**:

```bash
aip --help        # in hướng dẫn CLI
aip check         # liệt kê năng lực đã cài (rỗng lúc đầu)
```

**4. Cài năng lực vào project** — đứng trong project đích, chạy wizard hoặc lệnh trực tiếp:

```bash
cd /duong-dan/project
aip                                   # wizard tương tác (menu install/uninstall/build/check)
# hoặc non-interactive (gói npm chỉ có core nên chỉ cài git-workflow + principles):
aip install --provider all --yes
```

**5. Kiểm tra kết quả** trong project: `aip check` liệt kê từng skill và file đã ghi
(ví dụ `.claude/skills/…`, `.cursor/rules/…`). Khối baseline nằm trong `AGENTS.md`, do `aip init` ghi, không do install ghi.

Sau này cập nhật gói:

```bash
npm update -g ai-engineering-platform
```

> `aip update` dành cho bản cài từ clone repo (git pull → rebuild → cài lại); với bản npm
> hãy dùng `npm update -g` như trên. Gỡ công cụ: `npm uninstall -g ai-engineering-platform`;
> gỡ năng lực khỏi project: `aip uninstall --yes` trong project đó.

Chạy một lần, không cài global — `npx` tải gói về npm cache và không thêm bin vào PATH:

```bash
npx ai-engineering-platform install --provider all --yes
```

## Cấu trúc

| Đường dẫn | Vai trò |
| --- | --- |
| `plugins/` | Nguồn năng lực: `<id>/.manifest.json` + `shared/principles.md` + `skills/<skill>/SKILL.md`, cùng `_marketplace.json` và `_cowork.json`. |
| `core/` | Baseline dùng chung: `agents/AGENTS.template.md`, `principles/`, recipe dùng chung `skills/git-workflow/`, `skills/git-release/`, `skills/plan-execution/` (giao thức vòng task, 3 script Node), `skills/using-aip/`, `skills/git-worktree/`, `skills/branch-finish/` (kết thúc nhánh: full suite, cổng duyệt, merge local rồi dọn worktree, nhánh, phiên), `skills/aip-status/` (trang tiến độ `aip status`), `skills/brainstorming/` (brainstorm ra `brief.md` có định tuyến; `scripts/route.mjs`) và `skills/artifact-templates/` (14 template artifact, gồm `spec` cho spec sống ở `docs/specs/` và `specs-readme` cho điểm vào `docs/specs/README.md`; `check-request.mjs` cảnh báo W1–W32, trong đó W23 báo design ghi "Không ảnh hưởng" khi repo chưa có `docs/specs/<năng-lực>/spec.md` nào, còn W24 báo task `**Kind:** FE-UI` thiếu hoặc để trống dòng `**UI dùng:**`, W25 báo request `in-progress` mà nhánh đã nằm trong HEAD, W26 báo ADR còn Proposed của request đã merged, W27 báo file làm việc sót trong thư mục request, W28 báo request merged có ngày từ 2026-12-08 trở đi mà thiếu `evol.jsonl`, W29 báo request như vậy còn mục mở trong `## Minor còn mở`, W30 báo header `**Kiểm thử:**`, `**Kiểm thử BE:**` hoặc `**Kiểm thử FE:**` của plan khác `TDD` và `không viết test — <lý do>`, W31 báo task `**TDD:** có` mà phía của nó là `không viết test`), và `hooks/` an toàn (chỉ plugin-mode). |
| `evals/` | Case `claude plugin eval` theo plugin (chạy tay; không ship; `npm test` chỉ kiểm cấu trúc). |
| `templates/` | `init/` khung project (do skill `*-init` drop ra); `project-knowledge/`, `docs/requests/_TEMPLATE/`, `docs/decisions/_TEMPLATE.md`, `docs/specs/_TEMPLATE.md` và `docs/specs/README.md` sinh từ `core/skills/artifact-templates/`. |
| `adapters/` | Chiếu theo provider (`<provider>/adapter.mjs`), auto-discover. `_shared/lib.mjs` chứa logic dùng chung. |
| `cli/` | CLI `aip` (`index.mjs` + `lib/*.mjs` + `build.mjs`). Pure ESM, zero-dep. |
| `test/` | Validator hợp đồng + test install/wizard/managed-block/pack-guard. |
| `docs/` | Bản thiết kế và spec. |
| `completions/` | Shell completion cho `aip` (xem [SHELL_SETUP.md](SHELL_SETUP.md)). |

## Danh mục plugin

Nội dung được giữ gọn: `core`, các domain plugin (`backend`, `frontend`, `data`) và
plugin capability xuyên suốt (`engineering`, `ops`); skill là **recipe độc lập,
gọi-khi-cần** (KHÔNG có pipeline bắt buộc). Tập publish nằm ở `plugins/_published.json`
— mỗi phần tử là CẢ plugin (`backend`) hoặc MỘT skill (`frontend/frontend-init`); wizard
chỉ offer phần được liệt kê (khi chạy từ source; gói npm chỉ ship core), và `npm run build` sinh `build/wizard-install-report.md`.
Skill chưa được publish của một plugin (vd các skill `data-oltp-*` / `data-olap-*`) là draft, cài bằng `--plugin`/`--skill`, hoặc `aip --all` trong wizard (chỉ ở chế độ skills).

| Plugin | Năng lực | Skill |
| --- | --- | --- |
| `core` | Baseline mọi plugin phụ thuộc. | `principles`, `git-workflow`, `git-release`, `artifact-templates` |
| `backend` | Project backend (REST API / service). | `backend-init`, `backend-migrate-architecture`, `backend-migrate-vault-consul` |
| `frontend` | Project frontend (web app / SPA). | `frontend-init`, `frontend-migrate-architecture` |
| `data` | Project dữ liệu — CSDL OLTP (`data-oltp-*`) + kho/pipeline OLAP (`data-olap-*`). *(publish một phần: `data-db-migration`; bốn skill còn lại là draft)* | `data-db-migration` (đã publish); `data-init`, `data-oltp-implement`, `data-olap-implement`, `data-olap-ingest` (draft) |
| `engineering` | Capability kỹ thuật xuyên suốt (quality gate, spec, plan, phân rã task, TDD, debugging, diagram, ADR, release notes, convention, onboarding, repo audit, văn phong). | `engineering-adr`, `engineering-api-research`, `engineering-codebase-onboarding`, `engineering-convention-enforce`, `engineering-debugging`, `engineering-diagram`, `engineering-plan-writing`, `engineering-quality-gate`, `engineering-release-notes`, `engineering-repo-audit`, `engineering-spec-backfill`, `engineering-spec-writing`, `engineering-task-breakdown`, `engineering-tdd`, `engineering-writing-style` |
| `ops` | Maintain server — CI/CD pipeline, deploy/release, xử lý sự cố, observability. | `ops-ci-pipeline`, `ops-deploy-release`, `ops-incident-troubleshooting`, `ops-observability` |

Mỗi skill `*-init` là **bộ scaffold TÀI LIỆU**: drop cây `templates/init` +
`AGENTS.template.md`, hỏi thông tin nền (stack / framework / engine / nguồn), rồi điền
`project-knowledge/`. Hai recipe `migrate-*` của backend tái cấu trúc codebase có sẵn
(kiến trúc; hoặc config → Vault/Consul).

Gọi skill trong Claude Code: `/<plugin>:<skill>` (vd `/backend:backend-init`).

## Agent & Workflow

Bên cạnh skill, nền tảng còn chiếu ra **agent** (subagent đảm nhận một vai trò, gói một hoặc
nhiều skill) và **workflow** (recipe nhiều bước, điều phối agent tuần tự, có checkpoint người
duyệt), cùng **`workflow-orchestrator`** để phân loại một yêu cầu tự do về đúng workflow. Agent
nằm ở `plugins/<id>/agents/<agent-id>.md`; workflow nằm ở thư mục cấp repo `workflows/<slug>/WORKFLOW.md`,
tách khỏi cây plugin vì workflow gọi xuyên nhiều plugin.

Agent không commit, không push, không tạo PR, và không gọi agent khác — chỉ workflow (chạy ở
session chính) mới điều phối và gọi `core:git-workflow` sau checkpoint. Mọi báo cáo của agent
có cấu trúc (kết quả, `file:line`, residual risk); khẳng định "đã chạy / đã pass" luôn kèm
evidence, hoặc `not_run` + lý do.

### Agent (17)

`mode` trung lập với provider: Claude map `read-only` → `disallowedTools: Edit, Write, NotebookEdit, Agent`
và `write` → `disallowedTools: Agent`; Codex map `read-only` → `sandbox_mode: "read-only"` và
`write` → `"workspace-write"`.

| Agent id | Plugin | Mode | Skill gói | Dùng trong |
| --- | --- | --- | --- | --- |
| `backend-implementer` | backend | write | backend-implement, backend-api-contract | WF01 |
| `backend-test-writer` | backend | write | backend-testing | WF02, WF06 |
| `backend-reviewer` | backend | read-only | backend-code-review, backend-api-contract (kiểm drift) | WF01, WF02, WF06, WF09 |
| `backend-fixer` | backend | write | backend-fix | WF02, WF06, WF09 |
| `backend-performance-analyst` | backend | write | backend-performance | WF09 |
| `data-migration-writer` | data | write | data-db-migration | skill data-db-migration |
| `data-schema-reviewer` | data | read-only | data-db-migration | chưa có workflow (gọi theo yêu cầu) |
| `frontend-implementer` | frontend | write | frontend-implement | WF01 |
| `frontend-data-integrator` | frontend | write | frontend-data-integration | WF01 |
| `frontend-test-writer` | frontend | write | frontend-testing | WF01, WF02, WF06 |
| `frontend-e2e-test-writer` | frontend | write | frontend-e2e-testing | WF01 |
| `frontend-reviewer` | frontend | read-only | frontend-code-review | WF01, WF02, WF06, WF09 |
| `frontend-fixer` | frontend | write | frontend-fix | WF02, WF06, WF09 |
| `frontend-performance-analyst` | frontend | write | frontend-performance | WF09 |
| `engineering-quality-auditor` | engineering | read-only | engineering-quality-gate, engineering-convention-enforce (chế độ kiểm) | WF01, WF02, WF06 |
| `engineering-spec-analyst` | engineering | write (chỉ `docs/`) | engineering-spec-writing, engineering-adr, engineering-diagram, engineering-task-breakdown | WF01 |
| `ops-incident-investigator` | ops | read-only | ops-incident-troubleshooting, ops-observability | skill ops-incident-troubleshooting |

Không có agent Security riêng: `engineering-quality-gate` đã phủ cả quality lẫn security review
source-first (OWASP/ASVS/CWE, SCA, secrets); tách ra chỉ trùng lặp.

### Workflow (4) + orchestrator

Id dạng `workflow-<slug>`, nguồn ở `workflows/<slug>/WORKFLOW.md`. `tier` quyết định độ sâu nội
dung (1 = nhiều gate/DoD chặt, 2 = đủ template nhưng gọn, 3 = gọn); `risk` quyết định mức độ
xác nhận bắt buộc của orchestrator.

| Mã | Id | Tier | Risk | Thay cho (plan cũ) | Agent |
| --- | --- | --- | --- | --- | --- |
| WF01 | `workflow-feature` | 1 | medium | W1+W2+W3 | spec-analyst, BE/FE implementer, FE data-integrator, FE test-writer, FE e2e-test-writer, BE/FE reviewer, quality-auditor |
| WF02 | `workflow-bugfix` | 1 | medium | W11 | BE/FE test-writer, BE/FE fixer, BE/FE reviewer, quality-auditor |
| WF06 | `workflow-security-review` | 1 | high | W14 | quality-auditor, backend-test-writer, frontend-test-writer, backend-fixer, frontend-fixer |
| WF09 | `workflow-performance` | 3 | medium | W16 | backend-performance-analyst, frontend-performance-analyst, backend-fixer, frontend-fixer, backend-reviewer, frontend-reviewer |
| — | `workflow-orchestrator` | — | — | mới | không (chạy ở session chính) |

`workflow-feature` chạy 7 bước: baseline → làm rõ & cỡ việc ⏸ → tài liệu ⏸ → plan ⏸ → vòng task (mỗi task: implement theo `kind`, review, sửa tối đa 3 vòng, commit) → review cuối → kết thúc nhánh ⏸. Tiến độ ghi vào ledger (`.aip/runs/<request>/<part>/progress.md` ở gốc repo chính, git bỏ qua) để phiên bị nén hoặc phiên mới làm tiếp từ task đầu tiên chưa `complete`; giao thức nằm ở skill `core:plan-execution`.

Việc chỉ cần một năng lực gọi thẳng skill (orchestrator cũng chỉ đường tới skill): review →
`backend-code-review`/`frontend-code-review`; refactor → `*-refactor`/`*-migrate-architecture`; viết test →
`*-testing`; đổi schema → `data-db-migration`; sự cố → `ops-incident-troubleshooting`.

**Cách gọi:**

- Claude Code: `/workflow-orchestrator <yêu cầu>` để tự phân loại theo registry, hoặc gọi thẳng
  một workflow bằng `/workflow-<slug>` (vd `/workflow-bugfix`); xem/liệt kê subagent bằng
  `/agents`.
- Codex: gọi skill `workflow-<slug>` — workflow chiếu ra như skill native của Codex, cùng cơ
  chế với mọi skill khác.

**Cài đặt** (workflow đi qua cơ chế chọn có sẵn, không thêm flag CLI):

```bash
aip install --provider claude --plugin workflows
aip install --provider claude --skill workflows/workflow-feature,workflows/workflow-bugfix
aip install --provider codex -g --skill workflows/workflow-security-review
aip install --provider claude --as-plugin --plugin workflows
aip uninstall --skill workflows/workflow-feature
```

Cài một workflow sẽ tự kéo theo dependency closure (`requires` + skill của mọi agent workflow
đó liệt kê), in ra dạng `[aip] workflow-feature kéo theo: backend/backend-implement, …`; gỡ
workflow sẽ bỏ luôn phần không còn workflow nào khác cần tới.

### Roadmap

Các gap còn mở — chưa làm.

**Skill gap** (bước hiện workflow làm thẳng ở session chính, chưa tách thành skill tái dùng):

| # | Skill | Plugin | Hưởng lợi |
| --- | --- | --- | --- |
| G3 | `engineering-dependency-upgrade` | engineering | `workflow-dependency-upgrade` |
| G4 | `engineering-bugfix` (tái hiện → evidence → failing test → root cause → fix tối thiểu) | engineering | WF02 |
| G8 | `engineering-tech-debt-audit` | engineering | `workflow-tech-debt-review` |
| G11 | `engineering-docs-sync` | engineering | — |

**Workflow tương lai:** `workflow-new-project`, `workflow-dependency-upgrade` (G3),
`workflow-onboarding` (skill G7 `engineering-codebase-onboarding` đã có; workflow chưa làm), `workflow-tech-debt-review` (G8).

**Provider / nền tảng (P1–P7):**

| # | Hạng mục | Ghi chú |
| --- | --- | --- |
| P1 | Agent/workflow cho Cursor, Antigravity | Antigravity có thể chiếu sang `.agent/workflows/` native, Cursor sang `.cursor/commands/` [Unverified] |
| P2 | Claude native workflow `.js` | Fan-out tất định (vd review nhiều module); tốn token, người dùng opt-in |
| P3 | Hooks (vd pre-commit gọi quality-auditor) | Hook trong plugin subagent bị Claude bỏ qua; phải đặt ở `settings.json` project |
| P4 | `[agents]` trong `.codex/config.toml` | Config bền vững, cần người dùng xác nhận tường minh |
| P6 | Workflow cho Cowork | Cowork không có subagent; chỉ thêm nếu có fallback tuần tự |
| P7 | Tầng Rules (coding/git/security/architecture/production) | Spec riêng. Hiện rule nằm rải ở `core/principles`, `shared/principles.md`, `AGENTS.md`, `git-workflow`, `code-convention.md`; còn thiếu rule Production (deploy/incident) |

## CLI

Mọi lệnh chạy `node cli/index.mjs`.

```bash
aip                 # menu wizard: init | install | uninstall | update | build
aip --all           # wizard liệt kê MỌI skill kể cả draft + mọi workflow (cài từ source)
aip init      [--full]    # tạo AGENTS.md, hoặc làm mới khối baseline giữa marker (chạy lại để làm mới; nội dung ngoài marker giữ nguyên); CLAUDE.md import @AGENTS.md; --full thêm khung templates/init và .claude/settings.json (chính sách quyền, chỉ khi chưa có); file khác đã có thì bỏ qua
aip sync      [--scan <thư mục cha>] [--dry-run]   # làm mới khối baseline trong AGENTS.md của mọi project ghi ở ~/.ai-engineering/projects.json (aip init tự ghi) bằng cách gọi init; không tạo CLAUDE.md, không commit hay push; bỏ qua và nêu lý do khi AGENTS.md/CLAUDE.md chưa commit, thư mục không còn hoặc không phải repo git, marker hỏng, AGENTS.md là symlink; in bảng từng project và repo cần commit. --dry-run không ghi gì (kể cả sổ); --scan nạp mọi AGENTS.md có marker baseline dưới thư mục (bỏ node_modules, build, .git, .claude/worktrees), dùng cho project đã init trước khi có sổ
aip install   --provider all|<p>... [--plugin all|<id>...] [--skill <a,b>] [-g] [--yes] [--as-plugin]
aip uninstall [--provider ...] [--plugin ...] [--skill <a,b>] [-g] [--yes]   # alias: remove
aip build     --provider all|<p>...   # cờ alias: --target
aip check     [-g]
aip update    [-g]        # git pull + build lại + cài lại các install đã ghi
aip pack                  # đóng gói skill Cowork -> build/cowork/<skill>.zip
aip list                  # adapter + plugin phát hiện được
aip permissions sync|status [--dry-run]   # đồng bộ permissions của .claude/settings.json theo policy chuẩn, giữ quy tắc và khoá của bạn (project hiện tại, không nhận -g)
aip permissions env on|off --scope <thư mục> [--dry-run] [--yes]   # bật/tắt allowEnvFiles cho cả cây thư mục: ghi scopes[<thư mục>] trong file global <home>/.claude/aip-gate.json
aip permissions help      # cách cấu hình quyền kèm ví dụ (cũng: aip mode help, aip help permissions)
aip mode      guarded|confined|open|status   # chế độ quyền của project hiện tại (không nhận -g; tên cũ ask/full vẫn nhận); xem Hooks > Chế độ quyền
aip mode      guarded|confined|open|unset|status --scope <thư mục> [--dry-run] [--yes]   # đặt, gỡ hoặc xem mode của cả cây thư mục: scopes[<thư mục>] trong file global; xem docs/aip-gate_VI.md
aip mode      scopes      # liệt kê các scope trong file global (chỉ đọc)
aip autonomy  high|safe|status  # mức hỏi của luồng plan-execution (chỉ phạm vi project); xem Hooks > Mức tự chủ
aip stats     [--session <path>] [--json] [--usage [--since <số ngày|yyyy-mm-dd>]]   # kích thước context, hoặc token + tiền theo model, từ transcript
aip statusline [--soft <n>] [--hard <n>] [--no-color]   # một dòng trạng thái từ JSON của Claude Code trên stdin; xem bên dưới
aip handoff   [--request <slug>] [--print] [--force]   # bản nháp handoff.md cho request dở mới nhất, dựng từ ledger và git; xem bên dưới
aip status [<request>] [--json | --html [--watch]] [--part <nn>]   # xem tiến trình request chia part, chỉ đọc; xem bên dưới
aip status --requests [--json]   # liệt kê request đang mở trong docs/requests/ kèm token trạng thái, chỉ đọc; xem bên dưới
aip status --review [--json | --html]   # tổng quan bốn tab (cần bạn xử lý, đang dở, thay đổi spec 30 ngày, đã xong) cộng tab thứ năm "Lỗi của aip" khi có `evolution/clusters.md`, chỉ đọc; xem bên dưới
```

- **Scope**: `project` (mặc định, cwd) hoặc `global` (`-g`, thư mục home). `--scope <thư mục>` (đường dẫn tuyệt đối) không phải bí danh của `-g`: đó là khoá thư mục trong file gate global, và chỉ `aip mode … --scope <thư mục>` cùng `aip permissions env on|off --scope <thư mục>` nhận nó; lệnh khác thoát mã 2.
- **`--plugin <id>...`** chọn **nguyên plugin** (mọi skill của nó); **`--skill <a,b>`** chọn
  **skill lẻ** dạng `plugin/skill` (vd `backend/backend-init`) — tên skill trần chỉ nhận khi
  không trùng. `--plugin` và `--skill` hợp nhất với nhau. `core/principles` luôn được cài
  (ép bật); `core/git-workflow` chọn lẻ được (mặc định bật cùng plugin nguyên khối, muốn bỏ thì
  dùng `--skill core/...` tường minh).
- **Install** ưu tiên symlink (junction trên Windows) + fallback copy, và **cộng dồn** —
  cài thêm plugin hay skill sẽ hợp với cái đã có. Install không ghi khối baseline vào file chỉ dẫn nào; khối đó thuộc `aip init`.
- **`--as-plugin`** (chỉ Claude) cài qua CLI `claude` như PLUGIN THẬT (marketplace +
  namespaced `<id>:<skill>`) thay vì copy phẳng vào `.claude/skills/`; cần có `claude` trên PATH.
  Nó cài NGUYÊN plugin của mỗi skill được chọn (plugin-mode không tách skill) và cảnh báo khi
  `--skill` bị thu hẹp.
- **Wizard** chọn ở mức skill: skill được gộp theo plugin (toggle header plugin cascade xuống mọi
  skill con), nên có thể chọn cả plugin hoặc từng skill trong một danh sách; `core/principles`
  luôn khoá-bật.
- **`--all`** làm wizard liệt kê mọi skill có trong source — gồm draft (vd các skill `data-oltp-*` / `data-olap-*`, gắn nhãn
  `(draft)`) và toàn bộ workflow — thay vì chỉ phần `plugins/_published.json` cho phép offer. Cờ này
  không tắt wizard; lệnh non-interactive `aip install --plugin all` vốn đã cài tất cả.
- **Uninstall** (alias `remove`) chỉ gỡ path đã track (không đụng target của link), prune thư mục
  rỗng. Uninstall `-g` còn bỏ khối baseline legacy mà bản aip cũ ghi vào `~/.claude/CLAUDE.md` hoặc
  `~/.codex/AGENTS.md`, cho các file có trong `managed[]` của entry bị gỡ (symlink thì bỏ qua kèm cảnh báo); scope project không sửa file chỉ dẫn.
- **`aip check`** (chỉ đọc, thoát mã 0) cảnh báo khi `~/.claude/CLAUDE.md` hoặc `~/.codex/AGENTS.md` còn khối baseline
  (nạp vào mọi project, trùng với `AGENTS.md` do `aip init` ghi; chạy `aip update -g`, lệnh này chỉ gỡ được khi manifest global còn ghi file đó trong `managed[]`, không thì xoá tay vùng giữa marker AI-ENGINEERING), khi khối trong `AGENTS.md` của project khác template
  hoặc `CLAUDE.md` còn khối hợp lệ (chạy `aip init`, báo cả khi `AGENTS.md` chưa có hoặc không có marker; file là symlink thì bỏ qua như `aip init`), khi `CLAUDE.md` thiếu `@AGENTS.md` (chỉ khi `AGENTS.md` có khối hợp lệ), và khi marker hỏng.
- **`aip stats`** đọc các transcript Claude Code của project hiện tại. Không cờ thì in bảng 10 phiên đầu theo đỉnh context (số lượt, đầu, đỉnh, cuối); `--session <path>` in phân rã đầy đủ một phiên; `--json` in JSON thô. `--usage [--since <số ngày|yyyy-mm-dd>]` (mặc định 7 ngày, lọc theo timestamp của từng dòng) tổng hợp token và tiền theo model, phiên chính so với subagent, kèm tín hiệu cache (đổi model, khoảng nghỉ trên 60 phút trước lượt ghi cache lớn, lượt ghi cache trên 50% context). Tiền lấy từ bản ghi `cost-state` do Claude Code ghi: tính cho cả phiên gồm subagent, không chia theo cửa sổ `--since`, và có thể lệch hóa đơn. aip không có bảng giá (không tự giữ bảng giá) và không dự đoán hạn mức gói; phiên thiếu `cost-state` hiển thị `—` cho tiền. [Unverified] Lệnh dựa vào layout `~/.claude/projects/<slug>/*.jsonl` và ý nghĩa của `cost-state`, đều là nội bộ của Claude Code, không phải hợp đồng công khai. Đầu ra text có bảng Agent × model (10 dòng đầu theo token), tách tiền Anthropic khỏi model ngoài Anthropic (không rõ giá, không cộng vào tổng) và dòng "Lượt đầu" (median và max context lượt đầu mỗi phiên); mảng `byAgentModel` đầy đủ nằm ở `--json`. `--since yyyy-mm-dd` nghĩa là 0h UTC của ngày đó. Mỗi `message.id` chỉ tính một lần trên toàn project, kể cả bản sao fork/resume; phiên bị bỏ lượt như vậy được đánh dấu trong bảng (tiền từ `cost-state` không bị trừ). Lệnh chỉ đọc, không in nội dung hội thoại và không ghi gì.
- **`aip handoff`** ghi bản nháp `.aip/runs/<request>/handoff.md` cho request dở mới nhất (hoặc `--request <slug>`) chỉ từ đuôi ledger, `git` và đường dẫn request; lệnh không đọc hội thoại, nên bản nháp liệt kê sự kiện (task đã xong, task dở, nhánh, HEAD, câu hỏi chờ) chứ không có quyết định nằm trong đầu phiên. `--print` chỉ in ra stdout, `--force` ghi đè `handoff.md` đã có (không có cờ thì exit 1), không có request dở thì in bản nháp kèm cảnh báo. Hook `Stop` và `PostToolUse` ghi cùng bản nháp một lần khi context chạm `handoffAutoTokens` (mặc định 250.000; khoá `handoffAuto`/`handoffAutoTokens` trong `aip-gate.json`, xem `docs/aip-gate_VI.md`); `session-start` nạp bản nháp ở phiên kế tiếp. Ngưỡng này suy từ mô phỏng trên transcript của một người dùng [Inference], không phải số tiết kiệm đã đo. Phiên không có ledger thì `/autocompact` quanh 250K–300K là cách rẻ hơn [Inference: mô phỏng ở `docs/requests/2026-12-17-token-diet/design.md`]; cài đặt này theo từng model [Inference] nên một giá trị không áp sang model khác.
- **`aip statusline`** đọc JSON Claude Code gửi cho lệnh `statusLine` và in một dòng: model, context % (cảnh báo từ `--soft`, mặc định 40, và khẩn cấp từ `--hard`, mặc định 60, là hai ngưỡng xoay phiên của baseline), số phút cache prompt còn ấm, tiền phiên và hạn mức 5 giờ. Lệnh chỉ dùng các trường Claude Code đã gửi sẵn, không đọc transcript. Bạn tự thêm vào `settings.json`: `{"statusLine":{"type":"command","command":"aip statusline","refreshInterval":60}}` (`refreshInterval` giữ số phút của cache chạy khi phiên rảnh). Màu theo `NO_COLOR` hoặc `--no-color`. [Unverified] chưa quan sát trong phiên Claude Code thật; ngưỡng 40/60 là heuristic chưa kiểm của baseline.
- **`aip status`** hiện tiến trình một request (mặc định: request có ledger dở trong `.aip/runs/` được ghi gần nhất): đầu trang, dải cổng G1 → G2 → G3 → push, "Cần bạn xử lý" (part vướng hoặc im lặng), số tổng, bảng part, cạnh phụ thuộc có nhãn từ `**Interfaces:**`, chi tiết task và dòng sự kiện. Trạng thái part theo thứ tự ưu tiên: vướng (dòng `Blocked:` mới nhất chưa có `Unblocked:`/`complete` sau nó), merged, xong chờ merge, chờ part phụ thuộc, im lặng quá lâu (không có dòng ledger hay commit mới quá `statusStaleMinutes` trong `.claude/aip-gate.json`, mặc định 30), đang làm, chưa làm. `--json` in mô hình, `--html` ghi `.aip/runs/<request>/status.html` tự chứa, `--watch` ghi lại mỗi 10 giây, `--part <nn>` in chi tiết một part. Lệnh đọc design, plan, ledger, `events.jsonl` và `git log` nhánh part; chỉ ghi `status.html`. `--requests [--json]` liệt kê request trong `docs/requests/` chưa `merged` hoặc `abandoned`, kèm token trạng thái lấy từ `design.md` (`không rõ` khi thiếu) và gợi ý `nghi đã merge` (`suspectMerged: true` trong `--json`, `status: null` khi `không rõ`) khi `feature/<slug>` là tổ tiên thật của HEAD (không tính khi nhánh trỏ đúng HEAD); lệnh không ghi gì.
  `--review [--json | --html]` xem tổng quan mọi request qua bốn tab: cần bạn xử lý, đang dở, thay đổi spec trong 30 ngày, đã xong, cộng tab thứ năm "Lỗi của aip" (cụm lỗi của aip) chỉ khi có `evolution/clusters.md`. Không cờ thì in text gọn (số đếm từng tab và các việc cần xử lý); `--json` in mô hình; `--html` ghi `.aip/review.html` (kèm `.aip/.gitignore` khi thiếu) rồi in đường dẫn. Ngoài hai file đó không ghi gì thêm. Không đi cùng tên request, `--part` hay `--watch` (thoát 2).
- Provider cài mặc định: `claude`, `cursor`, `codex`. `antigravity` có build nhưng chỉ cài
  khi gọi tường minh (`--provider antigravity`).

`aip build` không đưa skill draft vào marketplace của Claude: chúng được ghi vào `build/claude/drafts/<plugin>/…` và vẫn cài được bằng `--plugin`/`--skill` (chỉ ở chế độ skills — `--as-plugin` cài plugin từ marketplace, không có skill draft). Thêm `--include-draft` (`node cli/build.mjs --include-draft`) để build draft vào cây plugin như trước.

State mỗi lần cài nằm ở `<scope-root>/.ai-engineering/manifest.json`.

## Phân phối

Có hai cách đưa nội dung Claude vào một project:

- **Plugin-mode — đường chuẩn cho Claude.** `aip install --provider claude --as-plugin` (hoặc tự thêm marketplace) cài plugin thật, đặt tên `<id>:<skill>`. Chỉ plugin-mode mang **hook** của core (`${CLAUDE_PLUGIN_ROOT}` chỉ tồn tại với plugin đã cài). Marketplace trỏ vào một bản sao cố định, `~/.ai-engineering/marketplace/claude`, không bao giờ vào `build/` của repo: Claude Code nạp hook và skill thẳng từ marketplace dạng thư mục, nên build lại chỗ đó làm hỏng mọi phiên đang mở. `aip install --as-plugin` và `aip update` dựng lại bản sao từ `master` đã commit (không từ nhánh đang checkout; `AIP_SNAPSHOT_REF` để chọn ref khác) và chuyển đăng ký cũ ở `build/claude` sang bản sao. Bản sao chỉ đổi khi bạn chạy `aip update -g` sau khi merge.
- **Skills-mode** — `.claude/skills/` phẳng. Dùng khi muốn chọn lẻ từng skill hoặc đóng gói skill cho Cowork (`aip pack`). Chế độ này **không cài hook**.

Phát triển aip trên máy cũng đang dùng aip: build và test trong git worktree, không trong cây chính. `node cli/build.mjs` (và do đó `npm test`) từ chối xoá thư mục output mà một marketplace Claude dạng `directory` còn trỏ vào; chỉ đặt `AIP_ALLOW_INSTALLED_BUILD=1` khi chắc chắn.

Không cài cùng một plugin ở cả hai chế độ: mỗi skill sẽ hiện hai lần. `aip install` ở skills-mode nay cảnh báo khi `claude plugin list` cho thấy plugin được chọn đã cài từ marketplace này (bỏ qua khi đặt `AIE_INSTALL_ROOT`, và bỏ qua im lặng khi không có `claude` trên PATH).

Lưới an toàn model cho subagent: agent của plugin đã khai `model: sonnet`. Với subagent ngoài plugin, đặt `{"env": {"CLAUDE_CODE_SUBAGENT_MODEL": "sonnet"}}` trong `~/.claude/settings.json`. Thứ tự ưu tiên model của subagent ([sub-agents](https://code.claude.com/docs/en/sub-agents)): tham số lúc gọi → frontmatter `model` → biến môi trường `CLAUDE_CODE_SUBAGENT_MODEL` → model của phiên chính. `aip` không bao giờ tự ghi settings của người dùng.

Phát hành marketplace từ một branch git (maintainer; cần git >= 2.42 cho `git worktree add --orphan`):

```bash
node cli/dist.mjs --dry-run   # build rồi chỉ in danh sách file và commit message
node cli/dist.mjs             # build rồi commit build/claude (trừ drafts/) vào branch CỤC BỘ `dist`
git push origin dist          # do bạn quyết định — script không bao giờ push
```

Người dùng thêm marketplace bằng `claude plugin marketplace add <owner>/<repo>@dist`. [Unverified] Việc cài marketplace từ ref là branch chưa được thử đầu-cuối; hãy kiểm một lần sau lần push đầu tiên.

## Hooks

Plugin `core` mang năm hook cho Claude Code (`core/hooks/`; Node không phụ thuộc thư viện): ba cổng `PreToolUse` (`guard-bash` và `guard-files`: H1–H5 bên dưới; `guard-mcp`, bên dưới), cổng kiểm chứng `Stop`/`SubagentStop` (`gate-stop`, bên dưới) và hook `SessionStart` (`session-start`, bên dưới). **Chỉ có ở cài đặt plugin-mode** — skills-mode (`.claude/skills/` phẳng) không cài hook nào vì `${CLAUDE_PLUGIN_ROOT}` chỉ tồn tại với plugin đã cài. Cài đặt managed `allowManagedHooksOnly` sẽ tắt hook của plugin nào không được quản trị viên force-enable.

| Quy tắc | Tool | Quyết định | Phạm vi |
| --- | --- | --- | --- |
| H1 | Bash, PowerShell | ask | `git push` lên `main`/`master`/`dev`/`develop`, và push `--force`/`--delete`/`--mirror`/`--all`/`--prune` (lệnh ghép, `git -C`, đích của `cd`/`chdir`/`pushd`/`Push-Location`/`Set-Location`/`sl` đứng trước (bỏ qua `--`), ref có nháy, cụm cờ). Đích `cd` chứa `$`, `~`, backtick, `-` hoặc để trống, `popd`/`Pop-Location`, hay lệnh đứng sau `||` / `|` mà phía trước có `cd` thì không resolve được: push không refspec / `HEAD` / `@` sẽ hỏi |
| H2 | Bash, PowerShell | deny | `git commit -m` có ký tự non-ASCII — dùng `git commit -F <file>` (xem skill `git-workflow`) |
| H3 | Read, Edit, Write, MultiEdit, NotebookEdit, Grep | deny | file bí mật: `.env*`, `*.env`, `.envrc`, `*.pem`/`*.jks`/`*.keystore`/`*.p12`/`*.pfx`/`*.key`/`*.ppk`/`*.p8`, khoá riêng `id_rsa`/`id_dsa`/`id_ecdsa`/`id_ed25519` (kể cả `_sk` và hậu tố bất kỳ khác `.pub`), và chỉ `credentials`/`credentials.json`/`credentials.yml`/`credentials.yaml` (có giải symlink và NTFS stream; [Unverified] tên ngắn 8.3). `.env.example`/`.env.sample`/`.env.template` và `*.pub` được phép |
| H3 | Bash, PowerShell | ask | lệnh nhắc tới file bí mật, trừ khi lệnh không in được file (`echo`, `printf`, `ls`, `dir`, `git ls-files`, `git check-ignore`, `git log` chỉ với cờ tên/thống kê/định dạng) hoặc tên chỉ là mẫu tìm kiếm (bên dưới) |
| SS | SessionStart | context | `startup`/`clear`/`compact`: nạp quy tắc gọi skill (skill `using-aip`), `handoff.md` dùng được mới nhất và đuôi ledger plan chưa xong mới nhất; `resume`/`fork` phiên đã nguội: một dòng cảnh báo chi phí (xem `session-start` bên dưới) |
| H5 | Edit, Write, MultiEdit, NotebookEdit | deny | agent có `writeScope` ghi ngoài phạm vi (neo theo gốc git của file đích, không phải của cwd phiên): `engineering-spec-analyst`, `backend-test-writer`, `frontend-test-writer`, `frontend-e2e-test-writer`. Phiên chính và agent khác không bị khoá |

Script fail-open: lỗi nội bộ (stdin rỗng, JSON hỏng, thiếu trường) thoát 0 không quyết định. Khi `guard-bash` không phân tích chắc chắn được lệnh thì nghiêng về `ask` (`guard-files` không có hành vi này). Không có H4: agent ops không có tool Bash. `guard-bash` còn cảnh báo, không chặn, khi lệnh Bash có `&&` ở mức cao nhất; cảnh báo được đưa tới model qua `additionalContext` [Unverified: chưa kiểm trên phiên thật], và `{"bashChainWarn": false}` trong `aip-gate.json` tắt nó.

**Câu hỏi trong popup.** Mỗi `ask` của `guard-bash` và `guard-files` là một câu ngắn nêu việc đang làm, kèm token khớp khi có (nhánh bảo vệ, tên file bí mật, đường dẫn), ví dụ ``Đẩy code lên nhánh bảo vệ `master`.``; các câu `confined`/`open` không bypass, nháy chưa đóng, force push (hoặc xoá nhánh trên remote) và push không rõ nhánh không có token trong câu chính (token chỉ có ở dòng `Lệnh gồm` khi lệnh có); câu "ghi vào file cấu hình quyền" của `guard-bash` nêu tên file cố định (`.claude/aip-gate.json` hoặc `settings.json`), không phải tên file khớp. Chữ do hook viết không có lời khuyên, không nêu lý do hỏi và không có chữ "cho phép hay từ chối" (dữ liệu do agent cung cấp, như đường dẫn và tên file, có thể chứa bất kỳ chữ nào); câu `confined`/`open` không bypass có thêm câu thứ hai `Đổi: aip mode guarded`, vì đó là cách đổi chế độ chứ không phải lời khuyên. `guard-bash` thêm dòng cuối `Lệnh gồm: …` dựng từ lệnh đã parse (tên lệnh, `git <lệnh con>`, đích chuyển hướng; tối đa 3 bước rồi "… và N bước khác", mỗi đường dẫn trong bước giữ 40 ký tự cuối, nên phần đầu (`$X`, `~`) của đường dẫn chưa rõ dài có thể bị cắt mất [Unverified: giao diện host, chưa kiểm]; gồm cả lệnh trong `bash -c`, có ghi chú khi nháy chưa đóng). Lệnh dài có thể để bước gây ra câu hỏi nằm ngoài danh sách này; câu chính vẫn nêu việc đó, và popup hiện khối lệnh thô [Unverified: giao diện host, chưa kiểm]. Với một đường dẫn, dòng này nói "ghi vào" khi đường dẫn bị ghi, kể cả khi vừa đọc vừa ghi (cờ lạ của `Copy-Item`), "xoá" hoặc "xoá hoặc ghi" khi bị xoá, và chỉ nói "đọc" khi chỉ đọc; hook không đếm file vì `git commit -m` không nêu file nào. Chuỗi do agent cung cấp (đường dẫn, tên lệnh) hiện không có xuống dòng, ký tự điều khiển hay backtick và bị cắt: câu chính giữ 120 ký tự cuối, mỗi bước trong `Lệnh gồm` giữ 40 ký tự cuối. Câu `deny` viết cho agent nên giữ gợi ý như `fullRoots`.

**Ghi cấu hình hook.** `guard-bash` chỉ hỏi về `.claude/aip-gate.json` và `.claude/settings*.json` khi file là **đích ghi**: chuyển hướng, đích của `cp`, đối số của `rm`/`mv`/`tee`/`Set-Content`/`Out-File`, hoặc `sed -i`/`perl -i`; cả bên trong `bash -c`, `cmd /c`, `xargs`, `find -exec`, khối (`{ }`, `if`/`for`) và lệnh bọc (`time`, `doas`, `ionice`, `stdbuf`, `busybox`). Nhắc tên file trong message commit hay đọc file không bị hỏi. `cp`, `mv`, `copy`, `move`, `Copy-Item`, `cpi`, `Move-Item` hoặc `mi` có đích là thư mục `.claude` (`.claude` hoặc `.claude/`, không phân biệt hoa thường; cũng là giá trị của `-t`, `--target-directory` hoặc `-Destination`) và một đối số tên `settings*.json` hoặc `aip-gate.json` (lấy basename; tiền tố `-Tên:` và danh sách phân cách bằng dấu phẩy được tách) thì bị hỏi: `cp settings.json .claude/`, `cp -t .claude settings.json`, `mv settings.json .claude`, `Copy-Item -Path settings.json -Destination .claude`, `cpi settings.json .claude`; `Copy-Item -Dest .claude\settings.json x` cũng bị hỏi (cờ lạ làm mọi đối số vị trí cần cả `read` lẫn `write`, nên file cấu hình là đích ghi; vì cùng lý do, đọc file cấu hình bằng `Copy-Item` kèm switch viết tắt (`-Rec`, `-r`) hoặc tham số chung viết tắt (`-ea 0`) cũng bị hỏi thừa ở mọi chế độ khi file cấu hình là đối số vị trí; `-Rec -Path .claude/settings.json -Destination out` không bị hỏi). Chỉ tính phía ghi, cộng nguồn của `mv`/`move`/`Move-Item` (bị xoá): file cấu hình chỉ là nguồn đọc của `cp`/`copy`/`Copy-Item` (`cp .claude/settings.json out/x`, `Copy-Item -Path .claude/settings.json -Destination out`) thì không bị hỏi; nguồn của `mv`/`move`/`Move-Item` bị xoá nên vẫn bị hỏi. `$( )` và backtick trong nháy kép được đọc như lệnh lồng. Ghi mà đích là biến (`> $F`, `cp x $F`, `sed -i … $F`) hoặc do `awk`/`python`/`node`/`perl`/`ruby`/`php`/`lua` làm thì bị hỏi khi chính lệnh đó nhắc tên file cấu hình. Không phát hiện (heuristic): `find .claude -name settings.json -exec rm {} \;` (tên file tách khỏi thư mục), `Start-Process`, lồng sâu hơn 6 cấp, đích ghi dựng từ biến hay glob (`D=.claude; echo x > $D/settings.json`, `.claude/*.json`), `cd .claude && cp x settings.json`, và lệnh ghi ngoài danh sách như `dd of=`, `install`, `ln -sf`, `curl -o`, `rsync`, `xcopy`, `robocopy`, `git checkout --`, và glob hay brace trong tên file (`cp set*.json .claude/`, `cp {settings,x}.json .claude/`, `echo x > .claude/{settings,x}.json`, `rm .claude/{settings,x}.json`; brace chưa từng được mở ở quy tắc này, có từ trước request brace). Lệnh thay thế lồng quá 4 cấp, hoặc nhiều hơn 200, bị hỏi khi lệnh nhắc tên file cấu hình.

**Mẫu tìm kiếm khi quét bí mật.** Bước quét bí mật chỉ bỏ mẫu của `grep`/`egrep`/`fgrep`/`rg`/`ag`/`ack` khi mọi cờ trước `--` là cờ boolean đã biết (hoặc `-e`/`--regexp` tách rời); một cờ lạ (`-f`, `--glob`, `-efoo`, `ag -G`) giữ nguyên mọi đối số trong lượt quét, và `-e`/`--regexp` ở bất kỳ vị trí nào nghĩa là không bỏ đối số dương nào (chúng là file), vì khi đó đối số dương đầu có thể chính là file bí mật. Giá trị của `--grep`/`--testNamePattern`/`--filter` chỉ bị bỏ với `npm`, `npx`, `pnpm`, `yarn`, `jest`, `vitest`, `mocha`, `pytest`, `git`, `mvn` và `gradle`. `git log` có `-c`/`--config-env` trước lệnh con không còn là lệnh metadata. [Inference] Các miễn trừ này chỉ bỏ lời hỏi cho lệnh không in được file bí mật; `npx tool --filter .env` vẫn được miễn.

**Công tắc theo project `allowEnvFiles`.** Đặt `{"allowEnvFiles": true}` trong `<git-root>/.claude/aip-gate.json` thì H3 không hỏi/chặn file env (`.env*`, `*.env`, `.envrc`) trong project đó nữa; file khoá và `credentials*` vẫn bị chặn, kể cả khi lệnh nhắc tới chúng cùng file env, còn H1/H2/H5 giữ nguyên. File được đọc ở gốc worktree trước, rồi tới gốc repo chính, nên worktree tạo trước khi file được commit vẫn theo project. Công tắc chỉ có hiệu lực từ file mà git không theo dõi, hoặc từ file global (khoá cấp cao nhất hoặc một mục `scopes`; [docs/aip-gate_VI.md](docs/aip-gate_VI.md#file-global-và-scopes)); file project đã commit, hoặc git không xác định được, bị bỏ qua và giữ mặc định. `guard-files` đọc công tắc theo repo chứa file đích (không theo cwd của phiên); `guard-bash` đọc theo cwd của phiên. Không có file, JSON hỏng hoặc giá trị khác `true` thì giữ mặc định. Quy tắc file bí mật trong baseline vẫn áp cho agent; công tắc chỉ bỏ lời hỏi của hook.

**Cổng MCP (`guard-mcp`).** Hook `PreToolUse` với matcher `mcp__.*`; đọc hai mảng chuỗi `mcpAllow` và `mcpDeny` từ cấu hình gate hiệu lực: `<git-root>/.claude/aip-gate.json` gộp với file global và `scopes` của nó (`mcpDeny` là hợp các tầng, `mcpAllow` là giao; xem [docs/aip-gate_VI.md](docs/aip-gate_VI.md#file-global-và-scopes)). Tên server là `<server>` hoặc `plugin:<plugin>:<server>`; tool `mcp__<server>__<tool>` ánh xạ về dạng thứ nhất, `mcp__plugin_<plugin>_<server>__<tool>` về dạng thứ hai. Server nằm trong `mcpDeny` bị chặn; khi `mcpAllow` không rỗng thì server ngoài danh sách bị chặn; `mcpDeny` thắng `mcpAllow`. Phần tử được cắt khoảng trắng hai đầu và so khớp phân biệt hoa thường; danh sách không phải mảng chuỗi bị bỏ qua (coi như không khai báo), mảng mà mọi phần tử đều sai hoặc rỗng cũng coi như không khai báo. Không có khoá, sai kiểu, hoặc lỗi nội bộ thì không đổi gì (fail-open, exit 0, không in gì). Tầng project lấy từ repository của cwd phiên làm việc. Ví dụ: `{"mcpAllow": ["github", "plugin:acme:docs"], "mcpDeny": ["shell"]}`. [Unverified] `deny` của hook giữ nguyên ở mọi chế độ quyền và dạng tên tool MCP của plugin lấy từ tổng hợp thứ cấp của tài liệu Claude Code; đối chiếu [hooks](https://code.claude.com/docs/en/hooks) trước khi dựa vào. Đây là cổng theo tên và còn residual risk: server trong `.mcp.json` của project có thể dùng lại một tên được phép, và `aip-gate.json` là nội dung repository mà một pull request có thể sửa; trong CI nên dùng `--bare` hoặc `--strict-mcp-config`. Tên plugin không được chứa `_` (bộ phân tích tách tại `_` đầu tiên sau `plugin_`; server như vậy bị chặn theo `mcpAllow`), và server thường tên đúng `plugin_acme_docs` bị phân loại thành `plugin:acme:docs`. [Unverified] Tool của connector xuất hiện dạng `mcp__claude_ai_<server>__<tool>` nên tên cổng sẽ là `claude_ai_<server>`; xác nhận trong tài liệu [hooks](https://code.claude.com/docs/en/hooks). Khi không đọc được `aip-gate.json`, cổng không cho qua im lặng: file tồn tại nhưng không hợp lệ (JSON lỗi hoặc không phải đối tượng, ở worktree, repo chính hoặc file global `<home>/.claude/aip-gate.json`) khiến mọi tool MCP bị `ask` kèm tên file; khi git lỗi nhưng có `.git` ở trên thì file đọc được vẫn áp (`mcpAllow`/`mcpDeny` chỉ siết). Ngoài repo git không đổi gì.

**Chính sách quyền.** `core/permissions/policy.json` giữ các nhóm quy tắc chuẩn (version 2): `secrets` (`deny`), `git_push`, `network`, `production_deploy` (`ask`) và `allow`, nhóm liệt kê 8 lệnh cụ thể chỉ đọc (`Bash(ls *)`, `cat`, `pwd`, `head`, `tail`, `grep`, `wc`, `git status`). `checkPolicy` (contract test) chỉ kiểm policy nguồn, không kiểm `.claude/settings.json` của người dùng. `aip init --full` ghi `.claude/settings.json` với `permissions.deny`, `permissions.ask` và `permissions.allow`, dựng từ chính sách **chỉ khi file chưa tồn tại**; init không bao giờ sửa file có sẵn (file có sẵn được giữ nguyên và `aip init` in cảnh báo nêu `core/permissions/policy.json` cùng `aip permissions sync`) và không ghi ở scope global. Chính sách mặc định không khai khoá native nào trong `additionalDirectories`, `blockWritesOutsideWorkingDirectories`, `blockReadsOutsideWorkingDirectories` và `sandbox` ([Unverified] chưa thử trên Claude Code; mã vẫn nhận các khoá này khi một chính sách khai), và aip không đặt `defaultMode`, `denyInsteadOfPrompting` hay `disableBypassPermissionsMode`. Muốn đưa file có sẵn về đúng chính sách, chạy `aip permissions sync [--dry-run]` (chỉ phạm vi project): lệnh thêm quy tắc còn thiếu, gỡ quy tắc của chính sách nằm ở mảng lỏng hơn mảng chính sách khai, giữ mọi quy tắc và khoá bạn đã viết (kể cả quy tắc của chính sách mà bạn đã chuyển sang mảng chặt hơn), và in diff; `aip permissions status` chỉ đọc và báo thiếu hay thừa gì. Chi tiết: [docs/aip-gate_VI.md](docs/aip-gate_VI.md#chính-sách-quyền-và-aip-permissions). Chỉ dành cho Claude: Cursor, Codex và Antigravity chưa nhận file quyền vì định dạng quyền và MCP của chúng chưa xác minh hoặc bị báo là không đáng tin (ví dụ quy tắc `Mcp(...)` của Cursor bị báo là không khớp, danh sách allow của Antigravity bị báo là không được tôn trọng). Codex vẫn nhận `sandbox_mode` theo `mode` của agent. Các quy tắc `secrets` là `Read(.env)`, `Read(.env.local)`, `Read(.env.production)` và `Read(.env.development)`; theo [tài liệu permissions](https://code.claude.com/docs/en/permissions), tên file trần theo ngữ nghĩa gitignore và khớp ở mọi độ sâu nên file lồng như `apps/api/.env` cũng được chặn. Biến thể khác (ví dụ `.env.staging`, `.envrc`) không được phủ, còn `.env.example`, `.env.sample`, `.env.template` vẫn đọc được như ở hook H3. Quy tắc Read chỉ best-effort với công cụ file có sẵn, không áp cho `cat` trong Bash. Khi `.claude/aip-gate.json` có `allowEnvFiles: true` tại thời điểm init (đúng giá trị `true`, từ file mà git không theo dõi; chuỗi, `false` hoặc thiếu file đều không tính; JSON hỏng thì `aip init --full` dừng với lỗi trước khi ghi gì), `aip init --full` không sinh các quy tắc `secrets` (`.env`). Cờ chỉ được kiểm tra một lần lúc sinh file; bật/tắt sau đó thì phải tự sửa `.claude/settings.json`, vì quy tắc `secrets` chặn đọc `.env` độc lập với hook. Các quy tắc `ask` là lớp thứ hai sau `guard-bash`: [Inference] `Bash(git push *)` không khớp `git -C . push …`, H1 vẫn bắt lệnh này.

**Cổng Stop (`gate-stop`).** Đăng ký cho `Stop` và `SubagentStop`. Hook chặn **một lần** khi lượt hiện tại đã sửa file code (Edit/Write/MultiEdit/NotebookEdit; sửa thuần tài liệu như `.md`/`.mdx`/`.txt`/`.rst`/`.adoc`, mọi file trong `docs/contracts/` ngay dưới cwd của phiên, và mọi file nằm ngoài cả cwd lẫn gốc git như script tạm trong thư mục temp, không tính) mà chưa chạy lệnh test/lint/typecheck/build nào sau lần sửa cuối. Hook không phán kết quả xanh hay đỏ, chỉ kiểm có chạy hay chưa; khi có `stop_hook_active` thì cho dừng, nên agent có thể dừng sau khi giải thích vì sao bỏ qua bước kiểm. Tắt bằng `AIP_STOP_GATE=off` hoặc `<git-root>/.claude/aip-gate.json` `{"stopGate": false}`; khoá JSON chỉ tính từ file mà git không theo dõi, hoặc từ file global (khoá cấp cao nhất hoặc một mục `scopes`). Chỉ lệnh Bash/PowerShell được tính là lệnh kiểm. Thêm mẫu lệnh qua `testCommands` (regex; chỉ tính từ file mà git không theo dõi); mỗi mẫu được so với từng đoạn lệnh (tách theo `&&`, `||`, `;`, `|` và xuống dòng) sau khi bỏ các tiền tố đầu `VAR=x`, `time`, `env`, `timeout <n>`; với `SubagentStop` thì xét toàn bộ transcript của subagent, không chỉ lượt cuối; `exemptAgents` (cũng chỉ từ file chưa theo dõi) thay thế mặc định `["data-migration-writer"]` và được so với `agent_type` của `SubagentStop` sau khi bỏ tiền tố `<plugin>:`. Hook fail-open như các script khác. [Unverified] Hook đọc transcript JSONL nội bộ của Claude Code, không phải hợp đồng được tài liệu hoá và có thể đổi.

```json
{
  "stopGate": true,
  "testCommands": ["^make test\\b"],
  "exemptAgents": ["data-migration-writer"]
}
```

**Khởi động phiên (`session-start`).** Đăng ký cho `SessionStart`; bật mặc định. Hook có hai chế độ. (1) `source` là `startup`, `clear` hoặc `compact`: trước hết nạp một quy tắc gọi skill tối đa 1.200 ký tự trỏ tới skill `using-aip` (tính vào ngân sách bên dưới), rồi nạp nội dung file handoff làm ngữ cảnh bổ sung, kèm đường dẫn tương đối ở đầu và cắt tối đa 9.000 ký tự (Claude Code giới hạn ngữ cảnh hook ở 10.000). Thứ tự tìm file: `handoffPath` trong cấu hình (resolve theo cwd của phiên; chỉ nhận file `.md` nằm trong cwd của phiên, kể cả sau khi theo symlink, còn lại bị bỏ qua), `.aip/runs/*/handoff.md` sửa gần nhất (gốc repo chính và gốc worktree), `docs/requests/*/handoff.md`, rồi `.claude/handoff.md`. File cũ hơn `handoffMaxAgeHours` (mặc định 24), hoặc rỗng, hoặc còn là template chưa điền thì bị bỏ qua. Cùng chế độ này hook còn nạp đuôi của `.aip/runs/*/*/progress.md` (ledger plan, đọc ở gốc repo chính và gốc worktree; `docs/requests/*/.sdd/progress.md` cũ chỉ tính cho request chưa có run `.aip`) sửa gần nhất mà chưa có dòng `Plan: complete` hoặc `Part: complete` và không cũ hơn `handoffMaxAgeHours`, tối đa 2.000 ký tự; ledger và handoff dùng chung ngân sách 9.000 ký tự (ledger tính trước, handoff lấy phần còn lại). (2) `source` là `resume` hoặc `fork` khi cache prompt có khả năng đã hết hạn: thêm một dòng nêu số token không cache và chi phí ước tính khi Claude Code cung cấp, và trỏ tới file handoff nếu có file dùng được. Tắt bằng `{"handoffInject": false}` (chế độ 1) và/hoặc `{"resumeWarn": false}` (chế độ 2), `{"ledgerInject": false}` để bỏ qua ledger, và `{"bootstrapInject": false}` để bỏ qua quy tắc gọi skill, trong `<git-root>/.claude/aip-gate.json`. Hook fail-open như các script khác.

```json
{
  "bootstrapInject": true,
  "handoffInject": true,
  "ledgerInject": true,
  "resumeWarn": true,
  "handoffPath": "docs/requests/my-feature/handoff.md",
  "handoffMaxAgeHours": 24
}
```

**Cửa sổ nén (`autoCompactWindow`).** Auto-compaction chạy khi đạt một ngưỡng token mà Claude Code tự chọn theo model. [Unverified] Theo [model-config](https://code.claude.com/docs/en/model-config.md#default-auto-compact-thresholds), model 1M gốc mặc định `auto`, cửa sổ 400K và nén ở khoảng 367K token; Sonnet 4.6 và Opus 4.6 không bật extended context nén ở 200K; `/autocompact 1M` nâng model lên đủ 1M (khoảng 967K). Anthropic có thể đổi `auto` cho model mới, nên chạy `/autocompact` sau khi đổi model. Hạ cửa sổ làm trần kích thước mỗi request thấp hơn, nhưng nén sẽ chạy nhiều lần hơn và mỗi lần nén làm mất chi tiết của hội thoại trước đó. Đổi mặc định là đánh đổi do bạn quyết định. Có bốn cách đặt:

- `/autocompact <100k–1M>` trong phiên (lưu theo từng model trong `modelSettings`);
- `autoCompactWindow` trong settings của Claude Code (mọi model; giá trị đã lưu theo model thắng);
- cờ `--autocompact`;
- biến môi trường `CLAUDE_CODE_AUTO_COMPACT_WINDOW`, có ưu tiên cao nhất (hậu tố `k`/`M` được nhận từ Claude Code v2.1.304 [Unverified]).

**aip không ghi settings của bạn** (aip does not write your settings). Đây là cấu hình của bạn (giá trị cài đặt compaction, không phải file quyền `.claude/settings.json` mà `aip init --full` tạo khi chưa có); `aip` không đặt và không sửa nó. [Unverified] Statusline: theo [tài liệu statusline](https://code.claude.com/docs/en/statusline.md), từ Claude Code v2.1.336 `used_percentage` đo trên cửa sổ auto-compact, nên ngưỡng bàn giao 40%/60% của `aip statusline` đạt trước khi nén chạy. Trước v2.1.336 nó đo trên cửa sổ ngữ cảnh đầy, và với model 1M các ngưỡng đó (400K/600K) nằm sau điểm nén ở khoảng 367K.

**Agent trong CI.** Công thức tối thiểu cho `claude -p` (xem skill `using-aip`, `references/agents-in-ci.md`); các khẳng định về Claude Code dưới đây là [Unverified], tóm tắt từ [headless](https://code.claude.com/docs/en/headless) và [permissions](https://code.claude.com/docs/en/permissions):

```bash
claude -p "Review the diff and report findings" \
  --permission-mode dontAsk \
  --allowedTools "Read" "Grep" "Bash(git diff *)" \
  --max-turns 20 --max-budget-usd 2 \
  --bare
```

- `--permission-mode dontAsk` biến mọi hành động không được phép thành từ chối thay vì hộp hỏi không ai trả lời; liệt kê tường minh điều được phép bằng `--allowedTools`; giới hạn lượt chạy bằng `--max-turns` và `--max-budget-usd`.
- Chạy skill aip (workflow, `plan-execution`) headless thì cho phép thêm script của skill, ví dụ `--allowedTools "Bash(node *scripts/*.mjs *)" "Bash(git *)"` [Unverified: cú pháp rule theo tài liệu permissions]. Skill gọi script dạng `node <thư mục skill>/scripts/<script>.mjs …` từ gốc project, không prefix `cd … &&`, không bọc PowerShell; model thêm một trong hai thì không còn khớp rule `Bash(node …)` hẹp và bị từ chối dưới `dontAsk` (gặp ở lần chạy E2E 2026-11-02).
- Dùng `--bare` khi không cần plugin và hook. Không có `--bare`, `-p` nạp hook và `.mcp.json` của project mà không hỏi tin cậy, nên một pull request không đáng tin có thể mang theo hook và MCP server riêng.
- Ghim action bên thứ ba theo commit SHA đầy đủ, cấp token chỉ đọc cho job, và chạy mọi workflow có thể push trong môi trường được bảo vệ, cần người duyệt (required reviewers).
- aip không thêm file workflow vào `templates/init`. Ví dụ review pull request chỉ đọc được mô tả ở [Chạy review trong CI](#chạy-review-trong-ci).

**Agent song song.** Quy ước chạy nhiều agent cùng lúc, mỗi agent một worktree (xem skill `git-worktree`, `references/parallel-agents.md`). aip không tự chạy agent: aip chỉ phân phối quy ước và một script kiểm tra; Claude Code tạo worktree. Chỉ `writeScope` của agent cộng với hook `guard-files` mới ép phạm vi ghi; phần còn lại là hướng dẫn mềm, và Bash vẫn ghi được ở nơi khác.

1. Chia request thành các part độc lập (`## Bảng part` trong `design.md`, mỗi part một `parts/<nn>-<part-slug>/plan.md`). Các part chạy cùng lúc ghi cùng nhãn ở cột `Song song`; mỗi task có danh sách `**Files:**`. Chỉ song song giữa các part, không song song trong một part. Kiểm bằng `node core/skills/artifact-templates/scripts/check-partition.mjs <thư-mục-request>` (cảnh báo P1 file giao nhau, P2 file chung bị cấm, P4 interface lấy từ part cùng nhóm, P5 `Consumes`/`Produces` không có tên trong backtick nên P4 không kiểm được; P3 khi còn `**Song song:**` cấp task, đã bỏ; `--strict` exit 1).
2. Từ nhánh tích hợp `feature/<slug>`, tạo mỗi part một worktree, tối đa 3 cùng lúc: `claude --worktree <slug>-p<nn>` cho nhánh `worktree-<slug>-p<nn>` tại `.claude/worktrees/<slug>-p<nn>/`. Mặc định Claude Code cắt từ default branch; đặt `worktree.baseRef` là `"head"` trong cài đặt Claude Code (`{"worktree": {"baseRef": "head"}}`; file cài đặt cụ thể là [Unverified], tài liệu chỉ nói "settings") (hoặc tạo bằng `git worktree add`) để bắt đầu từ đỉnh nhánh tích hợp. Thêm `.claude/worktrees/` vào `.gitignore`.
3. Giao cho mỗi agent part và tập file của nó. Part không chạm file chung (bump version, `versions.mjs --lock`, spec sống, README); chỉ phiên chính làm, sau mỗi lần gộp part.
4. Ở nhánh tích hợp, gộp từng nhánh part bằng `git merge --no-ff worktree-<slug>-p<nn>` theo thứ tự part. Sau mỗi lần gộp, làm bước file chung (bump version, lock) trước, rồi chạy full suite của thành phần bị chạm và thành phần phụ thuộc; đỏ thì dừng nhóm và sửa trên nhánh tích hợp. Xung đột ngoài tập file đã khai báo là lỗi chia việc: dừng và báo. Con người duyệt toàn bộ nhánh tích hợp; không có PR riêng cho từng part.
5. Dọn bằng `git worktree remove <path>`, chỉ với worktree đã gộp và sạch. Không `rm -rf` worktree có junction từ Git Bash trên Windows; nếu phải xoá tay thì dùng Node `fs.rmSync`. Phiên `claude -p` không tự dọn worktree.

| Trạng thái | Nhận định (nguồn) |
| --- | --- |
| [Verified] | `claude --worktree <name>` tạo `.claude/worktrees/<name>/` trên nhánh `worktree-<name>`; base là default branch trừ khi `worktree.baseRef` là `"head"`; phiên không đặt tên và sạch thì tự xoá worktree khi thoát, phiên có tên thì hỏi trước; `claude -p` không bao giờ tự dọn ([worktrees](https://code.claude.com/docs/en/worktrees)). |
| [Verified] | Subagent có `isolation: worktree` dùng `.claude/worktrees/` và bị xoá khi không có thay đổi; lệnh trỏ về main checkout bị chặn; `${CLAUDE_PROJECT_DIR}` vẫn là main checkout còn `cwd` trong đầu vào hook là worktree; file gitignored như `.env` không có trong worktree trừ khi liệt kê trong `.worktreeinclude` ([worktrees](https://code.claude.com/docs/en/worktrees)). |
| [Unverified: tóm tắt thứ cấp của trang chính thức, chưa đọc lại] | Hook `WorktreeCreate`/`WorktreeRemove` tồn tại; hook PreToolUse chạy trong subagent ([hooks](https://code.claude.com/docs/en/hooks)). |
| [Unverified: tóm tắt thứ cấp của trang chính thức, chưa đọc lại] | Mặc định tối đa 20 subagent đồng thời ([sub-agents](https://code.claude.com/docs/en/sub-agents)); agent teams là experimental, tắt mặc định, khuyến nghị 3-5 teammate và tốn chi phí hơn rõ rệt ([agent-teams](https://code.claude.com/docs/en/agent-teams), [costs](https://code.claude.com/docs/en/costs)). |
| [Unverified] | `isolation: worktree` với agent do plugin cung cấp (trang sub-agents không liệt `isolation` trong các trường bị bỏ qua của agent plugin nhưng cũng không nói là có hiệu lực), và khi chạy headless/SDK. |
| [Unverified] | Tên nhánh và đường dẫn worktree của subagent; ràng buộc "một nhánh một worktree" trong tài liệu Claude Code (đó là hành vi của git, [Inference]); khuyến nghị chính thức một PR cho mỗi agent. |
| [Inference] | Trần 3 agent là heuristic thận trọng, không phải giới hạn chính thức. |

`.claude/aip-gate.json` thường bị gitignore nên worktree không có file này: hook đọc gốc worktree trước rồi tới gốc repo chính, và `guard-files` neo `writeScope` theo gốc worktree. Đừng sao chép file này bằng `.worktreeinclude`.

**Tra cứu cấu hình.** Mọi khoá của `.claude/aip-gate.json`, mức tin cậy, mặc định và JSON mẫu copy được cho `guarded`, `confined` tối thiểu và chạy không người canh, và `open` tối thiểu: [docs/aip-gate_VI.md](docs/aip-gate_VI.md).

**Chế độ quyền (`aip mode`).** Mỗi project có một trong ba chế độ. Chế độ được đặt trong file project, hoặc bởi một mục `scopes` của file global `<home>/.claude/aip-gate.json` cho thư mục mà mục đó nêu; `mode` ở cấp cao nhất của file global bị bỏ qua, và không thừa kế từ thư mục cha trừ khi có scope nêu tên (xem [docs/aip-gate_VI.md](docs/aip-gate_VI.md#file-global-và-scopes)). Ở worktree, hook đọc gốc worktree trước rồi mới rơi về gốc repo chính. Mỗi chế độ có một câu định nghĩa, giống hệt ở `aip mode --help`, `aip mode status` và [docs/aip-gate_VI.md](docs/aip-gate_VI.md). Khi `confined` hiệu lực không hook nào hỏi: chỗ nào các gạch đầu dòng dưới đây nói hook hỏi (push nhánh bảo vệ, đường dẫn bí mật, lệnh vượt trần số đoạn, lỗi nội bộ, đường dẫn chưa giải được, đọc ngoài rào, ghi file cấu hình quyền), `confined` từ chối và câu lý do nêu cách mở; việc hỏi chỉ còn ở `guarded` và ở phiên không bypass. Một ngoại lệ, ở công cụ file: file đích nằm trong repo lồng có `aip-gate.json` riêng ở `guarded` thì `guard-files` áp quy tắc `guarded` (mức chặt hơn thắng), nên ghi file cấu hình quyền ở đó vẫn hỏi và file bí mật bị từ chối; rào root theo cwd áp thêm.
- `guarded` (mặc định; thiếu khóa `mode` nghĩa là `guarded`; tên cũ `ask`): Việc rủi ro thì hỏi người dùng. Mọi cổng ở trên chạy đúng như mô tả, và `.claude/settings.json` giữ các quy tắc `deny`/`ask` của aip. `git commit` lúc HEAD đang ở `main`, `master`, `dev` hoặc `develop` cũng bị hỏi (không hỏi khi đang merge dở, hay với một lệnh `git commit -F`/`-m` đứng một mình, không pipe hay `$(…)`, kể cả `git commit -F - <<'EOF'` có delimiter trong nháy, mà mọi file đã staged nằm trong `docs/requests/`).
- `confined` (`aip mode confined` cho project hiện tại, không nhận `-g`; cấu hình cho cả cây thư mục bằng `aip mode confined --scope <thư mục>`; tên cũ `full`): Không bao giờ hỏi: việc trong rào thì cho qua, ngoài rào thì từ chối. Cho project bạn tin để chạy không người canh. `aip mode guarded` bỏ khóa `mode` (ghi `guarded` tường minh khi một scope bao phủ đặt mode khác và git không theo dõi file project) và `aip mode status` in chế độ hiện tại, ý nghĩa của nó cùng việc `settings.json` còn quy tắc aip hay không. `aip mode confined` ghi `"mode": "confined"` vào `<git-root>/.claude/aip-gate.json` (giữ khóa khác, bỏ BOM). Nó chỉ thay `.claude/settings.json` bằng `{"permissions":{"deny":[],"ask":[]}}` khi file đó là bản aip sinh (so theo tập hợp quy tắc, không so byte: đúng policy hiện tại hoặc đúng dạng version 1 cũ; file thiếu một phần quy tắc của policy, hoặc có quy tắc hay khoá của bạn, thì coi là sửa tay); nếu khác thì để nguyên và liệt kê quy tắc aip bạn cần tự gỡ, vì quy tắc `deny`/`ask` vẫn chặn trong bypass [Unverified: tóm tắt thứ cấp của trang chính thức, chưa đọc lại].
- `open` (`aip mode open`, cùng quy tắc phạm vi; mới, không có tên cũ): Không hỏi, không rào: chỉ còn chặn ghi file cấu hình quyền và theo `writeScope`, `mcpDeny`. Nó bỏ mọi thứ `confined` bỏ, thêm cổng push, nhốt root, chặn `<tmpdir>/claude`, chặn file khoá và `credentials*`, chặn `start_session` thiếu `model`; `fullKeep`, `fullRoots`, `fullReadRoots`, `fullPaths` không có tác dụng. Nó từ chối (không bao giờ hỏi) việc ghi `.claude/aip-gate.json` và `.claude/settings*.json`, việc ghi `hooks/scope-lock.json` của plugin chỉ với công cụ file (Bash ghi thì cho qua), cùng lệnh ghi cấu hình quyền do agent chạy (`aip mode <tên>`, `aip mode unset`, `aip permissions sync`, `aip permissions env on|off`), vì `mcpDeny` và `writeScope` đọc từ chính các file này. `aip mode open` in rủi ro và xử lý `settings.json` như `confined`; quay lại bằng `aip mode guarded`.
- Bí danh: `"ask"` và `"full"` trong file, cùng `aip mode ask`/`aip mode full`, là bí danh của `guarded` và `confined`; `aip mode` luôn ghi tên mới. Giá trị khác (ví dụ `bypass`, `Open`) chạy như `guarded`.
- `confined` và `open` chỉ hiệu lực khi **cả ba** đúng: `mode` là `"confined"` (hoặc bí danh `"full"`) hay `"open"` trong `aip-gate.json`, stdin của hook có `permission_mode: "bypassPermissions"`, **và** file không được git theo dõi (điều kiện thứ ba, bên dưới). Thiếu trường hoặc giá trị khác thì chạy như `guarded`. Hãy chạy Claude bằng `--permission-mode bypassPermissions` hoặc đặt trong settings người dùng: `settings.json` của project không bật được bypass [Unverified: tóm tắt thứ cấp của trang chính thức, chưa đọc lại] nên aip cũng không bật được. Đầu phiên, hook `session-start` thêm một dòng `aip: mode hiệu lực = <mode> (nguồn <file>)` khi file xin `confined` hoặc `open`; hook không biết phiên có bypass hay không.
- Khi `confined` hiệu lực: `guard-bash` bỏ H2 và H3, giữ H1 (push nhánh bảo vệ, force push) theo `fullKeep` (mặc định `["push"]`, push được giữ thì bị `deny`; `[]` là mở hết); `guard-files` bỏ H3 nhưng giữ H5 (`writeScope` là phạm vi vai trò của agent); `guard-mcp` bỏ `mcpAllow` nhưng giữ `mcpDeny`. `gate-stop` không đổi. Khi `confined` hiệu lực không hook nào hỏi; `guard-mcp` với `aip-gate.json` hỏng và phiên không bypass quay về `guarded`.
- Nhốt trong các root (H6, heuristic): root là gốc project (gốc worktree và gốc repo chính khi ở worktree), `scratchpad_dir` trong stdin của hook, các đường dẫn tuyệt đối trong `fullRoots` (mặc định rỗng; đủ ba quyền), và thư mục tạm của Claude `<os.tmpdir()>/claude` (scratchpad; [Unverified] bố cục đo trên Windows). Tool ghi ngoài root bị deny; Read/Grep ngoài root cũng bị deny. `guard-bash` deny việc ghi, xoá hoặc di chuyển vào đích thiếu quyền cần thiết (xem mục kế tiếp), kể cả chuyển hướng `>`/`>>`, và deny khi không phân tích được đường dẫn (`$X`, `~`, `*` ở gốc). Tiền tố `sudo` (kể cả các option có giá trị), `VAR=x`, `timeout`, `nohup`, `time`, `doas`, `ionice`, `stdbuf`, `busybox`, từ khoá khối (`{`, `!`, `if`, `then`, `do`…), `nice` (`-n5`, `--10`, `--adjustment`), `env` (kể cả `env -S "…"`), `command` hoặc `exec` được bỏ qua; `bash -c`/`bash -lc`/`eval` mang lệnh ghi thì bị deny; chuyển hướng nối tiếp (`a>b>/tmp/x`) và `chmod -x` được kiểm; kiểm push cũng thấy `git` sau lệnh bọc. Không phát hiện: cụm `env -iS`, `bash -cx`, `xargs`, `find -delete`, `dd`, `sed -i`, `ln`, `git clean`, chương trình tự ghi file, và symlink (không resolve). Bộ tách lệnh là parser hai lượt nên thân heredoc hoặc `;` trong nháy có thể gây deny nhầm (nghiêng về an toàn). Ghi `.claude/aip-gate.json` và `.claude/settings*.json`, cùng lệnh ghi cấu hình quyền do agent chạy (`aip mode <tên>`, `aip mode unset`, `aip permissions sync`, `aip permissions env on|off`), bị deny ở `confined` và `open` (ask ở `guarded`); đây là heuristic theo token nên script do agent viết vẫn lọt. Đây không phải sandbox.
- Quyền theo thư mục (`fullPaths`, H6, heuristic; cùng điều kiện `confined` như trên): `"fullPaths": [{"path": "<tuyệt đối>", "allow": ["read", "write", "delete"]}]` chỉ cấp cho mỗi thư mục được liệt kê các quyền trong `allow`. Ví dụ:
  ```json
  {"mode":"confined","fullPaths":[{"path":"E:/data","allow":["read"]},{"path":"E:/out","allow":["read","write"]},{"path":"E:/tmp","allow":["read","write","delete"]}]}
  ```
  - `allow` phải là mảng; `allow: []` hợp lệ nhưng không cấp gì. Ba quyền độc lập: `write` không kéo theo `read`, `delete` không kéo theo `write`. Một đường dẫn được phép khi mục bao nó có quyền lệnh cần. Các mục hợp quyền: mục thứ hai cùng `path` chỉ thêm quyền, không bớt quyền nào; mục không thu hẹp được thư mục nằm trong `fullRoots` (`fullRoots` cấp đủ ba quyền; `fullReadRoots` cấp `read`). Gốc project, `scratchpad_dir` và thư mục con của `<tmpdir>/claude` luôn đủ ba quyền.
  - So khớp theo cùng quy tắc với các root khác: resolve `..` trước, bỏ `/` cuối, không phân biệt hoa thường trên Windows. `*` trong `path` là ký tự thường. Mục có `path` tương đối, `allow` không phải mảng hoặc giá trị lạ (`"Write"`) bị bỏ lặng lẽ, nên sai chính tả chỉ mất đúng quyền đó. Chính đường dẫn của mục cũng khớp (không chỉ phần bên dưới): `rm -rf E:/tmp` được phép khi `E:/tmp` có `delete`.
  - `Read` và `Grep` cần `read` (thiếu thì deny). `Write`, `Edit`, `MultiEdit` và `NotebookEdit` cần `write` (thiếu thì deny). Câu deny nêu `fullPaths`, `fullRoots` và quyền còn thiếu; với `write` hoặc `delete` nó thêm một dòng `Được ghi: …` hoặc `Được xoá: …` liệt kê các root có quyền đó để agent biết làm ở đâu. Danh sách giữ thứ tự grant (gốc project, `scratchpad_dir`, `fullRoots`, `<tmpdir>/claude`, rồi các mục `fullPaths`), hiện tối đa 6 mục rồi `… và N mục khác`, giữ 80 ký tự cuối của mỗi đường dẫn (thêm `…` đầu khi bị cắt), bỏ root chỉ-đọc và glob, và hiện `<tmpdir>/claude` kèm `/…` vì chỉ phần dưới nó là root. Không có root nào có quyền đó thì không có dòng này.
  - `-t` trong Bash: `mv` và `cp` hiểu `-t DIR` (tách rời) và `--target-directory[=]DIR` là thư mục đích kiểu GNU, chỉ khi tool là Bash. Khi đó mọi đối số vị trí là nguồn (`mv` cần `delete`, `cp` cần `read`). `-tDIR` và cờ gộp như `-rt DIR` thêm `DIR` làm đích ghi và vẫn kiểm đối số vị trí: với `cp`, đối số vị trí cuối là đích ghi, các đối số trước là nguồn. Với `mv` ở dạng đó (`mv -vt T T/a O/b`, `mv -t<T> …`) mọi đối số vị trí cần cả `delete` lẫn `write`, vì đối số cuối cũng có thể là nguồn. PowerShell không dò `-t`.
  - `Copy-Item`/`Move-Item` (và alias) trong PowerShell có cờ lạ: mọi đối số vị trí, và giá trị sau dạng `-Flag:value` lạ, cần cả hai vai (copy: `read` và `write`; move: `delete` và `write`). Switch đã biết `-Recurse`, `-Force`, `-Container`, `-PassThru`, `-WhatIf`, `-Confirm`, `-UseTransaction`, `-Verbose`, `-Debug` (tên đầy đủ, không phân biệt hoa thường, kể cả `-Flag:value`) không tính là cờ lạ. Viết tắt như `-Dest`, `-De`, `-D`, `-Rec`, `-r` là cờ lạ, nên `Copy-Item -Dest O/b D/a` bị deny khi `D` chỉ có `read` (deny nhầm là hướng chấp nhận); `Move-Item -Force T/a O/b` không còn bị coi là cờ lạ.
  - `cp`/`mv` ở Bash bỏ giá trị của `-S X` và `--suffix X` (và của cờ gộp kết thúc bằng `S`, như `-bS X`): đó là hậu tố backup, không phải đường dẫn. `--su`, `--suf`, `--suff` và `--suffi` được nhận như `--suffix`. Sau `--` (hết tùy chọn) mọi token là đối số vị trí, nên `-S` và `-t` ở đó là tên file, không nuốt token kế.
  - `Copy-Item` và `Move-Item` của PowerShell (và alias `cp`, `copy`, `cpi`, `mv`, `move`, `mi`; `ri` được coi là `Remove-Item`, ở Bash cũng vậy): đối số vị trí lấp slot `Path` trước, rồi `Destination`, bỏ qua slot đã gọi tên bằng `-Path`, `-LiteralPath` hoặc `-Destination` (cả dạng `-Tên:giá-trị`). `Path` đọc với `Copy-Item`, xoá với `Move-Item`; `Destination` ghi. Vì vậy `Move-Item -Path X <đích>` chỉ cần `write` ở đích, còn `Copy-Item -Destination Y X` đọc `X`. Đối số vị trí không có slot trống, hoặc thừa so với các slot còn trống, lấy cả hai vai (copy: `read` và `write`; move: `delete` và `write`). Tham số có giá trị như `-Filter`, `-Include`, `-Exclude`, `-Credential`, `-ToSession`, `-FromSession` và các tham số chung `-ErrorAction`, `-WarningAction`, `-InformationAction`, `-ErrorVariable`, `-WarningVariable`, `-InformationVariable`, `-OutVariable`, `-OutBuffer`, `-PipelineVariable` (cả dạng `-Tên:giá-trị`) không chiếm slot. Mảng `a,b` được tách, mỗi phần tử được kiểm riêng.
  - Brace chỉ được mở ở Bash (PowerShell không mở): nhóm `{a,b}` có dấu phẩy (lồng được) được mở rộng, mỗi nhánh được phân loại như một đường dẫn riêng và kết quả gộp theo thứ tự `blocked` > `outside` > `unknown`, nên `rm T/{..,x}/f` bị deny như `rm T/../f`. Dải `{1..3}` và nhóm không dấu phẩy `{x}` không được mở. Vượt 256 nhánh, có hơn 64 dấu `{` hoặc đường dẫn có `{` dài hơn 4096 ký tự thì hỏi. Có ngân sách theo cả lệnh: mỗi lần phân loại một đường dẫn có brace tốn số nhánh × (độ dài + 256) (256 nhánh khi vượt trần), một lệnh có tổng 2^24 (16.777.216), cỡ 50 nghìn nhánh với token ngắn và cỡ 3.900 nhánh với token 4096 ký tự; từ đường dẫn làm vượt ngân sách trở đi, các đường dẫn brace là không xác định (hỏi, có thể thay cho deny) mà không mở rộng thêm, còn đích ngoài root không có brace ở đối số khác vẫn bị deny. Brace trong nháy hoặc bị escape (`rm T/\{..,x\}/f`) cũng bị mở (hỏi hoặc deny thừa là hướng chấp nhận).
  - Glob bị hỏi khi, từ đoạn glob đầu trở đi, có một đoạn khớp được `..` (`.?`, `..*`, `.[.]`, `.*`, lớp POSIX như `.[[:punct:]]`; đoạn phải bắt đầu bằng dấu `.` viết tường minh), là `..` nguyên văn, hoặc chứa biến hay `~` (`$X`). [Unverified: chỉ đo trên bash 5.2.37, nơi các mẫu này không mở rộng thành `..`; chưa chạy bash cũ hơn và dash] Bash trước 5.2 và dash có thể mở rộng các mẫu này thành thư mục cha, nên hook hỏi bất kể phiên bản shell. `rm T/.?/d/f`, `rm T/*/../../D/f` và `rm T/*/$X/f` đều bị hỏi. Nếu thư mục trước đoạn glob đã thiếu quyền thì vẫn `deny`. Dãy `*` được gộp, và đoạn dài trên 1024 ký tự sau khi gộp được coi là khớp (hỏi). `rm T/.[!.]*/f` và `rm T/.git*/f` không bị hỏi.
  - File giống bí mật (`.env`, khoá, credentials) chỉ được miễn ở đường dẫn có quyền hiệu lực (hợp mọi mục bao nó) gồm đủ ba quyền; không cần một mục đủ ba, nhưng thiếu quyền nào thì deny.
  - Chính `<tmpdir>/claude` bị chặn với mọi quyền ở cả hai hook. `guard-bash` chặn lệnh Bash hoặc PowerShell nhắm vào gốc đó (kể cả đọc qua `Copy-Item`) và glob có phần cố định là gốc đó. `guard-files` deny Read, Grep, Write, Edit, MultiEdit và NotebookEdit vào chính gốc đó, kể cả khi `fullRoots` hoặc `fullPaths` cấp quyền; câu deny nói là luôn bị chặn và không nêu khoá nào. Mọi thứ bên dưới luôn đủ ba quyền. Tên có dấu chấm hoặc khoảng trắng cuối trên Windows (`tmp\claude.`) không được so khớp với gốc này, nên theo quy tắc ngoài root thường.
  - Nếu `aip-gate.json` bị git theo dõi thì `fullPaths` bị bỏ như `fullRoots`, và `aip mode status` liệt kê nó ở dòng `Khoá bị bỏ qua`.
  - Không phải sandbox: symlink, `ln`, `sed -i`, `git clean` và chương trình tự ghi file không được phân loại theo quyền. `find … -delete`/`-exec` (Bash và PowerShell) và `… | xargs <lệnh ghi>` (Bash) được xét như chính lệnh chúng chạy: gốc tìm hoặc đường dẫn liệt kê trước dấu ống cần cùng quyền như `rm`/`cp`/`mv`. Nguồn không liệt kê tên file (`cat list.txt | xargs rm`, `grep` thiếu `-l`, `sed`, `awk`, `cut`) bị deny; hãy viết rõ đường dẫn hoặc dùng `find … -delete`. Vẫn không thấy: `find -fprint`, `find -files0-from`, đường dẫn tương đối dưới `-execdir`, biến làm lệnh của `-exec`, nguồn nằm trong `( … )`, `fd -x`, `xargs` ở PowerShell, `parallel`. Cũng không phủ: viết tắt của switch (`Copy-Item -Rec D/a O/b`, `-r`) bị coi là cờ lạ nên cần cả `read` và `write`, nên `Copy-Item -Dest O/b D/a` bị deny thừa khi `D` chỉ có `read`, và tham số chung viết tắt (`-ea`, `-ev`, `-ov`, `-wa`, `-vb`) cũng là cờ lạ: nguồn chỉ `read` hoặc ngoài root đi kèm chúng bị deny thay vì cho qua hoặc hỏi; tham số viết tắt khác (`-Filt`) cũng là cờ lạ, nên giá trị của nó (`*.txt`) thành đối số vị trí cần cả hai vai và có thể bị deny hoặc hỏi nhầm; alias PowerShell khác (`sc`, `ac`, `ni`, `rni`, `ren`) và cmdlet `New-Item`, `Rename-Item`, `Clear-Content` (ghi vào thư mục chỉ `read` vẫn được cho qua); `ri` của Ruby ở Bash bị coi là xoá, nên `ri` kèm đường dẫn ngoài root bị hỏi hoặc deny thừa; tuỳ chọn dài GNU viết tắt (`--target`, `--target-dir`) và cờ gộp `-St` (GNU đọc là `-S` với giá trị `t`, hook đọc là `-t`) vẫn đọc sai; token `ri`/`mi`/`cpi` làm đối số của lệnh khác kèm đường dẫn cấu hình hook (`grep ri .claude/settings.json`) bị hỏi thừa, ở Bash, một đường dẫn ghi có hơn 64 dấu `{` (kể cả `{x}`) hoặc dài hơn 4096 ký tự mà có `{` cũng vậy; brace trong tên file của quy tắc cấu hình hook (`cp {settings,x}.json .claude/`, `echo x > .claude/{settings,x}.json`, `rm .claude/{settings,x}.json`) không bắt (có từ trước request này); lệnh con trong nháy kép (`"$(…)"`). Chuỗi lồng trong `pwsh -Command "…"` đọc theo cú pháp Bash nên các quy tắc đường dẫn (H6) chỉ hỏi ở đó, không deny. Bash đọc file (`cat`, …) không bị nhốt theo `read`.

  | Lệnh | Quyền |
  |---|---|
  | `rm`, `rmdir`, `del`, `erase`, `rd`, `Remove-Item`; nguồn của `mv`, `move`, `Move-Item` | `delete` |
  | đích của `mv`, `move`, `Move-Item` (một đối số cần cả hai) | `write` |
  | nguồn của `cp`, `copy`, `Copy-Item`: ở Bash là mọi đối số trừ cuối; ở PowerShell là slot `Path` (`-Path`/`-LiteralPath`, hoặc đối số vị trí đầu tiên) | `read` |
  | `touch`, `mkdir`, `chmod`, `chown`, `tee`, `truncate`, `Set-Content`, `Out-File`, `Add-Content`, `>`/`>>`; đích của `cp`, `copy`, `Copy-Item` (ở Bash là đối số cuối; ở PowerShell là slot `Destination`: `-Destination`, hoặc đối số vị trí sau nguồn) | `write` |
  | `Read`, `Grep` | `read` |
  | `Write`, `Edit`, `MultiEdit`, `NotebookEdit` | `write` |

  `Set-Content`, `Out-File`, `Add-Content` (PowerShell): mọi token là ứng viên đích ghi, trừ tên cờ đã biết (Windows PowerShell 5.1 đảo vai đối số vị trí khi có tham số động như `-NoNewline`, `-Encoding:x`, và hook không thấy nháy nên không đoán token nào là đường dẫn). Giá trị của cờ có giá trị đứng trơn (`-Value`, `-Encoding`, `-ea`, …) là nội dung và bị bỏ cùng cờ, chỉ khi token kế không bắt đầu bằng `-`. Công tắc (`-Force`, `-NoNewline`, …) chỉ bỏ chính nó. Dạng dính `-X:giá-trị`: cờ có giá trị hoặc công tắc đã biết bỏ cả token; cờ đường dẫn (`-Path`, `-LiteralPath`, `-FilePath`, `-PSPath`, kể cả viết tắt hay alias như `-Lit`, `-FilePa`) hoặc tên lạ thì `giá-trị` là ứng viên. Dạng `-X:` (dấu hai chấm ở cuối): cờ đã biết nuốt token kế nếu nó không bắt đầu bằng `-`; cờ đường dẫn hoặc lạ thì token kế là ứng viên. Cờ đường dẫn đứng trơn bị bỏ, token kế luôn là ứng viên (kể cả khi bắt đầu bằng `-`). Cờ lạ đứng trơn (`-Enc`) và token bắt đầu bằng `-` như `-x/../../out/y` là ứng viên (xét như đường dẫn tương đối trong project). Khi có token bắt đầu hoặc kết thúc bằng dấu phẩy (mảng nhiều token như `-Value a, b`) hoặc có backtick hoặc có token `--` (bị bỏ; sau `--` PowerShell có thể đọc `-X:giá-trị` thành đường dẫn) hoặc có cờ có giá trị đã biết (đứng trơn hoặc `-X:` bỏ trống; cờ lạ dạng `-X:` cũng tính vì có thể là viết tắt như `-Val:`) mà token kế bắt đầu bằng `-` (PowerShell 5.1 lấy token đó làm giá trị) thì kiểm hết: chỉ tên cờ đã biết đứng trơn bị bỏ. Token mảng chỉ có dấu phẩy ở đầu hoặc cuối (`,OUT/y`) cũng được tách thành đích, cho mọi lệnh PowerShell (gồm `Remove-Item`, `Copy-Item`, …), chặt hơn trước. Hệ quả: đối số vị trí thứ hai là đường dẫn tuyệt đối ngoài root hoặc có `..` bị chặn dù đó là Value (`Set-Content O/x OUT/y`). Giới hạn đã biết: tiền tố bằng gạch ngang Unicode (en-dash, em-dash: `Set-Content –Encoding utf8 OUT/x y`), splat (`Set-Content @p OUT/x`), giá trị nhiều token mà token đầu bắt đầu bằng ngoặc hoặc `@{` (`-Value (1 + 2) OUT/x`), tên cờ đã biết nằm trong nháy (`Add-Content -NoNewline "-OutVariable" D/x`; hook không thấy nháy nên cờ giả nuốt đường dẫn thật). Chặn thừa nhỏ: `-NoNew: $false` (viết tắt công tắc dạng dấu hai chấm cuối: `$false` thành ứng viên chưa biết nên hỏi).

- Biến gán trong cùng lệnh (Bash và PowerShell): một bộ giải dùng chung (tokenizer giữ nháy từng phần, hàm giải từ, vòng duyệt theo dõi thư mục và biến) phục vụ cả kiểm đường dẫn lẫn kiểm đường dẫn bí mật. `S="$(cygpath -u '<literal>')/e2e"; rm -rf "$S/x"` giải được `$S`; `export A=v B=v`, `$PWD`, `"$S/x"` và `$(cygpath [-u -m -w -a -l] '<literal>')` cũng vậy. Giá trị phải là đường dẫn tuyệt đối; `..` được chuẩn hoá sau khi ghép rồi kiểm root (ra ngoài root: `deny`). Phép gán chỉ được dùng khi không nằm trong pipeline, không chạy nền, không ở trong `if`/`for`/hàm/subshell, và hoặc là lệnh đầu của danh sách and-or (đầu lệnh, sau `;` hoặc xuống dòng), hoặc mọi toán tử giữa nó và lệnh dùng biến là `&&`: `S=T && rm $S/x` giải được, `cd $D && S=T; rm $S/x` thì hỏi. Tên có một phép gán không tin được ở bất kỳ đâu trong lệnh (`S=v cmd`, `S+=`, `S[0]=`, `select S`, `for S` không đúng dạng bên dưới, `printf -v S`, `NAME=…` ở vị trí đối số) là chưa rõ ở cả lệnh. Biến vòng của `for NAME in <từ literal>; do … done` (Bash) và `foreach ($x in 'a','b') { … }` (PowerShell) được giải chỉ trong thân vòng: mỗi giá trị được phân loại riêng như một nhóm brace và giá trị xấu nhất thắng (`for c in a b; do rm "$SP/$c.out"; done` với `SP` dưới một root thì giải được; một giá trị ngoài root thì chặn). Danh sách phải là từ literal (giá trị không có `$`, glob, `$( )`, `{`, `,`, khoảng trắng hay dấu `-` đầu; PowerShell thêm: không có `:`; tối đa 256 giá trị và nhóm không vượt 4096 ký tự, nếu không thì hỏi); tên chỉ có đúng một vòng, không bị gán ở nơi khác, và giá trị vòng không bao giờ làm tên lệnh (`for c in rm ls; do $c …; done` vẫn hỏi). Đầu vòng, chuyển hướng của `done` và mọi nơi ngoài thân giữ tên chưa rõ. Không giải gì, và lệnh vẫn hỏi hoặc chặn như cũ, khi lệnh dài hơn 20000 ký tự, gán hơn 20 tên, hoặc có `IFS`, `unset`, `read`, `declare`, `typeset`, `local`, `readonly`, `eval`, `source`, `trap`, `mapfile`, `readarray`, `getopts`, `printf -v`, dấu chấm source đứng riêng, `<<<`, heredoc không phải `cat`/`tee` với delimiter có nháy đơn giản, hay nháy hoặc `$(` không đóng. `cd` có hiệu lực cho các lệnh sau trừ sau `||` hoặc `|`; `cd` cũng được nhận sau `then`, `time`, `builtin` và `command`, kể cả khi có cờ (`command -- cd X`, `command -p cd X`, `builtin -- cd X`; sau `if`/`then`/`time`, gồm `time -p`, có thể không chạy nên thư mục thành chưa rõ), còn `command -v`/`-V` chỉ tra cứu tên nên không đổi gì; cách nhận này cũng dùng cho kiểm nhánh của `git push`: `cd` sau `builtin`, `command`, `{` hay `!` đổi thư mục được kiểm, `cd` sau `if`/`then`/`else`/`elif`/`do`/`while`/`until`, `time`, `.{` hay `&{` làm thư mục chưa rõ (push không có refspec an toàn tường minh thì hỏi), còn `cd` sau `sudo`, `doas`, `env`, `nohup`, `timeout`, `nice`, `exec`, `ionice`, `stdbuf` hay `busybox` thì không đổi. `cd` thất bại không được phát hiện. Ở PowerShell, khối viết `.{ … }` hoặc `&{ … }` chạy ngay trong scope hiện tại nên `cd` trong đó được tính (và lệnh ghi trong đó được kiểm). Ở `confined`, lệnh có hơn 1000 đoạn hoặc gặp lỗi nội bộ thì bị deny thay vì kiểm; tên lệnh là biến sau tiền tố bọc (`sudo $R x`) thì bị deny; `exec {S}>f`, `wait -p S` (cả `-fp S`, `-pS`, `-fpS`, trong 4 từ sau `wait`) và `coproc S { … }` làm `S` chưa rõ. Glob trong nháy là ký tự thường; `$HOME`, `~`, `$env:X` và các phép thế khác là chưa rõ. PowerShell: `$name = từ` (tên không phân biệt hoa thường) chỉ được giải khi mọi lệnh của dòng nằm trong danh sách cố định (`Remove-Item`, `New-Item`, `Copy-Item`, `Move-Item`, `Set-Content`, `Add-Content`, `Out-File`, `Get-Content`, `Write-Host`, `Write-Output`, `Get-ChildItem`, `Test-Path`, `Get-Item`, `Resolve-Path`, `Join-Path`, `Out-Null` cùng alias; `cd`/`Set-Location` chỉ với đối số literal) và dòng không có `{`/`}`, `(`, `=` khác, `Set-Variable`, `variable:`, `iex`, `-OutVariable`, dot-source hay `@splat`. Hỏi thừa có chủ ý: `trap … EXIT`, hoặc `read`/`local`/… ở bất kỳ đâu trong lệnh Bash kể cả trong nháy; ở PowerShell là chú thích có tên cmdlet đổi biến, lệnh ngoài danh sách đi cùng biến đã gán, `$env:X`, `$true`, `-Recurse:$true`, biểu thức nhiều từ. PowerShell ở `confined`: lệnh ghi có `(` ngoài nháy hoặc splat `@tên` thì bị deny; đường dẫn đưa qua ống từ `Get-ChildItem`/`gci`/`ls`/`dir`/`Get-Item`/`gi` chịu quyền của lệnh ghi (nguồn khác thì hỏi); `Set-Alias`/`New-Alias`/`Import-Alias`/`sal`/`nal`, `Alias:`, `Function:`, `function <tên>` và `filter <tên>` thì hỏi; `md`, `ni`, `new-item`, `sc`, `ac` được coi là lệnh ghi; `cd` trong khối `{ }` (trừ `.{ }`/`&{ }`) hoặc vào ổ provider (`Env:`, `HKCU:`) làm thư mục chưa rõ. Chưa bắt: `rni`, `ren`, `iex "<lệnh ghi>"`, `&('Remove-'+'Item')`, `Clear-Content`, `Rename-Item`, `*-ItemProperty`, `Tee-Object`, `.{cd X}` viết sát không dấu cách và `$x = .{ cd X }`, `cd` có tiền tố provider, cờ của `wait` ngoài cửa sổ 4 từ và `-p` thứ hai trong một `wait`, `command -pv $x` (vẫn hỏi), `command -v rm <ngoài root>` (vẫn bị `deny`: đó là tra cứu nhưng `rm` bị đọc là lệnh thật), `.{ rm X }` ở Bash (bị `deny` khi `X` ngoài root dù `.{` không phải cú pháp bash), và ở PowerShell `%{ cd X }` chưa được nhận, còn `.{`/`&{` có dấu cách đã xử lý nhưng viết sát (`.{cd X}`, `.{Remove-Item X}`, `.{git push …}`, `&{git push …}`) vẫn chưa bắt [Unverified: đã đo ở review cuối của request, chưa chạy lại ở đây]. Chính thư mục `<tmpdir>/claude` vẫn không xoá hay di chuyển được; chỉ phần dưới nó là root, gồm scratchpad của mọi project và phiên ([Inference] có thể chứa kết quả tool của phiên khác). Symlink không được resolve.
- Phiên không bypass trong project có `mode: "confined"` hoặc `"open"` (hay `"full"` cũ): quy tắc của `settings.json` đã bỏ nên `guard-bash` hỏi với `git push` (mọi nhánh), `curl`, `wget`, `kubectl apply`, `terraform apply` và `helm upgrade`. Một contract test giữ danh sách này bằng các quy tắc Bash của nhóm `git_push`, `network`, `production_deploy` trong `core/permissions/policy.json`. `kubectl -n x apply` và `helm -n x upgrade` khớp; chỉ `nice`, `env`, `sudo`, `timeout`, `nohup`, `command`, `exec`, `busybox`, `time`, `doas`, `ionice` và `stdbuf` được bóc, nên `xargs` và `bash -c` không khớp; cờ có giá trị khác của `kubectl` (ví dụ `--as`) không khớp; `WebFetch` không còn bị hỏi ở đó. `aip mode guarded` chỉ sinh lại `settings.json` khi file trùng byte với dạng `confined`/`open` do aip sinh; nếu khác thì giữ nguyên file.
- Đường dẫn giống file bí mật (`.env`, khoá, credentials) trong lệnh Bash chỉ được miễn ở đường dẫn có quyền hiệu lực đủ ba quyền (đọc, ghi, xoá; hợp các mục, không cần một mục đủ ba); ở chỗ khác hoặc khi không phân tích được đường dẫn thì `guard-bash` deny. Đọc file khác bằng Bash, công cụ MCP và lệnh bọc chưa liệt kê không bị nhốt.
- Tool PowerShell: trên Windows, hook không đổi `/e/x` thành `E:\x` kiểu Git Bash cho tool PowerShell (chỉ win32); tool resolve `/e/x` theo ổ đĩa hiện tại [Unverified: giả định, chưa đo; [hooks](https://code.claude.com/docs/en/hooks)], hook làm giống vậy.
- Root chỉ-đọc (khi `confined` hiệu lực): file của chính Claude Code nằm ngoài project nếu không sẽ bị deny. Mặc định là `<config dir>/plugins` [Unverified: chưa đo; [permissions](https://code.claude.com/docs/en/permissions)] và `<config dir>/projects/<một đoạn>/<session_id>/tool-results` của phiên này (chỉ khi `session_id` không rỗng, không có dấu gạch chéo, gạch ngược hay `*` và khác `.`/`..`; không thì không có root này), config dir là `CLAUDE_CONFIG_DIR` [Unverified: chưa rõ Claude Code có tôn trọng; [hooks](https://code.claude.com/docs/en/hooks)] khi là đường dẫn tuyệt đối, không thì `~/.claude`. Thêm root bằng khóa `fullReadRoots` trong `aip-gate.json` (đường dẫn tuyệt đối; `*` là wildcard cho đúng một đoạn, khác `fullPaths` nơi `*` là ký tự thường). Read/Grep ở đó được phép; ghi ở đó vẫn bị deny. Root vừa ghi được (trong project) vẫn ghi được. Nguồn plugin thêm từ thư mục ngoài project (marketplace-from-directory) không có mặc định: hãy thêm vào `fullReadRoots`, muốn cho ghi thì dùng `fullRoots` hoặc mục `fullPaths` có `write`. Trong `claude -p`, `ask` nghĩa là bị từ chối.
- Điều kiện thứ ba: trong phiên khởi động bằng `bypassPermissions`, `confined` và `open` chỉ hiệu lực khi `.claude/aip-gate.json` **không được git theo dõi** (`git ls-files --error-unmatch`, so tên không phân biệt hoa/thường, chạy ở repo thực sự chứa file sau khi resolve đường dẫn thật; đang được theo dõi, hoặc git lỗi, thì chạy như `guarded`; file cấu hình hay thư mục `.claude` là symlink được xét theo cả đường dẫn link lẫn đích, một trong hai được theo dõi thì coi là được theo dõi, không xác định được thì chạy như `guarded`), nên repo clone về không bật được `confined` hay `open` bằng file đã commit. Cách xử lý: mở file, xem lại từng khoá, rồi `git rm --cached .claude/aip-gate.json` và gitignore file. `aip mode confined` và `aip mode open` không bao giờ sửa `.gitignore`; nó in cảnh báo khi file đang được theo dõi hoặc chưa theo dõi nhưng chưa bị ignore, và `aip mode status` in dòng `git:`. Phiên không bypass (nhánh rơi về `guarded`) không bị ảnh hưởng. Công tắc secret/env của `guard-files` cũng đọc từ repo của file đích.
- Trong worktree, `aip mode` resolve cấu hình như hook: `aip-gate.json` của worktree, thiếu thì lấy của repo chính. `aip mode` ở mọi chế độ ghi file của worktree (xuất phát từ các khóa của repo chính) nên file đó che file chính từ lúc đó. `aip-gate.json` của worktree tồn tại nhưng hỏng thì che file chính (không có cấu hình, không rơi về repo chính), và `aip mode` báo lỗi ra stderr với exit 1; lỗi hệ thống file (ví dụ thư mục nằm ở chỗ `settings.json`) cũng ra stderr với exit 1.
- Cảnh báo: [Unverified] theo [tài liệu permissions](https://code.claude.com/docs/en/permissions) (tóm tắt thứ cấp, chưa đọc lại) lệnh xóa ở đường dẫn quan trọng vẫn có thể hỏi trong bypass. Windows native không có sandbox, nên "trong project" chỉ là cấu hình của hook, không phải ranh giới của hệ điều hành; muốn nhốt hãy dùng WSL2, VM hoặc container.
- Giới hạn của `confined` và `open`: việc nhận diện `aip mode` và ghi file cấu hình trong `guard-bash` là heuristic theo token, nên script do agent viết (`node x.mjs`) hoặc cách né bằng escape khác của shell vẫn lọt (dấu `\` chen vào `mode`, tên mode, `permissions` hay `sync` thì bị bắt) và agent trong phiên bypass vẫn có thể tự đổi mode (hook không phải ranh giới chống agent bị chiếm quyền), và không thấy `cp -r <nguồn>/.claude .`, `mv <nguồn>/.claude .claude`, `rsync … .claude/aip-gate.json`, `install … .claude/aip-gate.json`, `dd of=.claude/aip-gate.json`, `git restore --source=<rev> -- .claude/aip-gate.json`, `tar -C .claude …` và `ln -s … .claude/aip-gate.json` (mở rộng `writeTargets` sẽ đổi `guarded` nên cần request riêng); tên rút gọn NTFS 8.3 (`.claude\AIP-GA~1.JSO`) lọt kiểm file cấu hình ở cả ba mode, và ở `open` `hooks/hooks.json` cùng `hooks/scripts/guard-*.mjs` ghi được bằng công cụ file; `writeScope` chỉ chặn công cụ file, không chặn Bash của subagent, và ở `open` `guard-bash` không biết `hooks/scope-lock.json` nên lệnh Bash ghi vào file này cho qua và có thể tắt `writeScope` ở phiên sau; junction hoặc symlink tới thư mục `.claude` lọt vì đường dẫn không được resolve; ở `open`, lỗi nội bộ cho lệnh qua, kể cả `mcpDeny` khi lỗi xảy ra sau bước kiểm mode; người dùng quyết không sửa hai finding của security review (agent tự đặt `bypassPermissions` cho phiên của nó hoặc phiên con qua tool MCP của app [Unverified: chưa kiểm app có buộc duyệt không], và file `aip-gate.json` chưa theo dõi nhưng không do người dùng ghi, như file từ tarball không có git hoặc `.gitignore` của repo lạ, vẫn thoả điều kiện thứ ba). Dùng WSL2, VM hoặc container cho `open`.
- Đã kiểm ngày 2026-10-22, Claude Code 2.1.306 ([hooks](https://code.claude.com/docs/en/hooks) mô tả đầu vào; đây là phép đo trên một máy, khoảng 0,46 USD cho 4 phiên `claude -p` nhỏ): đầu vào `PreToolUse` có `permission_mode: "bypassPermissions"` với hook khai trong settings và hook của plugin (`--plugin-dir`), và `"default"` với hook của plugin ở chế độ thường (chưa đo với hook khai trong settings); `ask` của hook trong bypass ở `claude -p` được tôn trọng (lệnh không chạy vì không có ai trả lời); trong subagent (`general-purpose`, hook khai trong settings) đầu vào có `permission_mode: "bypassPermissions"`, `agent_id` và `agent_type`.
- Phép đo 2026-10-23, Claude Code 2.1.308 (một phiên `claude -p`, khoảng 0,17 USD, một máy): đã đo mẫu vị trí file tràn (`<config dir>/projects/<cwd, ký tự không phải chữ-số thay bằng "-">/<session_id>/tool-results/`, khác `scratchpad_dir`) và việc Read một file plugin từ thư mục nguồn marketplace. Chưa đo: mặc định `<config dir>/plugins`, `CLAUDE_CONFIG_DIR`, vị trí trong subagent, các kiểu cài khác [Unverified; [permissions](https://code.claude.com/docs/en/permissions)].
- [Unverified] `ask` của hook có hiện hộp xác nhận trong phiên bypass tương tác hay không (chỉ thử `claude -p`); `permission_mode` khi đổi chế độ giữa phiên (Shift+Tab); hook của plugin bên trong subagent (chỉ thử hook khai trong settings); `scratchpad_dir` có trong stdin của subagent hay không (thiếu thì chỉ còn gốc project và `fullRoots`); hành vi trên Linux/macOS; `claude plugin validate --strict`. Thiếu `permission_mode` thì rơi về `guarded`.

**Mức tự chủ (`aip autonomy`).** Khoá `autonomy` của `.claude/aip-gate.json` đặt mức hỏi của luồng `plan-execution`; đây không phải quyền công cụ và không hook nào thi hành (khác `aip mode`: không đụng `settings.json`, không cần bypass). `aip autonomy high` ghi `{"mergeLocal": true, "cleanup": true, "partRunner": "subagent"}` (giữ khoá khác): duyệt G3 là đồng ý luôn merge local, nhánh đã merge và worktree sạch được dọn, phiên con đã idle của request được archive, không hỏi. `partRunner` và `planRunner` chỉ đặt lựa chọn đứng đầu của câu hỏi cách thực thi mà `plan-execution` hỏi trước mỗi lần thực thi (và `partRunner` trước mỗi nhóm Song song); câu trả lời lưu bằng `autonomy.mjs --set`, không khoá nào bỏ câu hỏi. `aip autonomy safe` bỏ khoá trừ gợi ý `planRunner` đã lưu (hỏi như mặc định); `aip autonomy status` in giá trị hiệu lực, file nguồn và trạng thái git của file. Push và PR luôn hỏi; G1 (design), G2 (plan), G3 (diff cả nhánh) và cách thực thi vẫn dừng chờ duyệt. Chỉ phạm vi project (`-g` bị từ chối). Khác `confined` và `open`, `aip-gate.json` đã commit không bị bỏ qua nên mọi bản clone mang theo khoá: `aip autonomy high` cảnh báo khi file đang được git theo dõi hoặc chưa gitignore.

**Giới hạn / residual risk.** Hook là cổng regex, không phải sandbox.

- Không bắt được: `bash -c "…"` / `eval`, ref bị escape như `ma\in`, literal `$'…'`, và file bí mật ngoài danh sách trên (ví dụ `credentials.csv`, `credentials.xml`, `credentials.toml`).
- H5 chỉ canh tool ghi — agent có Bash vẫn có thể ghi ra chỗ khác. Ngoài mọi repo git, H5 quay về cwd của phiên làm mốc neo.
- Phân tích lệnh theo kiểu POSIX. Với tool PowerShell, nối dòng bằng backtick và escape backtick (``git push origin ` `` + xuống dòng + `main`, ``ma`in``) được chuẩn hoá trước khi phân tích nên không che được push; cú pháp riêng khác của PowerShell (here-string `@'…'@`, `Invoke-Expression`, `-EncodedCommand`) không được phân tích và không bị bắt.
- [Unverified: phụ thuộc mặc định của ripgrep] Grep trên một đường dẫn thư mục có thể đọc `prod.env` không ẩn nằm trong đó; H3 chỉ kiểm `path`/`glob` của Grep, không kiểm các file mà việc duyệt thư mục chạm tới.
- Trong `bypassPermissions`, `ask` của hook được tôn trọng ở `claude -p` (2026-10-22, Claude Code 2.1.306: lệnh không chạy vì không có ai trả lời). [Unverified] chưa rõ phiên tương tác có hiện hộp xác nhận hay không; nên chạy thử thủ công một lần (`git push origin main` trong repo nháp) trước khi dựa vào H1 ở chế độ đó.
- Chi phí: đo được khoảng 0,2 s mỗi lần gọi tool có hook trên Windows (mỗi lần spawn một tiến trình Node).
- Kiểm `glob` của Grep xét từng mẫu khi glob có nhiều mẫu (`.env *.md`, `.env,*.md`), và chỉ là heuristic cố gắng hết sức (ví dụ `*.k*` không được nhận ra là glob khoá).
- Dương tính giả đã biết, đều nghiêng về an toàn: `.env.local.example`, chứng chỉ `*.pem` công khai, file như `src/id_rsa.go`, lệnh Bash chỉ nhắc `import.meta.env` hoặc `config.env`, `grep -rn credentials src` (ask), `node -e "console.log(o.key)"` (ask), và thân commit dạng heredoc `git commit -F -` có nhắc `.env` (ask). Deny của Read cũng trúng `.env.development`/`.env.production`/`.env.test` đã commit (Vite/Next).

**Tắt hook tạm thời.** Disable hoặc gỡ plugin `core`: `claude plugin disable core@ai-engineering-platform` (`--scope user|project|local`; lệnh có trong `claude plugin --help`), bật lại bằng `claude plugin enable core@ai-engineering-platform`. [Inference] Tắt `core` cũng tắt luôn skill của nó. [Unverified] chưa xác nhận `/hooks` trong phiên có tắt được riêng một hook của plugin hay không. [Unverified] Mọi plugin domain khai báo `dependencies: ["core"]`; chưa kiểm Claude Code xử lý các plugin phụ thuộc đó thế nào khi `core` bị disable hoặc gỡ (từ chối, kéo theo, hay vẫn chạy thiếu core) — chạy `claude plugin disable` và đọc kết quả trước khi dựa vào.

## Chạy review trong CI

[`templates/ci/claude-review.example.yml`](templates/ci/claude-review.example.yml) là ví dụ review pull request chỉ đọc cho GitHub Actions: chạy một skill review của aip qua `anthropics/claude-code-action` và ghi kết quả ra job summary. Đây là mẫu để chép: `aip init` không sao chép nó, nên bạn tự chép vào `.github/workflows/`. Các khẳng định về Claude Code dưới đây đã được đối chiếu ngày 2026-10-22 với [github-actions](https://code.claude.com/docs/en/github-actions), [headless](https://code.claude.com/docs/en/headless), [action.yml](https://github.com/anthropics/claude-code-action/blob/main/action.yml), [usage.md](https://github.com/anthropics/claude-code-action/blob/main/docs/usage.md) và [security.md](https://github.com/anthropics/claude-code-action/blob/main/docs/security.md) của Action; mục đánh dấu [Unverified] hoặc [Inference] chưa được xác nhận.

Trước khi dùng: thay mỗi `<full-40-char-commit-sha>` bằng SHA của release bạn đã rà soát, thêm secret repository `ANTHROPIC_API_KEY`, và đặt `plugin_marketplaces` là URL Git của một repository chứa marketplace: đẩy đầu ra nhánh `dist` (`node cli/dist.mjs`) làm nhánh mặc định của một repository riêng của bạn (hoặc dùng repository có `.claude-plugin/marketplace.json` ở gốc). [Unverified] chưa rõ Action có nhận dạng `#branch` hoặc `--branch` hay không.

Ví dụ đặt sẵn những điều sau (giảm rủi ro, không phải bảo đảm):

- Trigger `pull_request`, không bao giờ `pull_request_target`; quyền chỉ `contents: read` và `pull-requests: read`; mọi action ghim commit SHA đầy đủ.
- `--permission-mode dontAsk`, danh sách `--allowedTools` tường minh (tool đọc cùng `git diff`/`git log`), và trần `--max-turns` / `--max-budget-usd`.
- Prompt cố định, không nội suy gì từ pull request; đầu ra là job summary và job không đăng bình luận.

Giới hạn:

- Chỉ nhánh cùng repository: `if` bỏ qua pull request từ fork; theo [github-actions](https://code.claude.com/docs/en/github-actions), trên repository công khai GitHub không đưa secret cho lần chạy từ pull request của fork (hành vi với repository riêng không được khẳng định ở đây).
- `display_report: true` ghi vào Step Summary đầu ra do Claude tạo từ diff của pull request; [action.yml](https://github.com/anthropics/claude-code-action/blob/main/action.yml) (mặc định `false`) cảnh báo chỉ dùng với đầu vào tin cậy. Giới hạn nhánh cùng repository không làm nội dung diff thành tin cậy. Xóa dòng đó nếu bạn không muốn hiển thị đầu ra này.
- Theo tài liệu headless, `claude -p` không có `--bare` nạp hook và `.mcp.json` của project mà không hỏi tin cậy, còn [security.md](https://github.com/anthropics/claude-code-action/blob/main/docs/security.md) nói với pull request Action khôi phục `.claude/`, `.mcp.json`, `CLAUDE.md` và vài đường dẫn khác từ nhánh base. Chỉ chạy trên nhánh tin cậy.
- [Inference] `pull_request` chạy workflow đúng như nó tồn tại trên merge ref, nên tác giả pull request cùng repository có thể sửa file workflow. [security.md](https://github.com/anthropics/claude-code-action/blob/main/docs/security.md) liệt kê `CLAUDE.md` trong phần khôi phục từ nhánh base nhưng không liệt kê `AGENTS.md`; vì `CLAUDE.md` gốc trong project aip import `@AGENTS.md`, [Inference] tác giả sửa `AGENTS.md` có thể điều hướng chỉ dẫn của reviewer. Prompt cố định chỉ xử lý việc nội suy nội dung, không xử lý tác giả vốn đã có quyền ghi.
- Nội dung pull request (diff, comment) là đầu vào không tin cậy. Reviewer chỉ đọc vẫn có thể bị prompt injection, nên đừng cấp thêm tool cho nó.
- [Speculation] Reviewer bị prompt injection có `Read` có thể in secret trong môi trường ra job summary; chưa kiểm GitHub có che chúng ở đó hay không. Dùng một API key riêng có hạn mức thấp.
- [github-actions](https://code.claude.com/docs/en/github-actions) nói `id-token: write` là bắt buộc cho xác thực GitHub App mặc định của Action, còn [usage.md](https://github.com/anthropics/claude-code-action/blob/main/docs/usage.md) nói `github_token` chỉ cần với GitHub App tùy chỉnh. Ví dụ truyền `github.token` và không cấp `id-token`; [Inference] đó là lý do. [Unverified] chưa chạy thử cấu hình này; nếu xác thực lỗi, bạn tự quyết có nâng quyền hay không.
- `backend-code-review` có thể hỏi người dùng khi thiếu phạm vi review; dưới `dontAsk` trong CI không ai trả lời được.
- [Unverified] `Bash(git diff *)` về nguyên tắc có thể ghi file qua `git diff --output=<file>`; chưa kiểm thử.
- P6b (`aip-runner`, LangGraph, repository riêng) là thiết kế sơ bộ và chưa hiện thực.

## Eval

`evals/<plugin>/<case>/` chứa 17 case `claude plugin eval` thuộc `backend`, `frontend`, `engineering`, `workflows`, `core`, `data` và `ops`. Chúng nằm ở cấp repo, không ship trong plugin hay gói npm. `npm test` chỉ kiểm cấu trúc; **chạy case gọi model trên tài khoản của bạn và tốn tiền**, nên không nằm trong `npm test` hay CI.

Chạy một plugin từ thư mục gốc repo (runner bỏ khoá `dependencies` của plugin trong bản sao tạm, vì plugin có `dependencies` không được nạp khi đánh giá từ đường dẫn [Inference: chưa xác nhận nguyên nhân]):

```bash
node scripts/eval-run.mjs --plugin <id> --max-cost-usd <usd> [--runs 3] [--scaffold] [--case <glob>]
```

Một lần đo ngày 2026-10-23 (n=3–5 mỗi nhánh, Windows) nằm trong bảng kết quả của [evals/README_VI.md](evals/README_VI.md). Δ là tín hiệu, không phải thống kê; nhiều Δ đo định dạng/quy ước chứ không đo chất lượng, và `guard-bash`/`guard-mcp`/`gate-stop` không đánh giá được trên Windows (Bash). Xem file đó để biết cờ, danh sách case và giới hạn.

## Đầu ra theo provider

`aip build` ghi một cây cho mỗi provider dưới `build/<provider>/`:

| Provider | Đầu ra build | Cài vào (scope project) |
| --- | --- | --- |
| Claude | `.claude-plugin/marketplace.json` + `plugins/<id>/` (core là plugin dependency) | `.claude/skills/<skill>` |
| Cursor | `<id>/.cursor/rules/<id>-00-principles.mdc` + `.cursor/skills/<skill>/` | `.cursor/rules` + `.cursor/skills` (rule của `core` chỉ cài khi không có plugin nào khác) |
| Codex | `<id>/skills/<skill>/SKILL.md` (native skills) | `.agents/skills/<skill>` (global: `~/.agents/skills`; agent giữ ở `.codex/agents/`) |
| Antigravity | `<id>/AGENTS.md` + `docs/workflow/<skill>/` hoặc `<skill>.md` | khi cài tường minh (bundle `core` chỉ cài khi không có plugin nào khác) |

Khối baseline không phải đầu ra build, và không provider nào được install ghi nó. `aip init` ghi khối vào `AGENTS.md` của project; `CLAUDE.md` import file đó. `AGENTS.md` là file thường (không phải link) mà có khối này thì gỡ và cài lại giữ nguyên file, kèm cảnh báo.

Skill nào ship thư mục `references/` thì ship tới **mọi** provider (parity, do
`test/validate.mjs` bắt buộc).

**Ghi chú nâng cấp Codex.** Skill đã chuyển từ `.codex/skills` sang `.agents/skills`. Chạy `aip update` (thêm `-g` nếu cài global) hoặc cài lại: manifest cài đặt sẽ gỡ bản cũ ở `.codex/skills`. Bản cũ không do manifest theo dõi thì phải xoá tay. Installer không bao giờ ghi đè hay xoá file thường không phải do nó cài; thư mục thật không phải của nó được merge và giữ nguyên các file đã có (bỏ qua kèm cảnh báo); symlink/junction đã có ở đích thì bị thay.

## Viết nội dung

- **Skill mới** → thêm `plugins/<id>/skills/<skill-id>/SKILL.md` với frontmatter (`name`,
  `description`, `order`, `title`, `runsIn`, `invoke`).
  Tự động được phát hiện — không phải khai vào manifest. File tham chiếu đặt dưới
  `skills/<skill>/references/`.
  Thân skill phải có H2 `## Quy trình…` và `## Ranh giới an toàn…` (cho phép hậu tố sau dấu
  cách), do `test/validate.mjs` kiểm.
  `description` theo mẫu cố định: một câu hành động (≤ 200 ký tự), rồi
  `Dùng khi người dùng muốn "…", "…", "…"` (3–5 trigger trong ngoặc kép), rồi
  `Không dùng khi <tình huống> → <id>.` (id skill/workflow/agent có thật) — tối đa 500 ký tự
  (mục tiêu 450; description workflow cũng bị chặn ở 500), không có câu mẫu thừa, không lặp nguyên văn trigger của skill khác. Mô tả
  agent ≤ 260 ký tự và kết thúc bằng `Dùng khi …`.
- **Hành vi provider mới** → sửa `adapters/<provider>/adapter.mjs`; giữ là hàm thuần
  `build(plugins, { outDir, marketplace, core }) -> fileEntry[]` với entry là
  `{path, content}` | `{path, copyFrom}` | `{path, copyDir}`. Provider khác Claude khai thêm
  `transform: neutralize` để lọc chuỗi riêng Claude (xem [docs/architecture.md](docs/architecture.md)).
- Chạy `npm run build` và `npm test` (đã gồm `test/validate.mjs --build`).
- Mọi thay đổi nội dung → bump version của plugin sở hữu một lần mỗi nhánh rồi chạy `node cli/lib/versions.mjs --lock` (so với lock của `master`, đổi bằng `--base <ref>`; Claude Code cache plugin theo version).

## Maintainer

```bash
npm test            # validate --build + install + wizard + managed-block + pack-guard
npm run build       # build tất cả provider vào build/
npm run validate    # hợp đồng source + build-output
npm run overlap     # báo cáo trùng lặp skill/workflow (tham khảo)
npm run pack:verify # kiểm tập file npm-publish nằm trong pack.config.json
```

Cowork upload: `cli/lib/pack.mjs` đóng gói tập skill khai trong `_cowork.json` thành
`build/cowork/<skill>.zip` tất định cho Customize → Skills → Upload.

## Phát hành lên npm (maintainer)

Gói dùng allowlist `files[]` trong `package.json`; hook `prepack` tự chạy pack-guard
(fail-loud nếu tập file lệch `pack.config.json`). Gói không có scope nên mặc định public.
Gói npm chỉ ship **core**: pack-guard từ chối mọi `plugins/<id>/` có id không nằm trong
`shipPlugins` (mặc định rỗng), từ chối `workflows/`, và báo lỗi nếu plugin khai trong `shipPlugins`
vắng khỏi gói. `plugins/_published.json` chỉ điều khiển phần wizard offer khi chạy từ source —
không còn quyết định nội dung tarball.
Làm theo thứ tự:

```bash
# 1. Đăng nhập npm (một lần mỗi máy); npm whoami để kiểm tra
npm login

# 2. Xác thực trước khi phát hành
npm test
npm run build

# 3. Kiểm tập file sẽ publish (không tạo file thật)
npm run pack:verify        # hoặc npm run pack:show để xem danh sách
npm pack --dry-run         # xem chính xác nội dung tarball

# 4. Bump version — tạo commit + tag vX.Y.Z, yêu cầu cây git sạch
npm version patch          # hoặc minor | major

# 5. Phát hành (prepack chạy pack-guard trước khi đóng gói)
npm publish

# 6. Đẩy commit + tag lên remote
git push --follow-tags
```

Lưu ý: một version đã publish **không** ghi đè được; muốn sửa phải bump version mới.
Không phát hành từ nhánh bảo vệ — bump/tag trên nhánh làm việc, để người review duyệt.

## Tài liệu

- [CHANGELOG.md](CHANGELOG.md) — lịch sử phiên bản.
- [MIGRATION.md](MIGRATION.md) — hướng dẫn nâng cấp.
- [docs/requests/](docs/requests/) — design và plan theo từng request.
- [docs/decisions/](docs/decisions/) — ADR.

## Checklist thay đổi

- Cập nhật `README.md` trước, rồi đồng bộ [README_VI.md](README_VI.md).
- Giữ danh mục plugin và bảng provider khớp `plugins/` và `adapters/`.
- Chạy `npm test` sau mọi thay đổi cấu trúc, nội dung, hoặc projection.