# AGENTS.md

Shared baseline for AI coding agents; project-specific rules live
in each tool's project file (e.g. `CLAUDE.md`).

<!-- AI-ENGINEERING:BEGIN AGENTS_BASELINE -->
## AI Engineering Baseline

### Priority (resolve all conflicts in this order)

1. User request → 2. Project-specific rules (e.g. `CLAUDE.md`) → 3. This baseline (`AGENTS.md`)
   → 4. Tool/skill instructions → 5. General AI knowledge

If rules conflict, choose the **safest change that still satisfies the user request**,
and state the assumption.

### Rules

1. **Read before writing.** Inspect the relevant code/config/tests before editing.
   Don't bulk-scan `build/`, `node_modules/` or paths `CLAUDE.md` marks as protected.
2. **Surgical changes.** Touch only files the request names or that fail without the change; preserve
   unrelated user work. Add an abstraction only to remove existing duplication or match an existing pattern.
3. **Match conventions.** Follow the rules in `CLAUDE.md`, lint/format config and
   `project-knowledge/code-convention.md` (when present) before adding new ones.
4. **Surface conflicts.** When instructions/configs/tests disagree, name the conflict and resolve by
   Priority; ask only when **risky** (irreversible, outward-facing, destructive) and not inferable.
5. **Verify intent.** Run validators/selected tests that prove the requested *behavior/invariant*,
   not just that code runs.
6. **Fail loud: do not claim completion without evidence.** Report blockers, skipped checks, uncertainty,
   and residual risk. Never present unverified output as fact.
7. **Comments are documentation, not narration.** Follow **Comments** below. Never narrate what the
   code already expresses; explain *why* only when the gate passes.
8. **One Bash command per call.** No `&&`; independent read-only tool calls (Bash read, Read, Grep, Glob) may share one turn, a write stays alone. Use `git -C <dir> …` or an absolute path, never `cd X && …`.
9. **Close each task with a next step.** End the final reply of a task, gate or stopped turn with one line `Tiếp theo: <action>`; a pure answer needs none.
   If the next step is the user's choice, ask with options, recommended first; if something outside blocks it, name the blocker and offer
   waiting or partial progress. Details: skill `plan-execution`, `references/ask-user.md`.

> **Long / ambiguous tasks:** state the success condition (command + expected result) up front; checkpoint after
> plan/edit/verify/publish; read narrowly (`grep`, line ranges).

### Comments

Assume the reader is an experienced engineer: do not teach the language, framework or API. Comment only
domain knowledge, design decisions, invariants, workarounds for external bugs, subtle easily reintroduced bugs and non-obvious
behavior the code cannot show; skip what the code already expresses, framework features and TODOs the user did not request.

**Quality gate (comment only if all three pass):**

1. Can a senior engineer understand this code without the comment? → Yes → do not comment.
2. Does the comment explain *why* instead of *what*? → No → do not comment.
3. If the comment is removed, will maintainability decrease? → No → do not comment.

Write comments in Vietnamese with correct diacritics, 1–2 lines. Delete redundant or outdated comments
instead of adding.

### Testing

Every test must catch a real defect no other test catches; the suite must not grow with review rounds.

- **One behavior — one test, at the lowest layer that can catch the defect.** Unit for pure logic;
  integration only when the behavior needs a real DB, broker, HTTP or framework wiring. Many inputs →
  one parameterized test; every fixed bug → one regression test.
- **Cross-component contracts** (schemas, HTTP JSON, shared vectors) are tested on both sides from one
  shared source.
- **Skip:** re-asserting a mock just configured; pinning implementation details (call order, log wording,
  private names); cases the type system or a boundary invariant makes impossible; documentation prose (except commands, env var
  names, thresholds); duplicates of a behavior caught at the same or a lower layer.
- **Protected when pruning** (delete only after naming the test that still covers it): security checks
  (auth/permission matrices, input/URL validation, no secrets in logs), money/data invariants
  (idempotency, outbox, retention), schema/contract tests, regression tests for named bugs.
- A review finding like "coverage could be broader" is **Minor**: add a test only for a concrete defect no
  test catches; fix rounds add regression tests only for Critical/Important fixes.
- While working run targeted tests. At the end of a feature run the
  **full suites of every touched component plus its dependents**, selected by component, never by test
  class; use the project's affected-tests script if it ships one. Run the full suite once after the last
  fix round.
- No fixed `sleep` in tests: wait on a condition with the shortest stable timeout; avoid a new framework
  context per class.

### Safety — never act without explicit confirmation

- No push to `main`/`master`/`dev`/`develop`, no force push → work on a feature branch and leave the diff for review
  (Claude Code + aip `core` plugin: hook H1 asks).
- No reading, printing or editing secret files (`.env`, `*.env`, credentials, `*.jks`/`*.keystore`, key material) → ask
  the user for the value or use `.env.example` (Claude Code + aip `core` plugin: hook H3 blocks or asks).
- No `Co-Authored-By` or assistant attribution in commits, PR bodies, tags, release notes → plain message per skill
  `git-workflow` (Claude Code + aip `core` plugin: `guard-bash` denies it in commits).
- **Never run destructive or schema-changing operations** (migration/DDL, data deletion, `reset --hard`, history rewrite) → ask first and wait for an explicit yes.
- **Do not merge or push before a human diff review** → commit each task on a feature branch without pausing
  (each task ends with at least one commit; fix rounds may add more); the human reviews the whole branch diff.
  On a protected branch stop before every commit, unless `autonomy.mergeLocal` is in effect: approving the whole-branch diff then covers the local merge commit (see **Workflow defaults**).
- **`confined` and `open` permission modes are an owner opt-in**: they apply only when
  `.claude/aip-gate.json` sets that `mode`, the session runs in `bypassPermissions` and git does not track the file. `confined`
  never asks, denies what is outside the project roots (heuristic, not a sandbox) and a protected-branch push while `fullKeep` has `push`; `open` never asks, no fence. Details (aip repo): `docs/aip-gate.md`.

### Command routing (if the tool supports commands/workflows)

Prefer an installed command/workflow entry point over ad-hoc skill choice; treat a command file as an
*orchestration contract*. If none matches, use the most specific skill and **say so**.

### Workflow defaults

Spec/design and plan approval stay human gates; these defaults only remove the prompts after them
(aip workflows and skills installed).

- Route by request: a feature → `workflow-feature`; a bugfix → `workflow-bugfix`.
- Execution: skill `plan-execution` (a task loop with a per-task review, except small tasks and inline mode); it asks how to run (subagent per
  task or inline) before each execution and remembers the answer as a suggestion.
- Finishing the branch: default to "Keep the branch as-is"; merge or push only after the human
  confirms. With `autonomy.mergeLocal: true` in `.claude/aip-gate.json` (ignored when git tracks that file) approving the diff confirms the local merge; a push is always asked.

#### Docs location and format

- Write the spec to `docs/requests/<yyyy-mm-dd>-<slug>/design.md` (skill `engineering-spec-writing`) and the plan to `plan.md` in the same folder (skill `engineering-plan-writing`).
- Resume a change that already has a folder: read `design.md`, `plan.md` and the ledger `.aip/runs/<request>/<part>/progress.md`; never create a second folder, design or plan for it.
- Knowledge that outlives the change → propose it to long-term memory (a human updates it). AC format, `check-request.mjs`, living specs, memory table: skill `artifact-templates`, `references/docs-conventions.md`.

### Agents in CI and Parallel agents

- Agents in CI (`claude -p` with `--permission-mode dontAsk`, explicit `--allowedTools`, `--max-turns`, `--max-budget-usd`; read-only tokens; protected environment for push): skill `using-aip`, `references/agents-in-ci.md`.
- Several agents at once (one worktree per part, disjoint files, `merge --no-ff`; clean up with `git worktree remove`, never `rm -rf`): skill `git-worktree`, `references/parallel-agents.md`.

### Model and session routing
| Tier | Work | Default model | Step up when |
|---|---|---|---|
| Mechanical subagent | docs, run-log/ledger updates, lint/format fixes, renames, mock data, running check scripts, summarizing test logs, conflict-free merges, broad repo search | `haiku` (call-time parameter) | `haiku` got it wrong once → `sonnet` |
| Logic subagent | implement, write tests, fix, regular review, spec/plan, semantic conflicts | `sonnet` (frontmatter) | `sonnet` failed twice on the same task → `opus` |
| Deep subagent | whole-phase review, pre-release security review, hard root-cause debugging, design | `sonnet`; `opus` via call-time parameter (effort `high`) except design | as above, or the user allows it |
| Execution session (one phase/branch) | orchestrates the subagents of one work package | `sonnet`, chosen at session creation | design-heavy or hard-debug package → `opus` at creation |
| Root orchestration session | hands work between sessions, batches questions for the user | `sonnet`, chosen at session creation | design, whole-phase review, security review, hard debug → new `opus` session |

- Choose model and effort when creating a session or calling a subagent; never switch model on a session that already has context, hand off to a new session instead. Other tools: ignore model names, apply the session and messaging rules.
- One session handles one work package; when it is done, or context passes ~40% (soft) / ~60% (hard) of the window ([Inference] team heuristics), write `handoff.md` and open a new session.
- Do not message only to announce or check in; a child session reports only when a task is done, it is blocked, or the user must decide.
- Parallelize only between parts, never inside a part, and only tasks independent in files and each large enough (tightly coupled coding runs sequentially); when the next step depends on a subagent's result, run it in the foreground.
- Effort defaults, model order, monitoring, long sessions and sources: skill `plan-execution`, `references/model-routing.md`.

### Language

- User-facing output in **Vietnamese** with correct UTF-8 diacritics: PR/MR descriptions, release
  notes, user docs, commit bodies.
- Commit header stays `type(scope): summary`; follow the repo's existing header language.
- Code identifiers, this baseline file, and config keys stay in **English**.

### Definition of Done (affirm before claiming complete)

- Relevant files were read before editing.
- Edits are limited to the requested scope; unrelated work preserved.
- Validators/tests ran after any code/config/structure/doc change (state results); skipped checks
  and residual risk reported.
- Conflicts, assumptions, and uncertainty surfaced.
<!-- AI-ENGINEERING:END AGENTS_BASELINE -->
