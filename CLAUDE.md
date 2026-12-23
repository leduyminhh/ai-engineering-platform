# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## What this is

`ai-engineering-platform` (CLI: `aip`) projects **canonical AI-agent capability content** into **provider-native files** for Codex, Claude Code, Cursor, and Google Antigravity. You author capabilities once under `plugins/` and `core/`; the CLI generates the per-provider skills, marketplace, rules, and workflow docs into a target project, and `aip init` writes an "AI Engineering" baseline block into that project's `AGENTS.md` (`CLAUDE.md` imports it).

There is no application runtime to start — the deliverable is the CLI and the content it projects. Pure ESM, **zero runtime dependencies**, no build step.

## Commands

Node.js 20+ required.

```bash
npm test            # full suite (danh sách module ở docs/architecture.md, mục "Lệnh: ghi chú"; CI: ubuntu/windows × Node 20/24 + claude plugin validate --strict)
npm run build       # node cli/build.mjs --target all   -> build/<provider>/
npm run list        # list discovered adapters + plugins
npm run validate    # node test/validate.mjs (source + build-output contract)
npm run overlap     # node test/overlap.mjs (skill/workflow overlap report, advisory)
node scripts/routing-score.mjs [--lock]   # điểm routing rank-1 trên description (npm test kiểm ngưỡng ở test/routing/rank1.lock.json; --lock chỉ nâng)
node scripts/floor-score.mjs [--lock] [--json]   # floor tĩnh (chữ nạp sẵn mỗi phiên, ký tự); npm test kiểm trần ở test/floor/floor.lock.json; --lock chỉ hạ
node scripts/skill-size.mjs [--lock]   # cỡ SKILL.md đã build (trần 12.000, ngoại lệ ở test/skill-size.lock.json); --lock chỉ hạ
npm run pack:verify # pack-guard: assert the npm-publish file set stays within policy
node test/validate.mjs --only <substr>   # chạy một nhóm module, vd --only versions
node test/install.test.mjs               # một file test, không cần build
```

Version gate: đổi nội dung chiếu thì bump `.manifest.json` (core: `core/`) một lần mỗi nhánh, `npm run build`, `node cli/lib/versions.mjs --lock` (so với lock nhánh gốc `master`, `--base <ref>`); `npm test` đỏ nếu lock lệch build.

Build/test trong worktree: `build.mjs` chặn khi `build/` là nguồn plugin đang cài (`AIP_ALLOW_INSTALLED_BUILD=1`). Thiếu `SKILL.md` thì `npm run build`. CLI: `node cli/index.mjs --help`.

Kiến trúc: [docs/architecture.md](docs/architecture.md), đọc khi sửa `cli/`, `adapters/`.

Lệnh còn lại (`ledger-metrics`, `rules-audit`, `eval-run`, `eval-baseline`, `aip sync`, `dist`): cùng file, mục `## Lệnh: ghi chú`.

## Conventions

- The repository-wide agent execution baseline (read-before-write, surgical changes, fail-loud, verification contract) is defined in [AGENTS.md](AGENTS.md) — kept byte-identical to `core/agents/AGENTS.template.md` — and applies here.
- **Language:** user-facing repository work is written in Vietnamese (proper UTF-8 with diacritics). Docs ship as paired `README.md` / `README_VI.md`; skill content is Vietnamese.
- Source files are UTF-8 **without BOM**, LF line endings.
- Content spans `core` (principles + `git-workflow`, `git-release`, `artifact-templates`, `plan-execution` (task-loop protocol with 3 Node scripts `task-brief`/`review-package`/`ledger` sharing `workspace.mjs`), `using-aip` (skill-first bootstrap injected by `session-start`), `git-worktree`, `branch-finish` (finish a branch + clean up), `aip-status` (`aip status` + action widget), `brainstorming` (brief + routing), 9 skills) and 5 plugins under `plugins/`: `backend` (10 skills published incl. `backend-fix`, `backend-performance`, gated per-skill in `plugins/_published.json`), `frontend` (12 skills published incl. `frontend-fix`, `frontend-data-integration`, `frontend-e2e-testing`, `frontend-performance`, `frontend-ui-inventory`, gated per-skill in `plugins/_published.json`), `engineering` (15 skills, incl. `engineering-writing-style`, `engineering-spec-backfill`, `engineering-plan-writing`, `engineering-repo-audit`, `engineering-tdd`, `engineering-debugging`, `engineering-codebase-onboarding`), `ops` (3 skills) are **published** (offered by the wizard when run from source; not shipped in the npm package, which is core only); `data` is **partly published** (`data-db-migration` published — gated per-skill in `plugins/_published.json` and offered by the wizard; the 4 `data-oltp-*`/`data-olap-*` skills stay **draft**: build/validate and install via explicit `--plugin`/`--skill` or `aip --all` (skills mode only), not offered by default). Cross-plugin **workflows + the orchestrator** live in the repo-level `workflows/` (4 pipeline workflows; a capability-only task belongs in a skill, which the orchestrator routes to); domain **agents** live in `plugins/<id>/agents/`. There is no mandatory pipeline; every skill and workflow is invoked on demand.

## Workflow defaults

Spec/design approval and plan approval stay human gates; these defaults remove only the prompts after them.

- Route by request: a feature → `workflow-feature`; a bugfix → `workflow-bugfix`. Execute an approved plan with skill `plan-execution`; it asks how to run (subagent per task or inline) before each execution and remembers the answer as a suggestion.
- Work on a `feature/<slug>` branch and commit each task through `core:git-workflow` without pausing (AGENTS.md Safety).
- Specs and plans go to `docs/requests/<yyyy-mm-dd>-<slug>/` (`design.md`, `plan.md`); the ledger is `.aip/runs/<request>/<part>/progress.md` at the main repo root (git-ignored).
- Before finishing: `npm test`; if projected content changed, bump the owning `.manifest.json` version and run `node cli/lib/versions.mjs --lock`.
- Finishing the branch: default to "Keep the branch as-is"; merge or push only after the human confirms.
