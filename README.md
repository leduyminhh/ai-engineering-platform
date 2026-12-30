# AI Engineering Platform

`ai-engineering-platform` (CLI: `aip`) is a plugin platform that keeps **one
canonical source** of AI-agent capability content and projects it into the native
layout of **Codex, Claude Code, Cursor, and Google Antigravity**. Author a
capability once under `plugins/` and `core/`; the CLI generates the per-provider
skills, marketplace, rules, and workflow docs into a target project. `aip init` writes an
"AI Engineering" baseline block into that project's `AGENTS.md`; `CLAUDE.md` imports it.

Pure ESM, **zero runtime dependencies**, no build step. Node.js 20+.

> Vietnamese: see [README_VI.md](README_VI.md).

## Quickstart

```bash
git clone https://github.com/leduyminhh/ai-engineering-platform.git
cd ai-engineering-platform
npm install        # nothing to compile — installs dev tooling only
npm test           # all suites should pass
npm link           # expose `aip` on PATH
```

Install capabilities into another project:

```bash
cd /path/to/project
aip                                   # interactive wizard
# or non-interactive:
aip install --provider claude --plugin backend --yes
aip install --provider all --plugin all --yes
aip install --provider codex --plugin all -g   # global scope
# pick individual skills (plugin/skill):
aip install --provider claude --skill backend/backend-init,core/git-workflow --yes
aip uninstall --skill backend/backend-migrate-architecture --yes
```

`aip` and `ai-engineering-platform` invoke the same CLI. `aip --help` prints the guide.

## Install from npm

End users do not need to clone the repo — the `ai-engineering-platform` package is published
to the npm registry, and both `aip` and `ai-engineering-platform` bins point to the same CLI.

> **The npm package ships core only** — the baseline principles and the `git-workflow` / `git-release` / `artifact-templates` / `plan-execution` / `using-aip` / `git-worktree` / `branch-finish` / `aip-status` / `brainstorming` skills
> (`core:principles` + `core:git-workflow` + `core:git-release` + `core:artifact-templates` + `core:plan-execution` + `core:using-aip` + `core:git-worktree` + `core:branch-finish` + `core:aip-status` + `core:brainstorming`). Plugins (`backend`, `frontend`, `engineering`,
> `ops`, `data`) and workflows are **not** in the package; install them from source:
> `git clone` + `npm link` (see [Quickstart](#quickstart)), then `aip install --plugin all`, or
> `aip --all` to open the wizard with every skill including drafts.

**1. Check Node.js** — **v20 or newer** is required:

```bash
node --version
```

**2. Install globally** (once per machine; npm puts the bin on PATH):

```bash
npm install -g ai-engineering-platform
```

**3. Verify the install**:

```bash
aip --help        # prints the CLI guide
aip check         # lists installed capabilities (empty initially)
```

**4. Install capabilities into a project** — from inside the target project, run the
wizard or a direct command:

```bash
cd /path/to/project
aip                                   # interactive wizard (install/uninstall/build/check menu)
# or non-interactive (the npm package only has core, so this installs git-workflow + principles):
aip install --provider all --yes
```

**5. Review the result** in the project with `aip check` — it lists each skill and written
file (e.g. `.claude/skills/…`, `.cursor/rules/…`). The baseline block lives in `AGENTS.md`, written by `aip init`, not by install.

To update the package later:

```bash
npm update -g ai-engineering-platform
```

> `aip update` is for installations from a cloned repo (git pull → rebuild → reinstall); for
> the npm install use `npm update -g` above. To remove the tool:
> `npm uninstall -g ai-engineering-platform`; to remove capabilities from a project, run
> `aip uninstall --yes` inside it.

Run once without a global install — `npx` pulls the package into the npm cache and does not
add a bin to PATH:

```bash
npx ai-engineering-platform install --provider all --yes
```

## Structure

| Path | Owns |
| --- | --- |
| `plugins/` | Canonical capability source: `<id>/.manifest.json` + `shared/principles.md` + `skills/<skill>/SKILL.md`, plus `_marketplace.json` and `_cowork.json`. |
| `core/` | Shared baseline: `agents/AGENTS.template.md`, `principles/`, the shared `skills/git-workflow/`, `skills/git-release/`, `skills/plan-execution/` (task-loop protocol, 3 Node scripts), `skills/using-aip/`, `skills/git-worktree/`, `skills/branch-finish/` (finish a branch: full suite, review gate, local merge, then clean up worktrees, branches and sessions), `skills/aip-status/` (the `aip status` progress page), `skills/brainstorming/` (brainstorm into a routed `brief.md`; `scripts/route.mjs`) and `skills/artifact-templates/` (the 14 artifact templates, incl. `spec` for living specs in `docs/specs/` and `specs-readme` for its entry point `docs/specs/README.md`; `check-request.mjs` warns W1–W32, where W23 flags a design that says "Không ảnh hưởng" while the repo has no `docs/specs/<capability>/spec.md` yet, and W24 flags a `**Kind:** FE-UI` task with an empty or missing `**UI dùng:**` line, W25 an `in-progress` request whose branch is already in HEAD, W26 an ADR still Proposed on a merged request, and W27 working files left in a request folder, and W28 a merged request dated 2026-12-08 or later that has no `evol.jsonl`, W29 such a request with an open item in `## Minor còn mở`, W30 a plan `**Kiểm thử:**`, `**Kiểm thử BE:**` or `**Kiểm thử FE:**` header that is neither `TDD` nor `không viết test — <reason>`, W31 a `**TDD:** có` task whose side is `không viết test`) recipes, and the safety `hooks/` (plugin-mode only). |
| `evals/` | `claude plugin eval` cases per plugin (manual run; not shipped; `npm test` checks structure only). |
| `templates/` | `init/` project scaffold (dropped by `*-init` skills); `project-knowledge/`, `docs/requests/_TEMPLATE/`, `docs/decisions/_TEMPLATE.md`, `docs/specs/_TEMPLATE.md` and `docs/specs/README.md` are generated from `core/skills/artifact-templates/`. |
| `adapters/` | Per-provider projection (`<provider>/adapter.mjs`), auto-discovered. `_shared/lib.mjs` holds the cross-tool logic. |
| `cli/` | The `aip` CLI (`index.mjs` + `lib/*.mjs` + `build.mjs`). Pure ESM, zero-dep. |
| `test/` | Contract validator + install/wizard/managed-block/pack-guard tests. |
| `docs/` | Design records and specs. |
| `completions/` | Shell completions for `aip` (see [SHELL_SETUP.md](SHELL_SETUP.md)). |

## Plugin Catalog

Content is intentionally lean: `core`, domain plugins (`backend`, `frontend`, `data`)
and cross-cutting capability plugins (`engineering`, `ops`); skills are
**standalone, on-demand recipes** (there is no mandatory pipeline). The published set
lives in `plugins/_published.json` — each entry is either a whole plugin (`backend`) or
a single skill (`frontend/frontend-init`); the wizard offers only what is listed (from source;
the npm package ships core only), and
`npm run build` writes `build/wizard-install-report.md`. Skills of a plugin that are not
published (e.g. the `data-oltp-*` / `data-olap-*` skills) stay drafts, installable via `--plugin`/`--skill`, or `aip --all` in the wizard (skills mode only).

| Plugin | Capability | Skills |
| --- | --- | --- |
| `core` | Shared baseline every plugin depends on. | `principles`, `git-workflow`, `git-release`, `artifact-templates` |
| `backend` | Backend (REST API / service) project. | `backend-init`, `backend-migrate-architecture`, `backend-migrate-vault-consul` |
| `frontend` | Frontend (web app / SPA) project. | `frontend-init`, `frontend-migrate-architecture` |
| `data` | Data project — OLTP DB (`data-oltp-*`) + OLAP warehouse/pipeline (`data-olap-*`). *(partly published: `data-db-migration`; the other four are draft)* | `data-db-migration` (published); `data-init`, `data-oltp-implement`, `data-olap-implement`, `data-olap-ingest` (draft) |
| `engineering` | Cross-cutting engineering capabilities (quality gate, spec, plan, task breakdown, TDD, debugging, diagram, ADR, release notes, convention, onboarding, repo audit, writing style). | `engineering-adr`, `engineering-api-research`, `engineering-codebase-onboarding`, `engineering-convention-enforce`, `engineering-debugging`, `engineering-diagram`, `engineering-plan-writing`, `engineering-quality-gate`, `engineering-release-notes`, `engineering-repo-audit`, `engineering-spec-backfill`, `engineering-spec-writing`, `engineering-task-breakdown`, `engineering-tdd`, `engineering-writing-style` |
| `ops` | Server maintenance — CI/CD pipeline, deploy/release, incident triage, observability. | `ops-ci-pipeline`, `ops-deploy-release`, `ops-incident-troubleshooting`, `ops-observability` |

Each `*-init` skill is a **docs-only scaffolder**: it drops the `templates/init`
tree + `AGENTS.template.md`, asks the domain basics (stack / framework / engine /
sources), and fills `project-knowledge/`. The two backend `migrate-*` recipes
restructure an existing codebase (architecture; or config → Vault/Consul).

Invoke a skill in Claude Code as `/<plugin>:<skill>` (e.g. `/backend:backend-init`).

## Agents & Workflows

On top of skills, the platform projects **agents** (subagents that carry one role and
package one or more skills) and **workflows** (multi-step recipes that dispatch agents
in sequence, with human checkpoints), plus a **`workflow-orchestrator`** that classifies
a free-form request into the right workflow. Agents live at `plugins/<id>/agents/<agent-id>.md`;
workflows live at the repo-level `workflows/<slug>/WORKFLOW.md`, separate from the plugin
tree because a workflow calls across plugins.

An agent never commits, pushes, or opens a PR, and never dispatches another agent — only a
workflow (running in the main session) orchestrates and calls `core:git-workflow` after a
checkpoint. Every agent report is structured (result, `file:line`, residual risk); a claim
of "ran / passed" always carries evidence, or `not_run` + reason.

### Agents (17)

`mode` is provider-neutral: Claude maps `read-only` → `disallowedTools: Edit, Write, NotebookEdit, Agent`
and `write` → `disallowedTools: Agent`; Codex maps `read-only` → `sandbox_mode: "read-only"` and
`write` → `"workspace-write"`.

| Agent id | Plugin | Mode | Skills packaged | Used in |
| --- | --- | --- | --- | --- |
| `backend-implementer` | backend | write | backend-implement, backend-api-contract | WF01 |
| `backend-test-writer` | backend | write | backend-testing | WF02, WF06 |
| `backend-reviewer` | backend | read-only | backend-code-review, backend-api-contract (drift check) | WF01, WF02, WF06, WF09 |
| `backend-fixer` | backend | write | backend-fix | WF02, WF06, WF09 |
| `backend-performance-analyst` | backend | write | backend-performance | WF09 |
| `data-migration-writer` | data | write | data-db-migration | skill data-db-migration |
| `data-schema-reviewer` | data | read-only | data-db-migration | none yet (review by request) |
| `frontend-implementer` | frontend | write | frontend-implement | WF01 |
| `frontend-data-integrator` | frontend | write | frontend-data-integration | WF01 |
| `frontend-test-writer` | frontend | write | frontend-testing | WF01, WF02, WF06 |
| `frontend-e2e-test-writer` | frontend | write | frontend-e2e-testing | WF01 |
| `frontend-reviewer` | frontend | read-only | frontend-code-review | WF01, WF02, WF06, WF09 |
| `frontend-fixer` | frontend | write | frontend-fix | WF02, WF06, WF09 |
| `frontend-performance-analyst` | frontend | write | frontend-performance | WF09 |
| `engineering-quality-auditor` | engineering | read-only | engineering-quality-gate, engineering-convention-enforce (audit mode) | WF01, WF02, WF06 |
| `engineering-spec-analyst` | engineering | write (`docs/` only) | engineering-spec-writing, engineering-adr, engineering-diagram, engineering-task-breakdown | WF01 |
| `ops-incident-investigator` | ops | read-only | ops-incident-troubleshooting, ops-observability | skill ops-incident-troubleshooting |

There is no separate Security agent: `engineering-quality-gate` already covers source-first
quality **and** security review (OWASP/ASVS/CWE, SCA, secrets); a split would only duplicate it.

### Workflows (4) + orchestrator

Id is `workflow-<slug>`, sourced from `workflows/<slug>/WORKFLOW.md`. `tier` sets how deep the
content goes (1 = heavy gates/DoD, 2 = full template but lean, 3 = lean); `risk` drives the
orchestrator's confirmation strictness.

| Code | id | Tier | Risk | Replaces (old plan) | Agents |
| --- | --- | --- | --- | --- | --- |
| WF01 | `workflow-feature` | 1 | medium | W1+W2+W3 | spec-analyst, BE/FE implementer, FE data-integrator, FE test-writer, FE e2e-test-writer, BE/FE reviewer, quality-auditor |
| WF02 | `workflow-bugfix` | 1 | medium | W11 | BE/FE test-writer, BE/FE fixer, BE/FE reviewer, quality-auditor |
| WF06 | `workflow-security-review` | 1 | high | W14 | quality-auditor, backend-test-writer, frontend-test-writer, backend-fixer, frontend-fixer |
| WF09 | `workflow-performance` | 3 | medium | W16 | backend-performance-analyst, frontend-performance-analyst, backend-fixer, frontend-fixer, backend-reviewer, frontend-reviewer |
| — | `workflow-orchestrator` | — | — | new | none (runs in the main session) |

`workflow-feature` runs 7 steps: baseline → clarify & size ⏸ → documents ⏸ → plan ⏸ → task loop (per task: implement by `kind`, review, fix up to 3 rounds, commit) → final review → finish branch ⏸. Progress goes to a ledger (`.aip/runs/<request>/<part>/progress.md` at the main repo root, git-ignored) so a compacted or new session resumes from the first task not marked `complete`; the protocol is the `core:plan-execution` skill.

A single-capability task calls the skill directly (the orchestrator routes there too): review →
`backend-code-review`/`frontend-code-review`; refactor → `*-refactor`/`*-migrate-architecture`; tests →
`*-testing`; schema change → `data-db-migration`; incident → `ops-incident-troubleshooting`.

**Invoking:**

- Claude Code: `/workflow-orchestrator <your request>` to auto-classify against the registry, or
  call a workflow directly with `/workflow-<slug>` (e.g. `/workflow-bugfix`); list/inspect
  subagents with `/agents`.
- Codex: invoke the skill `workflow-<slug>` — workflows project as native Codex skills, same
  mechanism as any other skill.

**Installing** (workflows go through the existing selection mechanism, no new CLI flag):

```bash
aip install --provider claude --plugin workflows
aip install --provider claude --skill workflows/workflow-feature,workflows/workflow-bugfix
aip install --provider codex -g --skill workflows/workflow-security-review
aip install --provider claude --as-plugin --plugin workflows
aip uninstall --skill workflows/workflow-feature
```

Installing a workflow pulls in its dependency closure (`requires` + the skills of every agent
it lists) automatically, printed as `[aip] workflow-feature pulls in: backend/backend-implement, …`;
uninstalling drops what no other remaining workflow still needs.

### Roadmap

Open gaps — not yet built.

**Skill gaps** (a step a workflow currently runs inline from the main session, not yet extracted into a reusable skill):

| # | Skill | Plugin | Benefits |
| --- | --- | --- | --- |
| G3 | `engineering-dependency-upgrade` | engineering | `workflow-dependency-upgrade` |
| G4 | `engineering-bugfix` (reproduce → evidence → failing test → root cause → minimal fix) | engineering | WF02 |
| G8 | `engineering-tech-debt-audit` | engineering | `workflow-tech-debt-review` |
| G11 | `engineering-docs-sync` | engineering | — |

**Future workflows:** `workflow-new-project`, `workflow-dependency-upgrade` (G3),
`workflow-onboarding` (skill G7 `engineering-codebase-onboarding` already built; workflow not yet), `workflow-tech-debt-review` (G8).

**Provider / platform (P1–P7):**

| # | Item | Note |
| --- | --- | --- |
| P1 | Agents/workflows for Cursor, Antigravity | Antigravity might project to native `.agent/workflows/`, Cursor to `.cursor/commands/` [Unverified] |
| P2 | Native Claude workflow `.js` | Deterministic fan-out (e.g. multi-module review); costs tokens, user opt-in |
| P3 | Hooks (e.g. pre-commit calling quality-auditor) | Hooks in a plugin subagent are ignored by Claude; must live in project `settings.json` |
| P4 | `[agents]` in `.codex/config.toml` | Persistent config, needs explicit user confirmation |
| P6 | Workflows for Cowork | Cowork has no subagents; only add if a sequential fallback exists |
| P7 | Rules layer (coding/git/security/architecture/production) | Separate spec. Rules are currently spread across `core/principles`, `shared/principles.md`, `AGENTS.md`, `git-workflow`, `code-convention.md`; a Production (deploy/incident) rule set is still missing |

## CLI

Every command runs `node cli/index.mjs`.

```bash
aip                 # menu wizard: init | install | uninstall | update | build
aip --all           # wizard listing EVERY skill incl. drafts + all workflows (source installs)
aip init      [--full]    # creates AGENTS.md, or refreshes the baseline block between its markers (re-run to refresh; text outside the markers is kept); CLAUDE.md importing @AGENTS.md; --full adds templates/init and .claude/settings.json (permission policy, only if missing); other existing files are skipped
aip sync      [--scan <parent dir>] [--dry-run]   # refreshes the AGENTS.md baseline block of every project listed in ~/.ai-engineering/projects.json (written by aip init) by calling init; never creates CLAUDE.md, never commits or pushes; skips (with the reason) a project whose AGENTS.md/CLAUDE.md is uncommitted, whose directory is gone or is not a git repo, or whose markers are broken or AGENTS.md is a symlink; prints a table per project and the repos to commit. --dry-run writes nothing (not even the list); --scan registers every AGENTS.md with baseline markers under the directory (skips node_modules, build, .git, .claude/worktrees), for projects inited before the list existed
aip install   --provider all|<p>... [--plugin all|<id>...] [--skill <a,b>] [-g] [--yes] [--as-plugin]
aip uninstall [--provider ...] [--plugin ...] [--skill <a,b>] [-g] [--yes]   # alias: remove
aip build     --provider all|<p>...   # alias flag: --target
aip check     [-g]
aip update    [-g]        # git pull + rebuild + reinstall tracked installs
aip pack                  # bundle Cowork skills -> build/cowork/<skill>.zip
aip list                  # discovered adapters + plugins
aip permissions sync|status [--dry-run]   # bring .claude/settings.json permissions up to the standard policy, keeping your own rules and keys (current project; -g is rejected)
aip permissions env on|off --scope <dir> [--dry-run] [--yes]   # set allowEnvFiles for a directory tree: writes scopes[<dir>] in the global file <home>/.claude/aip-gate.json
aip permissions help      # how to configure permissions, with examples (also: aip mode help, aip help permissions)
aip mode      guarded|confined|open|status   # permission mode of the current project (-g is rejected; old names ask/full still accepted); see Hooks > Permission modes
aip mode      guarded|confined|open|unset|status --scope <dir> [--dry-run] [--yes]   # set, remove or show the mode of a directory tree: scopes[<dir>] in the global file; see docs/aip-gate.md
aip mode      scopes      # list the scopes in the global file (read-only)
aip autonomy  high|safe|status  # how often plan-execution asks (project scope only); see Hooks > Autonomy
aip stats     [--session <path>] [--json] [--usage [--since <days|yyyy-mm-dd>]]   # context size, or token + cost per model, from the transcript
aip statusline [--soft <n>] [--hard <n>] [--no-color]   # one status line from Claude Code JSON on stdin; see below
aip handoff   [--request <slug>] [--print] [--force]   # draft handoff.md for the newest unfinished request, from its ledger and git; see below
aip status [<request>] [--json | --html [--watch]] [--part <nn>]   # read-only progress of a request split into parts; see below
aip status --requests [--json]   # read-only list of open requests in docs/requests/ with their status token; see below
aip status --review [--json | --html]   # read-only overview in four tabs (needs attention, open, spec changes in 30 days, done), plus a fifth "Lỗi của aip" tab when `evolution/clusters.md` exists; see below
```

- **Scope**: `project` (default, cwd) or `global` (`-g`, home dir). `--scope <dir>` (an absolute directory) is not an alias of `-g`: it is a directory key in the global gate file and only `aip mode … --scope <dir>` and `aip permissions env on|off --scope <dir>` accept it; any other command exits 2.
- **`--plugin <id>...`** selects whole plugins (all of their skills); **`--skill <a,b>`**
  selects individual skills as `plugin/skill` (e.g. `backend/backend-init`) — a bare
  skill name resolves when it is unambiguous. `--plugin` and `--skill` union together.
  `core/principles` is always installed (forced); `core/git-workflow` is selectable
  (default-on with a whole plugin, narrow it out with an explicit `--skill core/...`).
- **Install** is symlink-first (junctions on Windows) with a copy fallback, and is
  additive — installing another plugin or skill unions with what is already there. It
  does not write the baseline block into any instruction file; `aip init` owns that block.
- **`--as-plugin`** (Claude only) installs via the `claude` CLI as a real plugin
  (marketplace + namespaced `<id>:<skill>`) instead of flat `.claude/skills/`;
  requires `claude` on PATH. It installs the whole plugin of each selected skill
  (skills cannot be split in plugin-mode) and warns when a `--skill` narrows this.
- **Wizard** selection is skill-granular: skills are grouped by plugin (toggling the
  plugin header cascades to all of its children), so you can pick whole plugins or
  individual skills in one list; `core/principles` stays locked-on.
- **`--all`** makes the wizard list every skill in the source tree — drafts (e.g. the `data-oltp-*` / `data-olap-*` skills, marked
  `(draft)`) and all workflows — instead of only what `plugins/_published.json` offers. It does not
  switch off the wizard; non-interactive `aip install --plugin all` already installs everything.
- **Uninstall** (alias `remove`) removes only tracked paths (never link targets),
  and prunes emptied directories. Global uninstall also removes the legacy baseline block that older aip versions wrote to `~/.claude/CLAUDE.md` or `~/.codex/AGENTS.md`, for the files listed in `managed[]` of the removed entries (a symlink is skipped with a warning); project scope never edits instruction files.
- **`aip check`** (read-only, exit 0) warns when `~/.claude/CLAUDE.md` or `~/.codex/AGENTS.md` still holds a baseline block (loaded into every project, duplicating the `AGENTS.md` that `aip init` writes; run `aip update -g`, which removes it only while the global manifest still lists that file in `managed[]`, otherwise delete the region between the AI-ENGINEERING markers by hand), when the project's `AGENTS.md` block differs from the template or `CLAUDE.md` still holds a valid block (run `aip init`, also when `AGENTS.md` is missing or has no markers; symlinked files are skipped like `aip init` does), when `CLAUDE.md` lacks `@AGENTS.md` (only while `AGENTS.md` holds a valid block), and on broken markers.
- **`aip stats`** reads the Claude Code transcripts of the current project. Without flags it prints a table of the top 10 sessions sorted by peak context (turns, first, peak, last); `--session <path>` prints the full breakdown of one session; `--json` prints raw JSON. `--usage [--since <days|yyyy-mm-dd>]` (default 7 days, filtered by each line's timestamp) aggregates tokens and money per model, main session vs subagents, plus cache signals (model switches, idle gaps over 60 minutes before a large cache write, cache writes above 50% of context). Money comes from the `cost-state` records that Claude Code writes: it covers the whole session including subagents, is not split by the `--since` window, and can differ from invoices. aip has no price table (no price list of its own) and does not predict plan limits; a session without `cost-state` shows `—` for money. [Unverified] It relies on the layout `~/.claude/projects/<slug>/*.jsonl` and on the meaning of `cost-state`, both internal to Claude Code and not a public contract. The text output has an Agent × model table (top 10 rows by tokens), splits Anthropic money from non-Anthropic models (no known price, not added to the total) and prints a "Lượt đầu" line (median and max first-turn context per session); the full `byAgentModel` array is in `--json`. `--since yyyy-mm-dd` means 00:00 UTC of that day. Each `message.id` is counted once across the whole project, including fork/resume copies; a session that lost such turns is marked in the table (money from `cost-state` is not reduced). It only reads, never prints conversation content, and writes nothing.
- **`aip handoff`** writes a draft `.aip/runs/<request>/handoff.md` for the newest unfinished request (or `--request <slug>`) from the ledger tail, `git` and the request paths only; it never reads the conversation, so it lists events (done tasks, the open task, branch, HEAD, waiting questions) and not the decisions that live in the session. `--print` prints to stdout without writing, `--force` overwrites an existing `handoff.md` (otherwise exit 1), no unfinished request prints the draft with a warning. The `Stop` and `PostToolUse` hooks write the same draft once when the context reaches `handoffAutoTokens` (default 250,000, keys `handoffAuto`/`handoffAutoTokens` in `aip-gate.json`, see `docs/aip-gate.md`); the draft is picked up by `session-start` in the next session. The threshold comes from a simulation on one user's transcripts [Inference], not a measured saving. For a session without a ledger, `/autocompact` around 250K–300K is the cheaper alternative [Inference: simulation in `docs/requests/2026-12-17-token-diet/design.md`]; the setting is per model [Inference], so one value does not carry over to another model.
- **`aip statusline`** reads the JSON Claude Code sends to a `statusLine` command and prints one line: model, context % (a warning from `--soft`, default 40, and an urgent one from `--hard`, default 60, the baseline's session-rotation thresholds), how many minutes the prompt cache stays warm, session cost and the 5-hour rate limit. It only uses fields Claude Code already sends and never reads the transcript. Add it to `settings.json` yourself: `{"statusLine":{"type":"command","command":"aip statusline","refreshInterval":60}}` (`refreshInterval` keeps the cache countdown moving while the session is idle). Colors follow `NO_COLOR` or `--no-color`. [Unverified] not yet observed inside a live Claude Code session; the 40/60 thresholds are the baseline's untested heuristics.
- **`aip status`** shows the progress of a request (default: the request whose ledger in `.aip/runs/` is unfinished and was written last): header, gates G1 → G2 → G3 → push, "Cần bạn xử lý" (blocked or silent parts), totals, the part table, dependency edges labelled from `**Interfaces:**`, task detail and the event timeline. Part state, in priority order: blocked (latest `Blocked:` with no `Unblocked:`/`complete` after it), merged, done awaiting merge, waiting for a dependency, silent too long (no ledger line or commit for `statusStaleMinutes` from `.claude/aip-gate.json`, default 30), active, not started. `--json` prints the model, `--html` writes a self-contained `.aip/runs/<request>/status.html`, `--watch` rewrites it every 10 seconds, `--part <nn>` prints one part's detail. It reads design, plans, ledgers, `events.jsonl` and `git log` of the part branches; it writes only `status.html`. `--requests [--json]` lists the requests under `docs/requests/` that are not `merged` or `abandoned`, with the status token from `design.md` (`không rõ` in the text output and `status: null` in `--json` when missing or unrecognised) and a `nghi đã merge` hint (`suspectMerged: true` in `--json`) when `feature/<slug>` is a strict ancestor of HEAD (not when it points at HEAD itself); it writes nothing.
  `--review [--json | --html]` gives an overview across requests in four tabs: needs attention, still open, spec changes in the last 30 days, and done, plus a fifth tab "Lỗi của aip" (aip error clusters) only when `evolution/clusters.md` exists. Plain text prints the count per tab and the needs-attention items; `--json` prints the model; `--html` writes `.aip/review.html` (plus `.aip/.gitignore` when it is missing) and prints its path. Nothing beyond those files is written. It cannot be combined with a request name, `--part` or `--watch` (exit 2).
- Providers installed by default: `claude`, `cursor`, `codex`. `antigravity` builds
  but installs only when named explicitly (`--provider antigravity`).

`aip build` keeps draft skills out of the Claude marketplace: they are written to `build/claude/drafts/<plugin>/…`, still installable with `--plugin`/`--skill` (skills mode only — `--as-plugin` installs the marketplace plugin, which has no draft skills). Pass `--include-draft` (`node cli/build.mjs --include-draft`) to build them into the plugin tree as before.

State for every install lives in `<scope-root>/.ai-engineering/manifest.json`.

## Distribution

Two ways to get the Claude content into a project:

- **Plugin-mode — the standard Claude path.** `aip install --provider claude --as-plugin` (or add the marketplace yourself) installs real plugins, namespaced `<id>:<skill>`. Only plugin-mode carries the core **hooks** (`${CLAUDE_PLUGIN_ROOT}` exists only for installed plugins). The marketplace points at a fixed copy, `~/.ai-engineering/marketplace/claude`, never at the repo's `build/`: Claude Code loads hooks and skills straight from a directory marketplace, so a rebuild there would break every open session. `aip install --as-plugin` and `aip update` rebuild the copy from the committed `master` (not the checked-out branch; `AIP_SNAPSHOT_REF` picks another ref) and move an older registration on `build/claude` over to it. The copy changes only when you run `aip update -g` after merging.
- **Skills-mode** — flat `.claude/skills/`. Use it to pick individual skills, or to bundle skills for Cowork (`aip pack`). It installs **no hooks**.

Developing aip on a machine that also uses it: build and test in a git worktree, not in the main checkout. `node cli/build.mjs` (and so `npm test`) refuses to delete an output dir that a Claude `directory` marketplace still points at; set `AIP_ALLOW_INSTALLED_BUILD=1` only if you mean it.

Do not install the same plugin in both modes: every skill would appear twice. `aip install` in skills-mode now warns when `claude plugin list` shows a selected plugin already installed from this marketplace (the check is skipped when `AIE_INSTALL_ROOT` is set, and silently when `claude` is not on PATH).

Subagent model safety net: plugin agents already declare `model: sonnet`. For subagents outside the plugin, set `{"env": {"CLAUDE_CODE_SUBAGENT_MODEL": "sonnet"}}` in `~/.claude/settings.json`. Subagent model precedence ([sub-agents](https://code.claude.com/docs/en/sub-agents)): call-time parameter → frontmatter `model` → `CLAUDE_CODE_SUBAGENT_MODEL` → main-session model. `aip` never writes your user settings.

Publishing the marketplace from a git branch (maintainer; needs git >= 2.42 for `git worktree add --orphan`):

```bash
node cli/dist.mjs --dry-run   # build, then print the file list and commit message only
node cli/dist.mjs             # build, then commit build/claude (minus drafts/) to the LOCAL branch `dist`
git push origin dist          # your decision — the script never pushes
```

Users then add it with `claude plugin marketplace add <owner>/<repo>@dist`. [Unverified] Installing the marketplace from a branch ref has not been tried end to end yet; check it once after the first push.

## Hooks

The `core` plugin ships five Claude Code hooks (`core/hooks/`; zero-dependency Node): three `PreToolUse` guards (`guard-bash` and `guard-files`: H1–H5 below; `guard-mcp`, below), a `Stop`/`SubagentStop` verification gate (`gate-stop`, below) and a `SessionStart` hook (`session-start`, below). **They exist only in plugin-mode installs** — skills-mode (flat `.claude/skills/`) installs none, because `${CLAUDE_PLUGIN_ROOT}` only exists for installed plugins. A managed `allowManagedHooksOnly` setting disables plugin hooks that are not force-enabled by the administrator.

| Rule | Tool | Decision | Covers |
| --- | --- | --- | --- |
| H1 | Bash, PowerShell | ask | `git push` to `main`/`master`/`dev`/`develop`, and `--force`/`--delete`/`--mirror`/`--all`/`--prune` pushes (compound commands, `git -C`, a preceding `cd`/`chdir`/`pushd`/`Push-Location`/`Set-Location`/`sl` target (a `--` is skipped), quoted refs, flag clusters). A `cd` target containing `$`, `~`, a backtick, `-` or nothing, a `popd`/`Pop-Location`, or any command after `||` / `|` that follows a `cd` cannot be resolved: a push with no refspec / `HEAD` / `@` asks |
| H2 | Bash, PowerShell | deny | `git commit -m` with non-ASCII text — use `git commit -F <file>` (see the `git-workflow` skill) |
| H3 | Read, Edit, Write, MultiEdit, NotebookEdit, Grep | deny | secret files: `.env*`, `*.env`, `.envrc`, `*.pem`/`*.jks`/`*.keystore`/`*.p12`/`*.pfx`/`*.key`/`*.ppk`/`*.p8`, private keys `id_rsa`/`id_dsa`/`id_ecdsa`/`id_ed25519` (also `_sk` and any non-`.pub` suffix), and `credentials`/`credentials.json`/`credentials.yml`/`credentials.yaml` only (symlinks and NTFS streams are resolved; [Unverified] 8.3 short names). `.env.example`/`.env.sample`/`.env.template` and `*.pub` are allowed |
| H3 | Bash, PowerShell | ask | a command that names a secret file, unless it cannot print the file (`echo`, `printf`, `ls`, `dir`, `git ls-files`, `git check-ignore`, `git log` with only name/stat/format flags) or the name is only a search pattern (below) |
| SS | SessionStart | context | `startup`/`clear`/`compact`: injects a short skill-first rule (skill `using-aip`), the newest usable `handoff.md` and the tail of the newest unfinished plan ledger; `resume`/`fork` of a cold session: one-line cost warning (see `session-start` below) |
| H5 | Edit, Write, MultiEdit, NotebookEdit | deny | an agent with `writeScope` writing outside its scope (anchored to the git root of the target file, not of the session cwd): `engineering-spec-analyst`, `backend-test-writer`, `frontend-test-writer`, `frontend-e2e-test-writer`. The main session and other agents are not locked |

The scripts fail open: an internal error (empty stdin, broken JSON, missing fields) exits 0 with no decision. When `guard-bash` cannot parse a command reliably it falls toward `ask` (`guard-files` does not). There is no H4: the ops agents have no Bash tool. `guard-bash` also warns, without blocking, about a top-level `&&` in a Bash command; the warning reaches the model as `additionalContext` [Unverified: not yet checked in a live session], and `{"bashChainWarn": false}` in `aip-gate.json` turns it off.

**What the prompt says.** Every `ask` from `guard-bash` and `guard-files` is one short sentence that says what the command is doing and names the matched token when there is one (the protected branch, the secret file name, the path), for example ``Đẩy code lên nhánh bảo vệ `master`.``; the prompts for `confined`/`open` without bypass, an unclosed quote, a force push (or a remote branch delete) and a push to an unknown branch carry no token in that sentence (a token only appears in the `Lệnh gồm` line when the command has one); the "write to the permission config file" sentence of `guard-bash` names a fixed file (`.claude/aip-gate.json` or `settings.json`), not the matched file name. The wording the hook writes carries no advice, no reason for asking and no "allow or deny" wording (text from the agent, such as paths and file names, can contain any word); the `confined`/`open`-without-bypass prompt adds a second sentence `Đổi: aip mode guarded`, which is how to change the mode, not advice. `guard-bash` adds a last line `Lệnh gồm: …` built from the parsed command (command names, `git <subcommand>`, redirect targets; at most 3 steps, then "… và N bước khác"; each path in a step keeps its last 40 characters, so the leading `$X` or `~` of a long unclear path can be cut off [Unverified: host UI behavior, not checked]; commands inside `bash -c` included, a note when a quote is left open). A long command can therefore leave the step that triggered the question out of that list; the sentence still names it, and the popup shows the raw command [Unverified: host UI behavior, not checked]. For a path it says "ghi vào" (writes to) when the path is written, also when it is both read and written (an unknown flag of `Copy-Item`), "xoá" or "xoá hoặc ghi" (deletes, deletes or writes) when it is deleted, and "đọc" (reads) only when it is read alone; it never counts files, because `git commit -m` names none. Text that comes from the agent (paths, command names) is shown without line breaks, control characters or backticks and cut: the main sentence keeps the last 120 characters, each step in `Lệnh gồm` keeps the last 40. `deny` texts are written for the agent and keep hints such as `fullRoots`.

**Hook config writes.** `guard-bash` asks about `.claude/aip-gate.json` and `.claude/settings*.json` only when the file is the **write target**: a redirect, the destination of `cp`, an argument of `rm`/`mv`/`tee`/`Set-Content`/`Out-File`, or `sed -i`/`perl -i`; also inside `bash -c`, `cmd /c`, `xargs`, `find -exec`, blocks (`{ }`, `if`/`for`) and wrappers (`time`, `doas`, `ionice`, `stdbuf`, `busybox`). Naming the file in a commit message or reading it does not ask. A `cp`, `mv`, `copy`, `move`, `Copy-Item`, `cpi`, `Move-Item` or `mi` whose destination is the `.claude` folder (`.claude` or `.claude/`, case-insensitive; also the value of `-t`, `--target-directory` or `-Destination`) asks when one argument is named `settings*.json` or `aip-gate.json` (basename; a `-Name:` prefix and comma lists are split): `cp settings.json .claude/`, `cp -t .claude settings.json`, `mv settings.json .claude`, `Copy-Item -Path settings.json -Destination .claude`, `cpi settings.json .claude`; `Copy-Item -Dest .claude\settings.json x` asks too (an unknown flag makes every positional argument need both `read` and `write`, so the config file counts as a write target; for the same reason, reading the config file with `Copy-Item` plus an abbreviated switch (`-Rec`, `-r`) or abbreviated common parameter (`-ea 0`) asks needlessly in every mode when the config file is a positional argument; `-Rec -Path .claude/settings.json -Destination out` does not ask). Only the write side counts, plus the source of `mv`/`move`/`Move-Item` (it is deleted): the config file as the read-only source of `cp`/`copy`/`Copy-Item` (`cp .claude/settings.json out/x`, `Copy-Item -Path .claude/settings.json -Destination out`) does not ask; the source of `mv`/`move`/`Move-Item` is deleted, so it still asks. `$( )` and backticks inside double quotes are read as nested commands. A write whose target is a variable (`> $F`, `cp x $F`, `sed -i … $F`) or that is done by `awk`/`python`/`node`/`perl`/`ruby`/`php`/`lua` asks when the same command also names the config file. Not detected (heuristic): `find .claude -name settings.json -exec rm {} \;` (the file name is split from its folder), `Start-Process`, nesting deeper than 6 levels, a target built from a variable or a glob (`D=.claude; echo x > $D/settings.json`, `.claude/*.json`), `cd .claude && cp x settings.json`, and writers outside the list such as `dd of=`, `install`, `ln -sf`, `curl -o`, `rsync`, `xcopy`, `robocopy`, `git checkout --`, and a glob or brace in the file name (`cp set*.json .claude/`, `cp {settings,x}.json .claude/`, `echo x > .claude/{settings,x}.json`, `rm .claude/{settings,x}.json`; braces were never expanded for this rule, which predates the brace request). Command substitutions nested more than 4 levels deep, or more than 200 of them, ask when the command names the config file.

**Secret search patterns.** The secret check drops the pattern of `grep`/`egrep`/`fgrep`/`rg`/`ag`/`ack` only when every flag before `--` is a known boolean flag (or a separate `-e`/`--regexp`); one unknown flag (`-f`, `--glob`, `-efoo`, `ag -G`) keeps every argument in the scan, and a `-e`/`--regexp` anywhere means no positional argument is dropped (they are files), because the first positional may then be the secret file. The value of `--grep`/`--testNamePattern`/`--filter` is dropped only for `npm`, `npx`, `pnpm`, `yarn`, `jest`, `vitest`, `mocha`, `pytest`, `git`, `mvn` and `gradle`. A `git log` with `-c`/`--config-env` before the subcommand is not metadata. [Inference] These exemptions only remove prompts for commands that cannot print a secret file; `npx tool --filter .env` is still exempt.

**Per-project switch `allowEnvFiles`.** With `{"allowEnvFiles": true}` in `<git-root>/.claude/aip-gate.json`, H3 no longer asks or denies for env files (`.env*`, `*.env`, `.envrc`) in that project; key files and `credentials*` stay blocked, also when a command names them next to an env file, and H1/H2/H5 are unchanged. The file is read from the worktree root first, then from the main repository root, so a worktree created before the file was committed follows the project. The switch counts only from a file that git does not track, or from the global file (a top-level key or a `scopes` entry; [docs/aip-gate.md](docs/aip-gate.md#global-file-and-scopes)); a committed project file, or one git cannot classify, is ignored and the default applies. `guard-files` reads the switch from the repository that holds the target file (not the session cwd); `guard-bash` reads it from the session cwd. Missing file, invalid JSON or any value other than `true` keeps the default. The baseline rule about secret files still applies to the agent; the switch only removes the hook prompt.

**MCP gate (`guard-mcp`).** A `PreToolUse` hook with matcher `mcp__.*`; it reads two arrays of strings, `mcpAllow` and `mcpDeny`, from the effective gate config: `<git-root>/.claude/aip-gate.json` merged with the global file and its `scopes` (`mcpDeny` is the union of the layers, `mcpAllow` the intersection; see [docs/aip-gate.md](docs/aip-gate.md#global-file-and-scopes)). A server is named `<server>` or `plugin:<plugin>:<server>`; the tool `mcp__<server>__<tool>` maps to the first form and `mcp__plugin_<plugin>_<server>__<tool>` to the second. A server listed in `mcpDeny` is denied; when `mcpAllow` is non-empty, a server outside it is denied; `mcpDeny` wins over `mcpAllow`. Entries are trimmed and compared case-sensitively; a list that is not an array of strings is ignored (treated as absent), and an array whose entries are all invalid or empty counts as absent. Without the keys, with a wrong type, or on any internal error nothing changes (fail-open, exit 0, no output). The project layer comes from the repository of the session cwd. Example: `{"mcpAllow": ["github", "plugin:acme:docs"], "mcpDeny": ["shell"]}`. [Unverified] A hook `deny` holds in every permission mode and the plugin MCP tool name form comes from a secondary summary of the Claude Code docs; check [hooks](https://code.claude.com/docs/en/hooks) before relying on it. This is a name-based gate with residual risk: a project `.mcp.json` server can reuse an allowed name, and `aip-gate.json` is repository content that a pull request can edit; for CI prefer `--bare` or `--strict-mcp-config`. A plugin name must not contain `_` (the parser splits at the first `_` after `plugin_`; such a server fails closed under `mcpAllow`), and a plain server literally named `plugin_acme_docs` is classified as `plugin:acme:docs`. [Unverified] Connector tools appear as `mcp__claude_ai_<server>__<tool>`, so the gate name would be `claude_ai_<server>`; confirm in the [hooks](https://code.claude.com/docs/en/hooks) docs. When `aip-gate.json` cannot be read the gate does not allow silently: a file that exists but is invalid (JSON error or not an object, in the worktree, in the main repository or the global file `<home>/.claude/aip-gate.json`) makes every MCP tool `ask`, naming the file; when git fails but a `.git` exists above, the file that can be read still applies (`mcpAllow`/`mcpDeny` only tighten). Outside a git repository nothing changes.

**Permission policy.** `core/permissions/policy.json` holds the standard rule groups (version 2): `secrets` (`deny`), `git_push`, `network`, `production_deploy` (`ask`) and `allow`, which lists 8 specific read-only commands (`Bash(ls *)`, `cat`, `pwd`, `head`, `tail`, `grep`, `wc`, `git status`). `checkPolicy` (contract test) validates only the source policy, not a user's `.claude/settings.json`. `aip init --full` writes `.claude/settings.json` with `permissions.deny`, `permissions.ask` and `permissions.allow`, built from it **only when the file does not exist**; init never edits an existing one (the existing file is left untouched and `aip init` prints a warning that names `core/permissions/policy.json` and `aip permissions sync`), and nothing is written at global scope. The default policy declares none of the native keys `additionalDirectories`, `blockWritesOutsideWorkingDirectories`, `blockReadsOutsideWorkingDirectories` and `sandbox` ([Unverified] they were not trialled with Claude Code; the code still accepts them when a policy declares them), and aip does not set `defaultMode`, `denyInsteadOfPrompting` or `disableBypassPermissionsMode`. To bring an existing file up to the policy, run `aip permissions sync [--dry-run]` (project scope only): it adds the missing rules, removes a policy rule that sits in a looser array than the policy says, keeps every rule and key you wrote (including a policy rule you moved to a stricter array), and prints the diff; `aip permissions status` only reads and reports what is missing or extra. Details: [docs/aip-gate.md](docs/aip-gate.md#permission-policy-and-aip-permissions). It is Claude-only: Cursor, Codex and Antigravity get no permission file yet because their permission and MCP formats are unverified or reported unreliable (for example Cursor `Mcp(...)` rules reported as not matching, an Antigravity allow list reported as ignored). Codex keeps getting `sandbox_mode` from the agent `mode`. The `secrets` rules are `Read(.env)`, `Read(.env.local)`, `Read(.env.production)` and `Read(.env.development)`; per the [permissions docs](https://code.claude.com/docs/en/permissions) a bare filename follows gitignore semantics and matches at any depth, so nested files such as `apps/api/.env` are covered. Other variants (for example `.env.staging`, `.envrc`) are not covered, and `.env.example`, `.env.sample` and `.env.template` stay readable, as in hook H3. Read rules are best-effort for built-in file tools, not for `cat` in Bash. When `.claude/aip-gate.json` has `allowEnvFiles: true` at init time (strictly `true`, from a file git does not track; a string, `false` or a missing file do not count, and broken JSON stops `aip init --full` with an error before anything is written), `aip init --full` leaves the `secrets` (`.env`) rules out of the generated file. The flag is checked only once, at generation time; if you flip it later, edit `.claude/settings.json` by hand, because the `secrets` rules deny reading `.env` independently of the hook. The `ask` rules are a second layer behind `guard-bash`: [Inference] `Bash(git push *)` does not match `git -C . push …`, which H1 still catches.

**Stop gate (`gate-stop`).** Registered for `Stop` and `SubagentStop`. It blocks **once** when the current turn edited code files (Edit/Write/MultiEdit/NotebookEdit; docs-only edits such as `.md`/`.mdx`/`.txt`/`.rst`/`.adoc`, any file under `docs/contracts/` directly below the session cwd, and any file outside both the session cwd and the git root, such as a scratch script in a temp folder, do not count) but ran no test/lint/typecheck/build command after the last edit. It does not judge whether the result is green or red, only whether a check ran; when `stop_hook_active` is set it lets the agent stop, so the agent can stop after explaining why it skipped the check. Disable it with `AIP_STOP_GATE=off` or `<git-root>/.claude/aip-gate.json` `{"stopGate": false}`; the JSON switch counts only from a file that git does not track, or from the global file (a top-level key or a `scopes` entry). Only Bash/PowerShell commands count as a check. Extra command patterns go in `testCommands` (regexes; counted only from a file that git does not track); each is matched per command segment (split on `&&`, `||`, `;`, `|` and newlines) after leading `VAR=x`, `time`, `env` and `timeout <n>` are stripped; for `SubagentStop` the whole subagent transcript is checked, not just the last turn; `exemptAgents` (also only from an untracked file) replaces the default `["data-migration-writer"]` and is matched against the `SubagentStop` `agent_type` with any `<plugin>:` prefix stripped. It fails open like the other scripts. [Unverified] It reads Claude Code's internal transcript JSONL, which is not a documented contract and may change.

```json
{
  "stopGate": true,
  "testCommands": ["^make test\\b"],
  "exemptAgents": ["data-migration-writer"]
}
```

**Session start (`session-start`).** Registered for `SessionStart`; on by default. It has two modes. (1) `source` = `startup`, `clear` or `compact`: it first injects a skill-first rule of at most 1,200 characters that points at the `using-aip` skill (counted against the budget below), then the content of a handoff file as additional context, prefixed with its relative path and capped at 9,000 characters (Claude Code limits hook context to 10,000). The file is looked up in this order: `handoffPath` from the config (resolved against the session cwd; only a `.md` file inside the session cwd is accepted, also after following symlinks, anything else is ignored), the most recently modified `.aip/runs/*/handoff.md` (main repo root and worktree root), `docs/requests/*/handoff.md`, then `.claude/handoff.md`. A file older than `handoffMaxAgeHours` (default 24), or one that is empty or still the unfilled template, is ignored. In the same mode it also injects the tail of the most recently modified `.aip/runs/*/*/progress.md` (the plan ledger, read from the main repo root and the worktree root; a legacy `docs/requests/*/.sdd/progress.md` counts only for a request with no `.aip` run) that has no `Plan: complete` or `Part: complete` line and is not older than `handoffMaxAgeHours`, at most 2,000 characters; the ledger and the handoff share the 9,000-character budget (the ledger is counted first, the handoff gets the rest). (2) `source` = `resume` or `fork` when the prompt cache is likely expired: it adds one line with the uncached token count and estimated cost when Claude Code supplies them, and points at the handoff file if a usable one exists. Turn it off with `{"handoffInject": false}` (mode 1) and/or `{"resumeWarn": false}` (mode 2), `{"ledgerInject": false}` to skip the ledger, and `{"bootstrapInject": false}` to skip the skill-first rule, in `<git-root>/.claude/aip-gate.json`. It fails open like the other scripts.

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

**Compaction window (`autoCompactWindow`).** Auto-compaction triggers at a token threshold that Claude Code picks per model. [Unverified] Per [model-config](https://code.claude.com/docs/en/model-config.md#default-auto-compact-thresholds), native 1M models default to `auto`, a 400K window that compacts near 367K tokens; Sonnet 4.6 and Opus 4.6 without extended context compact at 200K; `/autocompact 1M` raises a model to the full 1M (about 967K). Anthropic can change `auto` for newer models, so run `/autocompact` after switching model. Lowering the window caps the size of every request, but compaction then runs more often and each compaction loses detail from the earlier conversation. Changing the default is your trade-off to make. There are four ways to set it:

- `/autocompact <100k–1M>` in a session (saved per model under `modelSettings`);
- `autoCompactWindow` in your Claude Code settings (every model; a window saved per model wins);
- the `--autocompact` flag;
- the `CLAUDE_CODE_AUTO_COMPACT_WINDOW` environment variable, which has the highest priority (`k`/`M` suffixes are accepted from Claude Code v2.1.304 [Unverified]).

**aip does not write your settings.** This is your configuration (the compaction setting values, not the `.claude/settings.json` permissions file that `aip init --full` creates when missing); `aip` neither sets nor changes it. [Unverified] Statusline: per the [statusline docs](https://code.claude.com/docs/en/statusline.md), from Claude Code v2.1.336 `used_percentage` is measured against the auto-compact window, so the 40%/60% handoff thresholds of `aip statusline` are reached before compaction runs. Before v2.1.336 it was measured against the full context window, and on a 1M model those thresholds (400K/600K) sit past the compaction point near 367K.

**Agents in CI.** A minimal recipe for `claude -p` (see skill `using-aip`, `references/agents-in-ci.md`); facts about Claude Code below are [Unverified] summaries of [headless](https://code.claude.com/docs/en/headless) and [permissions](https://code.claude.com/docs/en/permissions):

```bash
claude -p "Review the diff and report findings" \
  --permission-mode dontAsk \
  --allowedTools "Read" "Grep" "Bash(git diff *)" \
  --max-turns 20 --max-budget-usd 2 \
  --bare
```

- `--permission-mode dontAsk` turns every non-allowed action into a denial instead of a prompt nobody can answer; list what is allowed explicitly with `--allowedTools`; cap the run with `--max-turns` and `--max-budget-usd`.
- To run aip skills (workflows, `plan-execution`) headless, also allow the skill scripts, e.g. `--allowedTools "Bash(node *scripts/*.mjs *)" "Bash(git *)"` [Unverified: rule syntax per the permissions doc]. The skills call scripts as `node <skill dir>/scripts/<script>.mjs …` from the project root, with no `cd … &&` prefix and no PowerShell wrapper; a model that adds either one no longer matches a narrow `Bash(node …)` rule and is denied under `dontAsk` (seen in the 2026-11-02 E2E run).
- Use `--bare` when plugins and hooks are not needed. Without it, `-p` loads the project's hooks and `.mcp.json` without a trust prompt, so an untrusted pull request can bring its own hooks and MCP servers.
- Pin third-party actions to a full commit SHA, give the job read-only tokens, and run any workflow that can push in a protected environment with required reviewers.
- aip adds no workflow file to `templates/init`. A read-only pull request review example is described in [Run reviews in CI](#run-reviews-in-ci).

**Parallel agents.** A convention for running several agents at once, one worktree each (see skill `git-worktree`, `references/parallel-agents.md`). aip does not run agents: it ships the convention and one check script; Claude Code creates the worktrees. Only an agent's `writeScope` plus the `guard-files` hook enforce write scope; the rest is soft guidance, and Bash can still write elsewhere.

1. Split the request into independent parts (`## Bảng part` in `design.md`, one `parts/<nn>-<part-slug>/plan.md` each). Give the parts that run together the same label in the `Song song` column; each task lists its `**Files:**`. Parallelism is only between parts, never inside a part. Check the split with `node core/skills/artifact-templates/scripts/check-partition.mjs <request-dir>` (warnings P1 overlapping files, P2 forbidden shared files, P4 an interface consumed from a part of the same group, P5 a `Consumes`/`Produces` with no backticked name that P4 cannot check; P3 a task-level `**Song song:**`, which is removed; `--strict` exits 1).
2. From the integration branch `feature/<slug>`, create one worktree per part, at most 3 at once: `claude --worktree <slug>-p<nn>` gives branch `worktree-<slug>-p<nn>` in `.claude/worktrees/<slug>-p<nn>/`. By default Claude Code cuts it from the default branch; set `worktree.baseRef` to `"head"` in the Claude Code settings (`{"worktree": {"baseRef": "head"}}`; which settings file is [Unverified], the docs only say "settings") (or create it with `git worktree add`) so it starts at the integration branch tip. Add `.claude/worktrees/` to `.gitignore`.
3. Hand each agent its part and file set. Parts never touch shared files (version bump, `versions.mjs --lock`, living spec, README); only the main session does, after each part merge.
4. In the integration branch merge each part branch with `git merge --no-ff worktree-<slug>-p<nn>`, in part order. After each merge, first do the shared-file step (version bump, lock), then run the full suites of the touched components and their dependents; on red, stop the group and fix on the integration branch. A conflict outside the declared file sets is a split error: stop and report. A human reviews the whole integration branch; there are no per-part PRs.
5. Clean up with `git worktree remove <path>` only for merged, clean worktrees. Never `rm -rf` a worktree holding a junction from Git Bash on Windows; use Node `fs.rmSync` if you must delete by hand. A `claude -p` session does not clean up its worktree.

| Status | Claim (source) |
| --- | --- |
| [Verified] | `claude --worktree <name>` creates `.claude/worktrees/<name>/` on branch `worktree-<name>`; the base is the default branch unless `worktree.baseRef` is `"head"`; a clean unnamed session removes its worktree on exit, a named one prompts first; `claude -p` never cleans up ([worktrees](https://code.claude.com/docs/en/worktrees)). |
| [Verified] | Subagents with `isolation: worktree` use `.claude/worktrees/` and are removed when they make no changes; commands aimed at the main checkout are blocked; `${CLAUDE_PROJECT_DIR}` stays at the main checkout while hook input `cwd` is the worktree; gitignored files such as `.env` are absent unless listed in `.worktreeinclude` ([worktrees](https://code.claude.com/docs/en/worktrees)). |
| [Unverified: secondary summary of the official page, not re-read] | `WorktreeCreate`/`WorktreeRemove` hooks exist; PreToolUse hooks run inside subagents ([hooks](https://code.claude.com/docs/en/hooks)). |
| [Unverified: secondary summary of the official page, not re-read] | At most 20 concurrent subagents by default ([sub-agents](https://code.claude.com/docs/en/sub-agents)); agent teams are experimental, off by default, recommended at 3-5 teammates and cost noticeably more ([agent-teams](https://code.claude.com/docs/en/agent-teams), [costs](https://code.claude.com/docs/en/costs)). |
| [Unverified] | `isolation: worktree` on a plugin-provided agent (the sub-agents page does not list `isolation` among ignored plugin fields, but does not say it works), and in headless/SDK runs. |
| [Unverified] | The branch name and path of a subagent worktree; the "one branch, one worktree" rule in Claude Code docs (it is git behavior, [Inference]); an official one-PR-per-agent recommendation. |
| [Inference] | The cap of 3 agents is a conservative heuristic, not an official limit. |

`.claude/aip-gate.json` is usually gitignored, so a worktree does not have it: the hooks read the worktree root first, then the main repository root, and `guard-files` anchors `writeScope` at the worktree root. Do not copy it with `.worktreeinclude`.

**Configuration reference.** Every key of `.claude/aip-gate.json`, its trust level and default, plus copy-ready JSON templates for `guarded`, minimal and unattended `confined`, and minimal `open`: [docs/aip-gate.md](docs/aip-gate.md).

**Permission modes (`aip mode`).** Each project has one of three modes. The mode is set in the project file, or by a `scopes` entry of the global file `<home>/.claude/aip-gate.json` for the folder that entry names; a top-level `mode` in the global file is ignored, and nothing is inherited from a parent directory unless a scope names it (see [docs/aip-gate.md](docs/aip-gate.md#global-file-and-scopes)). In a worktree the hooks read the worktree root first, then fall back to the main repository root. Each mode has one defining sentence, the same in `aip mode --help`, `aip mode status` and [docs/aip-gate.md](docs/aip-gate.md). While `confined` is in effect no hook asks: wherever the bullets below say a hook asks (a push to a protected branch, a secret path, a command over the segment cap, an internal error, a path that cannot be resolved, a read outside the fence, a write to a permission config file), `confined` denies and the reason says how to open it; asking stays in `guarded` and in sessions without bypass. One exception, in the file tools: a target file in a nested repo whose own `aip-gate.json` is `guarded` gets the `guarded` rules from `guard-files` (the stricter mode wins), so a write to a permission config file there still asks and secret files are denied; the cwd's root fence applies on top.
- `guarded` (default; a missing `mode` key means `guarded`; old name `ask`): Risky actions ask the user. Every guard above behaves as documented, and `.claude/settings.json` keeps the aip `deny`/`ask` rules. `git commit` while HEAD is `main`, `master`, `dev` or `develop` also asks (not during a merge, nor for a lone `git commit -F`/`-m`, without pipes or `$(…)`, including `git commit -F - <<'EOF'` with a quoted delimiter, whose staged files all sit in `docs/requests/`).
- `confined` (`aip mode confined` for the current project, which does not take `-g`; for a directory tree configure it with `aip mode confined --scope <dir>`; old name `full`): Never asks: work inside the fence passes, work outside it is denied. For a project you trust to run unattended. `aip mode guarded` removes the `mode` key (it writes `guarded` explicitly when a covering scope sets another mode and git does not track the project file) and `aip mode status` prints the current mode, its meaning and whether `settings.json` still holds aip rules. `aip mode confined` writes `"mode": "confined"` to `<git-root>/.claude/aip-gate.json` (other keys kept, BOM removed). It rewrites `.claude/settings.json` to `{"permissions":{"deny":[],"ask":[]}}` only when that file is one aip generated (compared as sets of rules, not bytes: the current policy or the exact version 1 form; a file missing some policy rules, or with a rule or key of yours, is hand-edited); otherwise it leaves it alone and lists the aip rules to remove yourself, because `deny`/`ask` rules still block under bypass [Unverified: secondary summary of the official page, not re-read].
- `open` (`aip mode open`, same scope rules; new, no old name): Never asks, no fence: only writes to permission config files, `writeScope` and `mcpDeny` still block. It drops everything `confined` drops plus the push gate, the root confinement, the `<tmpdir>/claude` block, the key-file and `credentials*` deny and the `start_session` without `model` deny; `fullKeep`, `fullRoots`, `fullReadRoots` and `fullPaths` have no effect. It denies (never asks) writes to `.claude/aip-gate.json` and `.claude/settings*.json`, writes to a plugin's `hooks/scope-lock.json` with the file tools only (a Bash write to it passes), and a permission-config command run by an agent (`aip mode <name>`, `aip mode unset`, `aip permissions sync`, `aip permissions env on|off`), because `mcpDeny` and `writeScope` are read from those files. `aip mode open` prints the risks and handles `settings.json` like `confined`; go back with `aip mode guarded`.
- Aliases: `"ask"` and `"full"` in the file, and `aip mode ask`/`aip mode full`, are aliases of `guarded` and `confined`; `aip mode` always writes the new names. Any other value (for example `bypass`, `Open`) behaves as `guarded`.
- `confined` and `open` are effective only when **all three** hold: `mode` is `"confined"` (or the alias `"full"`) or `"open"` in `aip-gate.json`, the hook input has `permission_mode: "bypassPermissions"`, **and** the file is not tracked by git (third condition, below). A missing field or any other value behaves as `guarded`. Start Claude with `--permission-mode bypassPermissions` or set it in your user settings: a project `settings.json` cannot turn bypass on [Unverified: secondary summary of the official page, not re-read], so aip cannot either. At session start the `session-start` hook adds one line `aip: mode hiệu lực = <mode> (nguồn <file>)` when the file asks for `confined` or `open`; it does not know whether the session is in bypass.
- When `confined` is effective: `guard-bash` drops H2 and H3 and keeps H1 (push to a protected branch, force push) as set by `fullKeep` (default `["push"]`, and a push it keeps is denied; `[]` opens it); `guard-files` drops H3 but keeps H5 (`writeScope` is the agent's role scope); `guard-mcp` drops `mcpAllow` but keeps `mcpDeny`. `gate-stop` is unchanged. While `confined` is effective no hook asks; `guard-mcp` with a broken `aip-gate.json`, and a session without bypass, fall back to `guarded`.
- Confinement to the roots (H6, heuristic): the roots are the project root (the worktree root and the main repository root in a worktree), the hook input `scratchpad_dir`, the absolute paths in `fullRoots` (default empty; all three permissions), and the Claude temp folder `<os.tmpdir()>/claude` (scratchpads; [Unverified] layout measured on Windows). Write tools outside the roots are denied; Read/Grep outside them are denied too. `guard-bash` denies a write, delete or move whose target lacks the permission it needs (see the next bullet), including `>`/`>>` redirects, and denies when the path cannot be parsed (`$X`, `~`, a bare `*`). A `sudo` (including its value options), `VAR=x`, `timeout`, `nohup`, `time`, `doas`, `ionice`, `stdbuf`, `busybox`, block keywords (`{`, `!`, `if`, `then`, `do`…), `nice` (`-n5`, `--10`, `--adjustment`), `env` (including `env -S "…"`), `command` or `exec` prefix is skipped; `bash -c`/`bash -lc`/`eval` carrying a write command is denied; chained redirects (`a>b>/tmp/x`) and `chmod -x` are checked; the push check also sees `git` behind a wrapper. Not detected: `env -iS` clusters, `bash -cx`, `xargs`, `find -delete`, `dd`, `sed -i`, `ln`, `git clean`, programs that write files themselves, and symlinks (not resolved). The command splitter is a two-pass parser, so a heredoc body or a `;` inside quotes can cause a false deny (safe direction). Writes to `.claude/aip-gate.json` and `.claude/settings*.json`, and a permission-config command run by an agent (`aip mode <name>`, `aip mode unset`, `aip permissions sync`, `aip permissions env on|off`), are denied in `confined` and `open` (ask in `guarded`); this is a token heuristic, so a script the agent writes still gets through. This is not a sandbox.
- Per-directory permissions (`fullPaths`, H6, heuristic; same `confined` condition as above): `"fullPaths": [{"path": "<absolute>", "allow": ["read", "write", "delete"]}]` grants each listed directory only the permissions in its `allow`. Example:
  ```json
  {"mode":"confined","fullPaths":[{"path":"E:/data","allow":["read"]},{"path":"E:/out","allow":["read","write"]},{"path":"E:/tmp","allow":["read","write","delete"]}]}
  ```
  - `allow` must be an array; `allow: []` is valid but grants nothing. The three permissions are independent: `write` does not imply `read`, and `delete` does not imply `write`. A path is allowed when the grant covering it has the permission the command needs. Entries union: a second entry with the same `path` adds rights and never removes one, and an entry cannot narrow a directory under `fullRoots` (which grants all three; `fullReadRoots` grants `read`). The project root, `scratchpad_dir` and the folders under `<tmpdir>/claude` always hold all three.
  - Matching follows the same rules as the other roots: `..` is resolved first, a trailing `/` is ignored, and case is ignored on Windows. `*` in `path` is a literal character. An entry with a relative `path`, a non-array `allow` or an unknown value (`"Write"`) is dropped silently, so a typo removes only that right. The entry's own path matches too (not only what is below it): `rm -rf E:/tmp` is allowed when `E:/tmp` has `delete`.
  - `Read` and `Grep` need `read` (missing: deny). `Write`, `Edit`, `MultiEdit` and `NotebookEdit` need `write` (missing: deny). A deny names `fullPaths`, `fullRoots` and the missing permission, and for `write` or `delete` adds a line `Được ghi: …` or `Được xoá: …` (Vietnamese: "writable" / "deletable") listing the roots that hold that permission, so the agent knows where it may work. The list keeps the grant order (project root, `scratchpad_dir`, `fullRoots`, `<tmpdir>/claude`, then `fullPaths` entries), shows at most 6 entries followed by `… và N mục khác` ("and N more"), keeps the last 80 characters of each path (with a leading `…` when cut), leaves out read-only roots and globs, and shows `<tmpdir>/claude` with a trailing `/…` because only what is under it is a root. With no root holding the permission the line is omitted.
  - Bash `-t`: `mv` and `cp` read `-t DIR` (as a separate argument) and `--target-directory[=]DIR` as the GNU target directory, only when the tool is Bash. Then every positional argument is a source (`mv` needs `delete`, `cp` needs `read`). `-tDIR` and bundled flags such as `-rt DIR` add `DIR` as a write target and still check the positional arguments: for `cp` the last positional argument is the write target and the others are sources. For `mv` in that form (`mv -vt T T/a O/b`, `mv -t<T> …`) every positional argument needs both `delete` and `write`, because the last one may also be a source. PowerShell does not look for `-t`.
  - PowerShell `Copy-Item`/`Move-Item` (and aliases) with an unknown flag: every positional argument, and the value after an unknown `-Flag:value`, needs both roles (copy: `read` and `write`; move: `delete` and `write`). The known switches `-Recurse`, `-Force`, `-Container`, `-PassThru`, `-WhatIf`, `-Confirm`, `-UseTransaction`, `-Verbose`, `-Debug` (full name, case-insensitive, also `-Flag:value`) do not count as unknown. An abbreviation such as `-Dest`, `-De`, `-D`, `-Rec` or `-r` is unknown, so `Copy-Item -Dest O/b D/a` is denied when `D` only has `read` (a false deny is the accepted direction); `Move-Item -Force T/a O/b` is no longer treated as unknown.
  - Bash `cp`/`mv` skip the value of `-S X` and `--suffix X` (and of a bundle ending in `S`, such as `-bS X`): it is a backup suffix, not a path. `--su`, `--suf`, `--suff` and `--suffi` count as `--suffix`. After `--` (end of options) every token is a positional argument, so `-S` and `-t` there are file names and do not swallow the next token.
  - PowerShell `Copy-Item` and `Move-Item` (and the aliases `cp`, `copy`, `cpi`, `mv`, `move`, `mi`; `ri` counts as `Remove-Item`, also in Bash): positional arguments fill the `Path` slot first, then `Destination`, skipping a slot already named with `-Path`, `-LiteralPath` or `-Destination` (the `-Name:value` form too). `Path` reads for `Copy-Item` and deletes for `Move-Item`; `Destination` writes. So `Move-Item -Path X <dest>` needs only `write` at the destination, and `Copy-Item -Destination Y X` reads `X`. A positional argument with no free slot, or one beyond the free slots, needs both roles (copy: `read` and `write`; move: `delete` and `write`). Value flags such as `-Filter`, `-Include`, `-Exclude`, `-Credential`, `-ToSession`, `-FromSession` and the common parameters `-ErrorAction`, `-WarningAction`, `-InformationAction`, `-ErrorVariable`, `-WarningVariable`, `-InformationVariable`, `-OutVariable`, `-OutBuffer`, `-PipelineVariable` (also as `-Flag:value`) do not take a slot. A comma array `a,b` is split and each element is checked on its own.
  - Brace groups expand in Bash only (PowerShell does not expand them): a `{a,b}` group with a comma (nesting allowed) is expanded, each branch is classified as its own path, and the results merge as `blocked` > `outside` > `unknown`, so `rm T/{..,x}/f` is denied like `rm T/../f`. A range `{1..3}` or a group without a comma `{x}` is not expanded. More than 256 branches, more than 64 `{` characters or a path with `{` longer than 4096 characters asks. A per-command budget applies: each classification of a path with braces costs branches × (length + 256) (256 branches when over the cap) and a command has 2^24 (16,777,216) in total (about 50 thousand branches for short tokens, about 3,900 for 4096-character tokens); from the path that exceeds it onwards, the brace paths are unknown (ask, which may replace a deny) without further expansion, while an outside-root target without braces in another argument is still denied. A brace inside quotes or escaped (`rm T/\{..,x\}/f`) is expanded too (a spurious ask or deny is accepted).
  - A glob asks when, from its first glob segment on, a segment can match `..` (`.?`, `..*`, `.[.]`, `.*`, a POSIX class such as `.[[:punct:]]`; the segment must start with a literal `.`), is a literal `..`, or contains a variable or `~` (`$X`). [Unverified: measured only on bash 5.2.37, where these patterns do not expand to `..`; older bash and dash not run] Bash before 5.2 and dash can expand these into the parent directory, so the hook asks whatever the shell version. `rm T/.?/d/f`, `rm T/*/../../D/f` and `rm T/*/$X/f` ask. If the directory before the glob already lacks the permission, the command is still denied. A run of `*` is collapsed, and a segment longer than 1024 characters after that counts as a match (asks). `rm T/.[!.]*/f` and `rm T/.git*/f` do not ask.
  - Secret-like files (`.env`, keys, credentials) are exempt only at a path whose effective permissions (the union of all entries covering it) include all three; one entry does not have to hold all three, but a missing permission is denied.
  - `<tmpdir>/claude` itself is blocked for every permission by both hooks: `guard-bash` for a Bash or PowerShell command that targets it (including a `Copy-Item` read) and for a glob whose fixed part is that root; `guard-files` for Read, Grep, Write, Edit, MultiEdit and NotebookEdit, even when `fullRoots` or `fullPaths` grant it. The `guard-files` deny says the root is always blocked and names no setting. Everything under it holds all three permissions. A name with a trailing dot or space on Windows (`tmp\claude.`) is not matched as this root, so it follows the ordinary outside-root rules.
  - If `aip-gate.json` is tracked by git, `fullPaths` is ignored like `fullRoots`, and `aip mode status` lists it under `Khoá bị bỏ qua`.
  - Not a sandbox: symlinks, `ln`, `sed -i`, `git clean` and programs that write files themselves are not classified by permission. `find … -delete`/`-exec` (Bash and PowerShell) and `… | xargs <write command>` (Bash) are checked as the command they run: the search roots or the paths listed before the pipe need the same permission as `rm`/`cp`/`mv`. A source that does not list file names (`cat list.txt | xargs rm`, `grep` without `-l`, `sed`, `awk`, `cut`) is denied; write the paths out or use `find … -delete`. Still not seen: `find -fprint`, `find -files0-from`, a relative path under `-execdir`, a variable as the `-exec` command, a source inside `( … )`, `fd -x`, `xargs` in PowerShell, `parallel`. Also not covered: an abbreviated switch (`Copy-Item -Rec D/a O/b`, `-r`) is treated as an unknown flag and needs both `read` and `write`, so `Copy-Item -Dest O/b D/a` is denied needlessly when `D` only has `read`, and abbreviated common parameters (`-ea`, `-ev`, `-ov`, `-wa`, `-vb`) are unknown flags too: a read-only or outside-root source next to them is denied instead of passing or asking; other abbreviated parameters (`-Filt`) are unknown flags too, so their value (`*.txt`) becomes a positional argument that needs both roles, which can deny or ask wrongly; other PowerShell aliases (`sc`, `ac`, `ni`, `rni`, `ren`) and the cmdlets `New-Item`, `Rename-Item`, `Clear-Content` (a write into a `read`-only folder still passes); `ri` of Ruby in Bash is treated as a delete, so `ri` with an outside path asks or denies needlessly; abbreviated GNU long options (`--target`, `--target-dir`) and the bundle `-St` (GNU reads `-S` with value `t`, the hook reads `-t`) are still misread; a token `ri`/`mi`/`cpi` used as an argument of another command next to a hook config path (`grep ri .claude/settings.json`) asks needlessly, and so does, in Bash, a write path with more than 64 `{` characters (`{x}` included) or one longer than 4096 characters that contains `{`; a brace in the file name of the hook-config rule (`cp {settings,x}.json .claude/`, `echo x > .claude/{settings,x}.json`, `rm .claude/{settings,x}.json`) is not detected (this predates the brace request); a command substitution inside double quotes (`"$(…)"`). A chain inside `pwsh -Command "…"` is read with Bash syntax, so the path rules (H6) only ask there and never deny. Bash reads (`cat`, …) are not confined by `read`.

  | Command | Permission |
  |---|---|
  | `rm`, `rmdir`, `del`, `erase`, `rd`, `Remove-Item`; the source of `mv`, `move`, `Move-Item` | `delete` |
  | the destination of `mv`, `move`, `Move-Item` (one argument needs both) | `write` |
  | the source of `cp`, `copy`, `Copy-Item`: in Bash every argument but the last; in PowerShell the `Path` slot (`-Path`/`-LiteralPath`, or the first positional argument) | `read` |
  | `touch`, `mkdir`, `chmod`, `chown`, `tee`, `truncate`, `Set-Content`, `Out-File`, `Add-Content`, `>`/`>>`; the destination of `cp`, `copy`, `Copy-Item` (in Bash the last argument; in PowerShell the `Destination` slot: `-Destination`, or the positional argument after the source) | `write` |
  | `Read`, `Grep` | `read` |
  | `Write`, `Edit`, `MultiEdit`, `NotebookEdit` | `write` |

  `Set-Content`, `Out-File` and `Add-Content` (PowerShell): every token is a write-target candidate except a known flag name (Windows PowerShell 5.1 swaps the roles of positional arguments when a dynamic parameter such as `-NoNewline` or `-Encoding:x` is present, and the hook cannot see quotes, so it does not guess which token is the path). The value of a plain value flag (`-Value`, `-Encoding`, `-ea`, ...) is content and is dropped with the flag, only when the next token does not start with `-`. A switch (`-Force`, `-NoNewline`, ...) drops only itself. In the attached form `-X:value`, a known value flag or switch drops the whole token, while a path flag (`-Path`, `-LiteralPath`, `-FilePath`, `-PSPath`, also abbreviations and aliases such as `-Lit`, `-FilePa`) or an unknown name makes `value` a candidate. In the `-X:` form (colon last), a known flag swallows the next token unless it starts with `-`; a path or unknown flag makes the next token a candidate. A plain path flag is dropped and the next token is always a candidate, even when it starts with `-`. An unknown plain flag (`-Enc`) and a token starting with `-` such as `-x/../../out/y` are candidates (read as project-relative paths). When a token starts or ends with a comma (a multi-token array such as `-Value a, b`), contains a backtick, has a `--` token (dropped itself; after `--` PowerShell may read `-X:value` as a path), or has a known value flag (plain or an empty `-X:`; an unknown `-X:` also counts since it may be an abbreviation such as `-Val:`) whose next token starts with `-` (PowerShell 5.1 takes that token as the value, and the hook cannot tell it from a real flag), every token is checked and only a known plain flag name is dropped. A comma-array token with only a leading or trailing comma (`,OUT/y`) is split into targets too, for every PowerShell command (`Remove-Item`, `Copy-Item`, ... included), which is stricter than before. Consequence: a second positional argument that is an absolute path outside the roots or contains `..` is blocked even when it is a value (`Set-Content O/x OUT/y`). Known limits: a Unicode dash prefix (en-dash, em-dash: `Set-Content –Encoding utf8 OUT/x y`), splatting (`Set-Content @p OUT/x`), and a multi-token value whose first token starts with a parenthesis or `@{` (`-Value (1 + 2) OUT/x`), and a known flag name inside quotes (`Add-Content -NoNewline "-OutVariable" D/x`; the hook cannot see quotes, so the fake flag swallows the real path). Minor over-blocking: `-NoNew: $false` (an abbreviated switch in the trailing-colon form: `$false` becomes an unknown candidate, so it asks).

- Variables assigned in the same command (Bash and PowerShell): one shared resolver (a tokenizer that keeps per-part quoting, a word resolver, and a walk that tracks directories and variables) serves both the path checks and the secret-path check. `S="$(cygpath -u '<literal>')/e2e"; rm -rf "$S/x"` resolves `$S`; so do `export A=v B=v`, `$PWD`, `"$S/x"` and `$(cygpath [-u -m -w -a -l] '<literal>')`. A value must be an absolute path; `..` is normalized after joining and the result is checked against the roots (outside a root: deny). An assignment is used only when it is not in a pipeline, in the background, or inside `if`/`for`/a function/a subshell, and either it is the first command of an and-or list (start of the command, after `;` or a newline) or every operator between it and the command that uses it is `&&`: `S=T && rm $S/x` resolves, `cd $D && S=T; rm $S/x` asks. A name with an untrusted assignment anywhere in the command (`S=v cmd`, `S+=`, `S[0]=`, `select S`, a `for S` that is not the form below, `printf -v S`, `NAME=…` as an argument) is unknown in the whole command. The loop variable of `for NAME in <literal words>; do … done` (Bash) and `foreach ($x in 'a','b') { … }` (PowerShell) is resolved inside the loop body only: each value is classified separately like a brace group and the worst one wins (`for c in a b; do rm "$SP/$c.out"; done` with `SP` under a root resolves; one value outside the roots denies). The list must be literal words (a value has no `$`, glob, `$( )`, `{`, `,`, whitespace or leading `-`; PowerShell values also no `:`; at most 256 values and the group must stay under 4096 characters, otherwise the command asks); the name must have exactly one such loop and no other assignment, and a loop value is never used as a command name (`for c in rm ls; do $c …; done` still asks). The loop header, the redirection of `done` and everything outside the body keep the name unknown. Nothing is resolved, and the command asks or denies as before, when the command is longer than 20000 characters, assigns more than 20 names, or contains `IFS`, `unset`, `read`, `declare`, `typeset`, `local`, `readonly`, `eval`, `source`, `trap`, `mapfile`, `readarray`, `getopts`, `printf -v`, a standalone dot-source, `<<<`, a heredoc that is not `cat`/`tee` with a simple quoted delimiter, or an unclosed quote or `$(`. `cd` applies to later commands except after `||` or `|`; it is also recognized after `then`, `time`, `builtin` and `command`, flags included (`command -- cd X`, `command -p cd X`, `builtin -- cd X`; after `if`/`then`/`time`, including `time -p`, it may not run, so the directory becomes unknown), while `command -v`/`-V` only looks a name up and changes nothing; the same recognition feeds the branch check of `git push`: `cd` behind `builtin`, `command`, `{` or `!` changes the checked directory, `cd` behind `if`/`then`/`else`/`elif`/`do`/`while`/`until`, `time`, `.{` or `&{` makes it unknown (a push without an explicit safe refspec asks), and `cd` behind `sudo`, `doas`, `env`, `nohup`, `timeout`, `nice`, `exec`, `ionice`, `stdbuf` or `busybox` does not change it. A failed `cd` is not detected. In PowerShell a block written as `.{ … }` or `&{ … }` runs in the current scope, so its `cd` counts (and a write command inside it is checked). In `confined`, a command with more than 1000 segments, or an internal error, is denied instead of being checked; a command name that is a variable behind a wrapper (`sudo $R x`) is denied; `exec {S}>f`, `wait -p S` (also `-fp S`, `-pS`, `-fpS`, within 4 words after `wait`) and `coproc S { … }` make `S` unknown. A glob inside quotes is a plain character; `$HOME`, `~`, `$env:X` and other substitutions are unknown. PowerShell: `$name = word` (name is case-insensitive) is resolved only when every command of the line is in a fixed allowlist (`Remove-Item`, `New-Item`, `Copy-Item`, `Move-Item`, `Set-Content`, `Add-Content`, `Out-File`, `Get-Content`, `Write-Host`, `Write-Output`, `Get-ChildItem`, `Test-Path`, `Get-Item`, `Resolve-Path`, `Join-Path`, `Out-Null` and their aliases; `cd`/`Set-Location` only with a literal argument) and the line has no `{`/`}`, `(`, other `=`, `Set-Variable`, `variable:`, `iex`, `-OutVariable`, dot-source or `@splat`. Deliberate over-asking: `trap … EXIT`, or `read`/`local`/… anywhere in a Bash command, even inside quotes; in PowerShell, a comment naming a variable cmdlet, a command outside the allowlist next to an assigned variable, `$env:X`, `$true`, `-Recurse:$true`, and multi-word expressions. PowerShell in `confined`: a write command with a `(` outside quotes or an `@name` splat is denied; a path piped from `Get-ChildItem`/`gci`/`ls`/`dir`/`Get-Item`/`gi` is checked against the write command's permission (other sources ask); `Set-Alias`/`New-Alias`/`Import-Alias`/`sal`/`nal`, `Alias:`, `Function:`, `function <name>` and `filter <name>` ask; `md`, `ni`, `new-item`, `sc` and `ac` count as write commands; `cd` inside a `{ }` block (except `.{ }`/`&{ }`) or into a provider drive (`Env:`, `HKCU:`) makes the directory unknown. Still not covered: `rni`, `ren`, `iex "<write command>"`, `&('Remove-'+'Item')`, `Clear-Content`, `Rename-Item`, `*-ItemProperty`, `Tee-Object`, `.{cd X}` written without a space and `$x = .{ cd X }`, a provider-qualified `cd`, `wait` flags past the 4-word window and a second `-p` in one `wait`, `command -pv $x` (still asks), `command -v rm <outside the roots>` (still denied: it is a lookup, but `rm` is read as the real command), `.{ rm X }` in Bash (denied when `X` is outside the roots, although `.{` is not bash syntax), and, in PowerShell, `%{ cd X }` is not recognised yet, and `.{`/`&{` followed by a space are handled but written tight (`.{cd X}`, `.{Remove-Item X}`, `.{git push …}`, `&{git push …}`) they are still not caught [Unverified: measured in the final review of the request, not re-run here]. The folder `<tmpdir>/claude` itself still cannot be deleted or moved; only what is under it is a root, and that covers the scratchpads of every project and session ([Inference] it may hold tool results of other sessions). Symlinks are not resolved.
- Sessions that are not in bypass, in a project with `mode: "confined"` or `"open"` (or the old `"full"`): the `settings.json` rules are gone, so `guard-bash` asks for `git push` (any branch), `curl`, `wget`, `kubectl apply`, `terraform apply` and `helm upgrade`. A contract test keeps this list equal to the `git_push`, `network` and `production_deploy` Bash rules of `core/permissions/policy.json`. `kubectl -n x apply` and `helm -n x upgrade` match; only `nice`, `env`, `sudo`, `timeout`, `nohup`, `command`, `exec`, `busybox`, `time`, `doas`, `ionice` and `stdbuf` are unwrapped, so `xargs` and `bash -c` are not matched; other `kubectl` value flags (for example `--as`) are not matched; `WebFetch` is no longer asked there. `aip mode guarded` regenerates `settings.json` only when it is byte-equal to the aip-generated `confined`/`open` form; otherwise it keeps the file.
- Secret-like paths (`.env`, keys, credentials) named in a Bash command stay open only at a path whose effective permissions include all three (read, write, delete; the union of entries, not necessarily one entry); elsewhere, or when the path cannot be parsed, `guard-bash` denies. Bash reads of other files, MCP tools and unlisted wrappers are not confined.
- PowerShell tool: on Windows, hooks do not map `/e/x` to `E:\x` Git-Bash style for the PowerShell tool (win32 only); the tool resolves `/e/x` against the current drive [Unverified: assumed, not measured; [hooks](https://code.claude.com/docs/en/hooks)], and the hooks do the same.
- Read-only roots (`confined` effective): Claude Code's own files outside the project would otherwise be denied. Defaults are `<config dir>/plugins` [Unverified: not measured; [permissions](https://code.claude.com/docs/en/permissions)] and this session's `<config dir>/projects/<one segment>/<session_id>/tool-results` (only when `session_id` is non-empty, has no slash, backslash or `*` and is not `.`/`..`; otherwise there is no such root), where the config dir is `CLAUDE_CONFIG_DIR` [Unverified that Claude Code honours it; [hooks](https://code.claude.com/docs/en/hooks)] when absolute, else `~/.claude`. Add more with `fullReadRoots` in `aip-gate.json` (absolute paths; `*` is a wildcard for one segment, unlike `fullPaths` where `*` is a literal character). Read/Grep there are allowed; writes there are still denied. A root that is also writable (inside the project) stays writable. Plugin sources added from a directory outside the project (marketplace-from-directory) are not defaulted: add them to `fullReadRoots`, and to allow writes use `fullRoots` or a `fullPaths` entry with `write`. In `claude -p` an `ask` means refused.
- Third condition: in a session started with `bypassPermissions`, `confined` and `open` are effective only when `.claude/aip-gate.json` is **not tracked by git** (`git ls-files --error-unmatch`, matched case-insensitively in the repository that really holds the file after resolving its real path; tracked, or a git failure, behaves as `guarded`; a symlinked config file or `.claude` directory is judged by both the link path and its target, tracked on either counts as tracked, and an undeterminable result behaves as `guarded`), so a cloned repository cannot switch it on with a committed file. Fix: open the file and review every key first, then `git rm --cached .claude/aip-gate.json` and gitignore the file. `aip mode confined` and `aip mode open` never edit `.gitignore`; it prints a warning when the file is tracked or untracked-but-not-ignored, and `aip mode status` prints a `git:` line. Sessions outside bypass (the `guarded` fallback) are unaffected. The secret/env switch of `guard-files` is also read from the target file's repository.
- In a worktree `aip mode` resolves the config like the hooks: the worktree's `aip-gate.json`, else the main repository's. `aip mode` of any mode writes the worktree file (starting from the main repository's keys), so it shadows the main one from then on. A worktree `aip-gate.json` that exists but is invalid shadows the main file (config none, no fallback), and `aip mode` then reports the error on stderr with exit 1; filesystem errors (for example a directory where `settings.json` should be) also go to stderr with exit 1.
- Warnings: [Unverified] per the [permissions docs](https://code.claude.com/docs/en/permissions) (secondary summary, not re-read) a delete on an important path may still prompt in bypass. Windows native has no sandbox, so "inside the project" is a hook setting, not an operating-system boundary; to confine, use WSL2, a VM or a container.
- Limits of `confined` and `open`: spotting `aip mode` and config writes in `guard-bash` is a token heuristic, so a script the agent writes (`node x.mjs`) or another shell-escape trick still gets through (a backslash inserted into `mode`, a mode name, `permissions` or `sync` is caught) and an agent in a bypass session can still change the mode (the hooks are not a boundary against a hijacked agent), and it does not see `cp -r <source>/.claude .`, `mv <source>/.claude .claude`, `rsync … .claude/aip-gate.json`, `install … .claude/aip-gate.json`, `dd of=.claude/aip-gate.json`, `git restore --source=<rev> -- .claude/aip-gate.json`, `tar -C .claude …` and `ln -s … .claude/aip-gate.json` (extending `writeTargets` would change `guarded`, so it needs its own request); NTFS 8.3 short names (`.claude\AIP-GA~1.JSO`) pass the config-file check in all three modes, and in `open` `hooks/hooks.json` and `hooks/scripts/guard-*.mjs` can be written with the file tools; `writeScope` blocks only the file tools, not Bash in a subagent, and in `open` `guard-bash` does not know `hooks/scope-lock.json`, so a plain Bash write to it passes and can disable `writeScope` for a later session; a junction or symlink to the `.claude` directory gets through because paths are not resolved; in `open` an internal error lets the call through, `mcpDeny` included when the error comes after the mode check; the user chose not to fix two findings of the security review (an agent setting `bypassPermissions` for itself or a child session through the app's MCP tool [Unverified: not checked whether the app forces approval], and an untracked `aip-gate.json` that the user did not write, such as one from a tarball without git or a stranger's `.gitignore`, which still meets the third condition). Use WSL2, a VM or a container for `open`.
- Verified on 2026-10-22, Claude Code 2.1.306 ([hooks](https://code.claude.com/docs/en/hooks) describes the input; this is a measurement on one machine, about 0.46 USD over 4 small `claude -p` sessions): the `PreToolUse` input has `permission_mode: "bypassPermissions"` for hooks declared in settings and for plugin hooks (`--plugin-dir`), and `"default"` for a plugin hook in the default mode (not measured for settings hooks); a hook `ask` under bypass in `claude -p` was honored (the command did not run because nobody could answer); in a subagent (`general-purpose`, hook declared in settings) the input carries `permission_mode: "bypassPermissions"`, `agent_id` and `agent_type`.
- Probe 2026-10-23, Claude Code 2.1.308 (one `claude -p` session, about 0.17 USD, one machine): measured the spill-file location pattern (`<config dir>/projects/<cwd, non-alphanumerics as "-">/<session_id>/tool-results/`, different from `scratchpad_dir`) and a plugin file Read from the marketplace source directory. Not measured: the `<config dir>/plugins` default, `CLAUDE_CONFIG_DIR`, subagent locations, other install layouts [Unverified; [permissions](https://code.claude.com/docs/en/permissions)].
- [Unverified] whether a hook `ask` shows a prompt in an interactive bypass session (only `claude -p` was tried); `permission_mode` after a mid-session mode change (Shift+Tab); plugin hooks inside subagents (only settings hooks were tried); whether `scratchpad_dir` is present in subagent input (without it only the project root and `fullRoots` remain); Linux/macOS behavior; `claude plugin validate --strict`. A missing `permission_mode` falls back to `guarded`.

**Autonomy (`aip autonomy`).** The `autonomy` key of `.claude/aip-gate.json` sets how often the `plan-execution` flow asks; it is not a tool permission and no hook enforces it (unlike `aip mode`, it does not touch `settings.json` and works without bypass). `aip autonomy high` writes `{"mergeLocal": true, "cleanup": true, "partRunner": "subagent"}` (other keys kept): approving G3 also approves the local merge, merged branches and clean worktrees are cleaned up and idle child sessions of the request are archived, without asking. `partRunner` and `planRunner` only order the options of the execution-mode question that `plan-execution` asks before each run (and `partRunner` before each parallel group); the answer is saved with `autonomy.mjs --set` and no key skips the question. `aip autonomy safe` removes the key except a saved `planRunner` hint (ask as by default); `aip autonomy status` prints the effective values, the source file and its git state. Push and PR always ask; G1 (design), G2 (plan), G3 (whole-branch diff) and the execution mode still stop for an answer. Project scope only (`-g` is rejected). Unlike `confined` and `open`, a committed `aip-gate.json` is not ignored, so every clone carries the key: `aip autonomy high` warns when the file is tracked or not gitignored.

**Limits / residual risk.** The hooks are a regex gate, not a sandbox.

- Not caught: `bash -c "…"` / `eval`, escaped refs such as `ma\in`, `$'…'` literals, and secret files outside the list above (for example `credentials.csv`, `credentials.xml`, `credentials.toml`).
- H5 guards write tools only — an agent that has Bash can still write elsewhere. Outside any git repository H5 falls back to the session cwd as the anchor.
- Command parsing is POSIX-shaped. For the PowerShell tool a backtick line continuation and backtick escapes (``git push origin ` `` + newline + `main`, ``ma`in``) are normalized before parsing, so they do not hide a push; other PowerShell-only syntax (here-strings `@'…'@`, `Invoke-Expression`, `-EncodedCommand`) is not parsed and is not caught.
- [Unverified: depends on ripgrep defaults] Grep on a directory path may read a non-hidden `prod.env` inside it; H3 checks the Grep `path`/`glob`, not the files the directory walk reaches.
- Under `bypassPermissions` a hook `ask` was honored in `claude -p` (2026-10-22, Claude Code 2.1.306: the command did not run because nobody could answer). [Unverified] whether an interactive session shows a prompt; run one manual smoke test (`git push origin main` in a scratch repo) before relying on H1 in that mode.
- Cost: measured at about 0.2 s per guarded tool call on Windows (a Node process is spawned per call).
- The Grep `glob` check looks at each pattern when the glob holds several (`.env *.md`, `.env,*.md`), and is only a best-effort heuristic (for example `*.k*` is not recognized as a key glob).
- Known false positives, all on the safe side: `.env.local.example`, public `*.pem` certificates, files such as `src/id_rsa.go`, Bash commands that merely mention `import.meta.env` or `config.env`, `grep -rn credentials src` (ask), `node -e "console.log(o.key)"` (ask), and `git commit -F -` heredoc bodies that mention `.env` (ask). The Read deny also hits committed `.env.development`/`.env.production`/`.env.test` (Vite/Next).

**Turning hooks off temporarily.** Disable or uninstall the `core` plugin: `claude plugin disable core@ai-engineering-platform` (`--scope user|project|local`; the command exists in `claude plugin --help`), and `claude plugin enable core@ai-engineering-platform` to restore it. [Inference] Disabling `core` also disables its skills. [Unverified] whether `/hooks` inside a session can switch a single plugin hook off. [Unverified] Every domain plugin declares `dependencies: ["core"]`; how Claude Code treats those dependents when `core` is disabled or uninstalled (refuse, cascade, or leave them running without core) was not checked — run `claude plugin disable` and read its output before relying on it.

## Run reviews in CI

[`templates/ci/claude-review.example.yml`](templates/ci/claude-review.example.yml) is a read-only pull request review for GitHub Actions: it runs an aip review skill through `anthropics/claude-code-action` and writes the result to the job summary. It is an example to copy: `aip init` does not copy it, so copy it yourself into `.github/workflows/`. Claude Code facts below were checked on 2026-10-22 against [github-actions](https://code.claude.com/docs/en/github-actions), [headless](https://code.claude.com/docs/en/headless), the Action's [action.yml](https://github.com/anthropics/claude-code-action/blob/main/action.yml), [usage.md](https://github.com/anthropics/claude-code-action/blob/main/docs/usage.md) and [security.md](https://github.com/anthropics/claude-code-action/blob/main/docs/security.md); items marked [Unverified] or [Inference] were not confirmed.

Before use: replace each `<full-40-char-commit-sha>` with the SHA of a release you reviewed, add the repository secret `ANTHROPIC_API_KEY`, and set `plugin_marketplaces` to the Git URL of a repository that holds the marketplace: push the `dist` branch output (`node cli/dist.mjs`) as the default branch of a repository of your own (or use a repository whose root holds `.claude-plugin/marketplace.json`). [Unverified] whether the Action accepts a `#branch` or `--branch` form.

What the example sets (a reduction of risk, not a guarantee):

- Trigger `pull_request`, never `pull_request_target`; permissions `contents: read` and `pull-requests: read` only; every action pinned to a full commit SHA.
- `--permission-mode dontAsk`, an explicit `--allowedTools` list (read tools plus `git diff`/`git log`), and `--max-turns` / `--max-budget-usd` caps.
- A fixed prompt that interpolates nothing from the pull request; output goes to the job summary and the job posts no comments.

Limits:

- Same-repository branches only: the `if` skips fork pull requests; per [github-actions](https://code.claude.com/docs/en/github-actions), on public repositories GitHub withholds secrets from runs triggered by fork pull requests (behavior on private repositories is not claimed here).
- `display_report: true` writes output that Claude generated from the pull request diff to the Step Summary; [action.yml](https://github.com/anthropics/claude-code-action/blob/main/action.yml) (default `false`) warns to use it only with trusted input. Restricting to same-repository branches does not make the diff content trusted. Remove that line if you are not willing to show that output.
- Per the headless doc, `claude -p` without `--bare` loads the project's hooks and `.mcp.json` with no trust prompt, while [security.md](https://github.com/anthropics/claude-code-action/blob/main/docs/security.md) says that on pull request runs the Action restores `.claude/`, `.mcp.json`, `CLAUDE.md` and a few other paths from the base branch. Run only on trusted branches.
- [Inference] `pull_request` runs the workflow as it exists on the merge ref, so a same-repository pull request author can edit the workflow file. [security.md](https://github.com/anthropics/claude-code-action/blob/main/docs/security.md) lists `CLAUDE.md` in the base-branch restore but not `AGENTS.md`; because the root `CLAUDE.md` in aip projects imports `@AGENTS.md`, [Inference] an author who edits `AGENTS.md` can steer the reviewer's instructions. The fixed prompt only addresses content interpolation, not an author who already has write access.
- Pull request content (diff, comments) is untrusted input. A read-only reviewer can still be prompt-injected, so do not add tools to it.
- [Speculation] A prompt-injected reviewer with `Read` might echo environment secrets into the job summary; whether GitHub masks them there is unchecked. Use a dedicated API key with a low spending limit.
- [github-actions](https://code.claude.com/docs/en/github-actions) says `id-token: write` is required for the Action's default GitHub App authentication, and [usage.md](https://github.com/anthropics/claude-code-action/blob/main/docs/usage.md) says `github_token` is only needed for a custom GitHub App. The example passes `github.token` and does not grant `id-token`; [Inference] that is why. [Unverified] I did not run this configuration; if authentication fails, decide yourself whether to raise permissions.
- `backend-code-review` may ask the user a question when the review scope is missing; under `dontAsk` in CI nobody can answer.
- [Unverified] `Bash(git diff *)` could in principle write a file through `git diff --output=<file>`; not tested.
- P6b (`aip-runner`, LangGraph, separate repository) is a preliminary design and is not implemented.

## Eval

`evals/<plugin>/<case>/` holds 17 `claude plugin eval` cases across `backend`, `frontend`, `engineering`, `workflows`, `core`, `data` and `ops`. They live at repo level and are not shipped in plugins or the npm package. `npm test` only checks their structure; **running them calls a model on your account and costs money**, so they are not part of `npm test` or CI.

Run one plugin from the repo root (the runner strips the plugin's `dependencies` in a temp copy, because plugins with `dependencies` are not loaded when evaluated from a path [Inference: cause not confirmed]):

```bash
node scripts/eval-run.mjs --plugin <id> --max-cost-usd <usd> [--runs 3] [--scaffold] [--case <glob>]
```

One measured run on 2026-10-23 (n=3–5 per arm, Windows) is in the results table of [evals/README.md](evals/README.md). Δ is a signal, not statistics; several Δ measure format or convention, not quality, and `guard-bash`/`guard-mcp`/`gate-stop` cannot be evaluated on Windows (Bash). See that file for flags, the case list and limits.

## Provider Outputs

`aip build` writes one tree per provider under `build/<provider>/`:

| Provider | Build output | Installed into (project scope) |
| --- | --- | --- |
| Claude | `.claude-plugin/marketplace.json` + `plugins/<id>/` (core as a dependency plugin) | `.claude/skills/<skill>` |
| Cursor | `<id>/.cursor/rules/<id>-00-principles.mdc` + `.cursor/skills/<skill>/` | `.cursor/rules` + `.cursor/skills` (`core`'s rule only when no other plugin is installed) |
| Codex | `<id>/skills/<skill>/SKILL.md` (native skills) | `.agents/skills/<skill>` (global: `~/.agents/skills`; agents stay in `.codex/agents/`) |
| Antigravity | `<id>/AGENTS.md` + `docs/workflow/<skill>/` or `<skill>.md` | on explicit install (`core`'s bundle only when no other plugin is installed) |

The baseline block is not a build output and no provider's install writes it. `aip init` writes it into the project's `AGENTS.md`, and `CLAUDE.md` imports that file. If `AGENTS.md` is a regular file (not a link) holding that block, uninstall and reinstall keep the file and print a warning.

Any skill that ships a `references/` folder ships it to **every** provider (parity,
enforced by `test/validate.mjs`).

**Codex upgrade note.** Skills moved from `.codex/skills` to `.agents/skills`. Run `aip update` (add `-g` for a global install) or reinstall: the install manifest removes the legacy `.codex/skills` copy. A legacy copy that the manifest does not track must be removed by hand. The installer never overwrites or deletes a foreign regular file; a foreign real directory is merged and its existing files are kept (skipped with a warning); an existing symlink/junction at the destination is replaced.

## Authoring content

- **New skill** → add `plugins/<id>/skills/<skill-id>/SKILL.md` with frontmatter
  (`name`, `description`, `order`, `title`, `runsIn`, `invoke`). It is auto-discovered —
  no manifest list to update. Put shipped reference files under `skills/<skill>/references/`.
  The body must have `## Quy trình…` and `## Ranh giới an toàn…` H2 headings (a suffix after a
  space is allowed), enforced by `test/validate.mjs`.
  The `description` follows a fixed template: one action sentence (≤ 200 chars), then
  `Dùng khi người dùng muốn "…", "…", "…"` (3–5 quoted triggers), then
  `Không dùng khi <case> → <id>.` (real skill/workflow/agent ids) — at most 500 characters
  (target 450; workflow descriptions are capped at 500 too), no boilerplate, and no quoted trigger repeated from another skill. Agent
  descriptions are ≤ 260 characters and end with `Dùng khi …`.
- **New provider behavior** → edit `adapters/<provider>/adapter.mjs`; keep it a pure
  `build(plugins, { outDir, marketplace, core }) -> fileEntry[]` where an entry is
  `{path, content}` | `{path, copyFrom}` | `{path, copyDir}`. A non-Claude provider also
  declares `transform: neutralize` to filter Claude-only strings (see [docs/architecture.md](docs/architecture.md)).
- Run `npm run build` and `npm test` (which runs `test/validate.mjs --build`).
- Any content change → bump the owning plugin's version once per branch and run `node cli/lib/versions.mjs --lock` (compares against the `master` lock, `--base <ref>` to change; Claude Code caches plugins by version).

## Maintainer

```bash
npm test            # validate --build + install + wizard + managed-block + pack-guard
npm run build       # build all providers into build/
npm run validate    # source + build-output contract
npm run overlap     # skill/workflow overlap report (advisory)
npm run pack:verify # assert the npm-publish file set stays within pack.config.json
```

Cowork upload: `cli/lib/pack.mjs` bundles the `_cowork.json` skill set into
deterministic `build/cowork/<skill>.zip` files for Customize → Skills → Upload.

## Publish to npm (maintainer)

The package uses the `files[]` allowlist in `package.json`; the `prepack` hook runs
pack-guard automatically (fail-loud if the file set drifts from `pack.config.json`).
The npm package ships **core only**: pack-guard rejects any `plugins/<id>/` whose id is not
listed in `shipPlugins` (empty by default), rejects `workflows/`, and fails if a plugin listed in
`shipPlugins` is missing. `plugins/_published.json` only controls what the wizard offers from
source — it no longer decides what the tarball contains.
The package is unscoped, so it publishes public by default. In order:

```bash
# 1. Log in to npm (once per machine); npm whoami to check
npm login

# 2. Validate before publishing
npm test
npm run build

# 3. Inspect the publish file set (writes nothing)
npm run pack:verify        # or npm run pack:show to list it
npm pack --dry-run         # see exactly what the tarball contains

# 4. Bump version — creates a commit + vX.Y.Z tag, requires a clean git tree
npm version patch          # or minor | major

# 5. Publish (prepack runs pack-guard before packing)
npm publish

# 6. Push the commit + tag to the remote
git push --follow-tags
```

Note: a published version **cannot** be overwritten; to fix, bump a new version.
Do not publish from a protected branch — bump/tag on a working branch for review.

## Docs

- [CHANGELOG.md](CHANGELOG.md) — version history.
- [MIGRATION.md](MIGRATION.md) — upgrade guide.
- [docs/requests/](docs/requests/) — design and plan per request.
- [docs/decisions/](docs/decisions/) — ADRs.

## Change checklist

- Update `README.md` first, then synchronize [README_VI.md](README_VI.md).
- Keep the plugin catalog and provider tables aligned with `plugins/` and `adapters/`.
- Run `npm test` after any structure, content, or projection change.
