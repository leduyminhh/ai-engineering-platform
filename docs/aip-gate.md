# Configuring `.claude/aip-gate.json`

> Tiếng Việt: xem [aip-gate_VI.md](aip-gate_VI.md).

This file tunes the `core` plugin hooks per project: permission mode, the Stop gate, MCP filtering, what gets injected at
session start, and how much `plan-execution` asks. This page lists every key in one place and gives a ready-to-copy JSON
template for each mode. The detailed hook rules (H1–H6, path resolution) live in the **Hooks** section of
[README.md](../README.md#hooks).

## Where the file lives and how it is read

- Path: `<git-root>/.claude/aip-gate.json`. There is no global copy and no inheritance from parent directories. Outside a
  git repo the hooks read no file.
- In a worktree: the hooks read the file at the worktree root first, then fall back to the main repo. A worktree file
  that exists but is broken (invalid JSON, not an object) counts as no configuration; it does not fall back.
- Each key has a trust level:
  - **untracked**: a loosening key. It only takes effect when git does **not** track the file. A committed file (which
    may come from a clone you have not reviewed) makes the key fall back to its default.
  - **any**: a tightening or neutral key; it applies even from a committed file.
- Add `.claude/aip-gate.json` to `.gitignore`. `aip mode status` and `aip autonomy status` print the file's git state and
  an ignored-keys line when some key has no effect.
- Do not let an agent edit this file with Write/Edit: the hook asks in `guarded` and denies in `confined` and `open`.
  Use `aip mode`, `aip autonomy`, or edit it yourself.

## Keys

| Key | Type | Trust | Default | Effect |
|---|---|---|---|---|
| `mode` | string | untracked | `guarded` | `"guarded"`, `"confined"` or `"open"` (sections below). Old names still work: `"ask"` is `guarded`, `"full"` is `confined`. Missing, or anything else (`"bypass"`, wrong case), is `guarded`. |
| `fullKeep` | array | untracked | `["push"]` | Gates that stay denied in `confined` mode (not asked: the hook denies them). Only `"push"` exists today. `[]` opens everything; a non-empty array with no recognised item (typo `"Push"`) keeps the default. No effect in `open`. |
| `fullRoots` | array | untracked | `[]` | In `confined` mode, absolute directories outside the project with read, write and delete. No effect in `open`. |
| `fullReadRoots` | array | untracked | `[]` | In `confined` mode, absolute directories with read only. No effect in `open`. |
| `fullPaths` | array | untracked | `[]` | In `confined` mode, per-directory permissions: `[{"path": "<absolute>", "allow": ["read","write","delete"]}]`. No effect in `open`. |
| `allowEnvFiles` | boolean | untracked | `false` | `true` stops blocking/asking on env files (`.env*`, `*.env`, `.envrc`). Key files and `credentials*` stay blocked. |
| `stopGate` | boolean | untracked | on | `false` turns off the Stop gate (blocks once when code was edited but no test/lint/build ran). |
| `testCommands` | array | untracked | no extra patterns | Extra regexes the Stop gate accepts as the project's test command, e.g. `"^make test\\b"`. Invalid regexes are skipped. |
| `exemptAgents` | array | untracked | `["data-migration-writer"]` | Agents the Stop gate never blocks on `SubagentStop`. |
| `autonomy` | object | untracked | `{mergeLocal: false, cleanup: false, partRunner: "session", planRunner: "subagent"}` | How much the `plan-execution` flow asks. Not a tool permission; no hook enforces it. |
| `mcpAllow` | array | any | no filter | Only listed MCP servers are allowed. Ignored while `confined` or `open` is in effect. |
| `mcpDeny` | array | any | no filter | Listed MCP servers are denied. Wins over `mcpAllow` and stays in `confined` and `open`. |
| `bootstrapInject` | boolean | any | on | `false` skips the skill-first rule at session start. |
| `handoffInject` | boolean | any | on | `false` skips loading `handoff.md`. |
| `ledgerInject` | boolean | any | on | `false` skips loading the tail of `.aip/runs/*/*/progress.md`. |
| `resumeWarn` | boolean | any | on | `false` drops the warning on a cold resume or fork. |
| `bashChainWarn` | boolean | any | on | `false` turns off the `&&` warning that `guard-bash` adds to Bash commands (it never blocks). |
| `handoffPath` | string | any | auto-discovered | A `.md` file inside the session cwd to use as the handoff. Paths outside cwd or non-`.md` files are ignored. |
| `handoffMaxAgeHours` | number | any | `24` | Maximum age of the handoff and ledger that get loaded. |
| `statusStaleMinutes` | number | any | `30` | Minutes of silence before `aip status` marks a part as silent too long. |
| `handoffAuto` | boolean | any | on | `false` stops the `Stop` and `PostToolUse` hooks from writing a draft `handoff.md` when the context passes `handoffAutoTokens`; they then only suggest `aip handoff`. |
| `handoffAutoTokens` | number | any | `250000` | Context size, in tokens, that triggers the draft. An integer of at least `50000`; any other value means the default. |
| `agentModelGuard` | string | any | `"once"` | `"once"`: deny an `Agent`/`Task` call without `model` once per session and `subagent_type`. `"deny"`: deny every time. `"off"`: no guard. Any other value means `"once"`. It never asks. |
| `agentModelTypes` | array | any | `[]` | `subagent_type` values the guard covers in addition to a missing one and `general-purpose`, for example `["Explore"]`. Non-string items are ignored. |
| `modelHint` | boolean | any | on | `false` skips the one-line reminder at session start that a session opened on Opus should use Sonnet (shown only when `source` is `startup`, the payload `model` contains `opus`, and `bootstrapInject` is not `false`). Whether the SessionStart payload carries `model` is [Unverified]; without it the hook stays silent. |

MCP server names are `<server>` or `plugin:<plugin>:<server>`, matched case-sensitively.

## Handoff draft and Agent model guard

**Handoff draft.** When the last assistant turn in the transcript (the last 512 KiB are read) shows a context of at least `handoffAutoTokens`, the hooks write `.aip/runs/<request>/handoff.md` once per session. The draft is built from the newest open ledger and from git only: it never contains transcript text, and it is at most 3,000 characters. An open ledger is one without `Plan: complete` or `Part: complete` that was modified within `handoffMaxAgeHours`. Nothing is written when there is none or when `.aip/` does not exist (the hook never creates it); the hook then only suggests `aip handoff`. A `handoff.md` younger than `handoffMaxAgeHours` is never overwritten, and the hook stays silent in that case. The `Stop` hook checks at the end of a turn; the `PostToolUse` hook checks at most once every 30 seconds per session, because a long autonomous run never reaches `Stop`. Neither hook blocks or stops the model. The default of 250,000 comes from a simulation on 13 local sessions in the request's `design.md` [Inference: a cost model with assumed cache-write prices, not a measured saving]. Turn it off with `{"handoffAuto": false}`; change the size with `{"handoffAutoTokens": 300000}`. `aip handoff [--request <slug>] [--print] [--force]` writes the same draft on demand.

**Agent model guard.** A subagent started without `model` inherits the session model, often the most expensive one. The `PreToolUse` hook for `Agent` and `Task` denies such a call once per session and `subagent_type` (a missing `subagent_type` counts as `general-purpose`), with a reason that tells the model to repeat the call at once with `model` and not to ask the user. The repeat without `model` passes, which is the way out when the tool reports an error for `model`. Agents from plugins (for example `backend:backend-fixer`) are not covered by default; add other types in `agentModelTypes`. `open` mode in effect turns the guard off. Set `{"agentModelGuard": "off"}` to remove it.

## Bash `&&` warning

`guard-bash` warns, and never blocks, when a Bash command joins steps with a top-level `&&` (for example `cd x && ls`).
The warning is passed to the model as `additionalContext` [Unverified: not yet checked in a live session], so it does not
stop the command or ask the user. The hook counts only an `&&` outside quotes, heredocs, `$( )`, `( )` and the body of an
`if`/`for`/`while`/`case`/`{ }` block (even on one line), and skips `[[ … ]]`; `a || b && c` still counts. A simple heredoc
(`cat` or `tee` with a quoted delimiter, and no `$(`, `${`, `$[`, `$'` or open quote anywhere in the command) has its body
skipped; otherwise the scan stops at the line that opens the heredoc, so commands after it are not checked (for example
`git commit -m "$(cat <<'EOF' … EOF)" && ls` gets no warning). The hook stays silent when it already returns `ask` or `deny`, for commands over 20,000
characters, and on an internal error. It applies to the `Bash` tool only, not PowerShell. Turn it off with:

```json
{"bashChainWarn": false}
```

## The three modes

Switch with `aip mode guarded|confined|open|status`. The command always writes the new name; `guarded` removes the `mode`
key and keeps the others. `aip mode ask` and `aip mode full` still run as aliases. `aip mode status` prints the
effective mode, its one-line meaning (the sentences below) and, when the file still uses an old name, a hint to rerun
`aip mode <new name>`.

`confined` and `open` take effect only when **all three** hold:

1. `aip-gate.json` has `"mode": "confined"` or `"mode": "open"` (`"full"` counts as `confined`).
2. The session runs with `permission_mode` `bypassPermissions` (start `claude --permission-mode bypassPermissions` or set
   it in your user settings; project settings cannot turn on bypass).
3. Git does not track `aip-gate.json`.

If any one is missing, the hooks behave as `guarded`. In a `confined` or `open` project with a non-bypass session,
`guard-bash` asks on `git push`, `curl`, `wget`, `kubectl apply`, `terraform apply` and `helm upgrade` itself, because the
`ask` rules in `settings.json` were removed. When a session starts in such a project the hook prints one line,
`aip: mode hiệu lực = <mode> (nguồn <file>)`, so you can see which mode the file asks for; it cannot tell whether the
session is in bypass.

For the file tools (Read, Grep, Edit, Write, MultiEdit, NotebookEdit) the mode that decides is the stricter of the mode of the
cwd's config and the mode of the config in the directory of the target file (`guarded` > `confined` > `open`). A target
directory without a config inherits the cwd's mode; a nested repo with its own config that is not `open` tightens it.

## `guarded` mode (default)

Risky actions ask the user.

Every gate runs: ask on a push to a protected branch or a force push, deny `commit -m` with non-ASCII text, deny/ask on
secret files, keep the agent's `writeScope`, apply `mcpAllow`/`mcpDeny`. An agent that runs `aip mode <name>` is asking to
rewrite `aip-gate.json`, so the hook asks. `.claude/settings.json` keeps the `deny`/`ask` rules generated by
`aip init --full`. No `aip-gate.json` is needed; create one only to tune other keys.

A `guarded` template that tunes the Stop gate, MCP and session-start loading:

```json
{
  "testCommands": ["^make test\\b", "^pnpm vitest\\b"],
  "mcpDeny": ["plugin:playwright:playwright"],
  "handoffMaxAgeHours": 48
}
```

Back to `guarded` from the other modes: `aip mode guarded` (removes the `mode` key, keeps the others).

## `confined` mode

Never asks: work inside the fence passes, work outside it is denied.

One exception, in the file tools only: if the target file is in a nested repo whose own `aip-gate.json` is `guarded`, the
stricter mode wins and `guard-files` applies the `guarded` rules there: it asks before a write to a permission config
file and denies secret files. The cwd's root fence still applies on top.

For a project you trust, so an agent can run unattended without a prompt hanging the session. It needs the three
conditions above. The fence is the roots and the keys `fullKeep`, `fullRoots`, `fullReadRoots`, `fullPaths`. This is
the old `full` mode with every `ask` turned into a `deny`.

While in effect:

- Dropped: the non-ASCII `commit -m` deny, the secret-file deny/ask inside the roots, `mcpAllow`.
- Kept: the agent's `writeScope`, `mcpDeny`, the Stop gate, session-start loading.
- Root confinement (a heuristic, not a sandbox): the roots are the project root (plus the main repo root in a worktree),
  the session `scratchpad_dir`, `<tmpdir>/claude` and `fullRoots`. The `<tmpdir>/claude` directory itself is always
  blocked.
- Denied, each with a reason that says how to open it (a `Mở:` sentence; a write outside the roots ends in `Cần mở rộng → …` instead, and the `<tmpdir>/claude` directory itself has no way to open):
  - a push to a protected branch, a force push, or a push to an unknown branch while `fullKeep` has `"push"` (remove it
    from `fullKeep`, push yourself, or use `open`);
  - writes outside the roots (the reason lists the roots that have the missing permission and points to `fullPaths` or
    `fullRoots`);
  - reads outside the read grants (`fullReadRoots`, `fullPaths`): this covers the file tools Read/Grep and the source of
    `cp`/`Copy-Item`, not other Bash reads such as `cat` (see Limits); paths that cannot be resolved (`$VAR`, `~`, odd
    globs); a command that mentions a secret file outside the roots; a command with more than 1000 segments; a hook
    internal error;
  - writes to `.claude/aip-gate.json` or `.claude/settings*.json`, and `aip mode <name>` run by an agent (change the file
    yourself or run `aip mode` yourself).
- Not changed: an MCP call when `aip-gate.json` is broken still asks (the hook does not know the mode), and
  `start_session` without `model` is still denied.

Turn it on with `aip mode confined`. It writes `"mode": "confined"` (keeping other keys) and replaces
`.claude/settings.json` with `{"permissions":{"deny":[],"ask":[]}}` only when that file is byte-identical to the
aip-generated one; otherwise it leaves the file alone and lists the aip rules you have to remove. Check with
`aip mode status`.

### Minimal `confined` template

Pushes to protected branches and force pushes are denied; work stays inside the project:

```json
{
  "mode": "confined"
}
```

### Unattended `confined` template

Opens pushes, allows writes to one extra output directory, reads a data directory and `.env`, and raises
`plan-execution` autonomy (approving G3 means a local merge, merged branches are cleaned up):

```json
{
  "mode": "confined",
  "fullKeep": [],
  "fullRoots": ["E:/work/shared-out"],
  "fullReadRoots": ["E:/datasets"],
  "fullPaths": [
    { "path": "E:/cache", "allow": ["read", "write"] },
    { "path": "E:/scratch", "allow": ["read", "write", "delete"] }
  ],
  "allowEnvFiles": true,
  "autonomy": {
    "mergeLocal": true,
    "cleanup": true,
    "partRunner": "subagent",
    "planRunner": "subagent"
  }
}
```

Notes on `fullPaths`:

- `path` must be absolute; invalid entries (relative `path`, non-array `allow`) are silently dropped.
- The three permissions are independent: `write` does not imply `read`, `delete` does not imply `write`. Entries with the
  same `path` only add permissions.
- `Read`/`Grep` need `read` (missing: deny); `Write`/`Edit` need `write` (missing: deny); `rm` and the source of `mv`
  need `delete`.
- Secret-looking files are exempt only in a directory that has all three permissions.

You can set `autonomy` with a command instead of editing: `aip autonomy high` writes `mergeLocal`, `cleanup` and
`partRunner`; `aip autonomy safe` removes them. It is independent of `aip mode` and needs no bypass.

## `open` mode

Never asks, no fence: only writes to permission config files, `writeScope` and `mcpDeny` still block.

It needs the same three conditions as `confined`. Use it only where you accept that a bypass session can read and write
anywhere, read secret files and push protected branches without a prompt; a VM, a container or WSL2 is the sane place.

While in effect:

- Dropped: everything `confined` drops, plus the push gate, root confinement, the `<tmpdir>/claude` block, the secret-file
  deny for key files and `credentials*`, the `start_session` without `model` deny, and `mcpAllow`. `fullKeep`, `fullRoots`,
  `fullReadRoots` and `fullPaths` have no effect (`aip mode status` says so when they are present).
- Kept: `mcpDeny`; the agent's `writeScope` (it only blocks the file tools Edit/Write/MultiEdit/NotebookEdit, not Bash);
  the Stop gate; session-start loading.
- Denied (never asked): writes to `.claude/aip-gate.json` and `.claude/settings*.json` (file tools and Bash), writes to a
  plugin's `hooks/scope-lock.json` with the file tools only, and `aip mode <name>` run by an agent, because `mcpDeny` and
  `writeScope` are read from those files. A Bash write to `scope-lock.json` passes (`echo x > …/hooks/scope-lock.json`),
  so `writeScope` can be switched off for a later session with a plain Bash command. `aip mode status` and reading those
  files pass.
- Not changed: an MCP call when `aip-gate.json` is broken still asks.

Turn it on with `aip mode open`; it prints the warning, handles `settings.json` like `confined` does, and you go back with
`aip mode guarded`.

### Minimal `open` template

```json
{
  "mode": "open"
}
```

## Commit gate for `core:git-workflow`

- Scope: `guard-bash` denies `git commit`, `merge`, `revert` and `cherry-pick` (Bash or PowerShell; a word `--abort`, `--quit` or `--skip` after the subcommand lets it pass, `--continue` does not) until the session or the calling subagent has invoked skill `core:git-workflow`.
- Mark: `mark-git-workflow.mjs` writes it on a `Skill` call or a `/git-workflow` command expansion into `os.tmpdir()/aip-git-workflow/`, not the working tree; marks are per session and per subagent, so a subagent must invoke the skill itself.
- Compact and clear: `SessionStart` with source `compact` or `clear` deletes every mark of the session, so `core:git-workflow` must be invoked again; `resume` and `fork` keep them.
- Mode: with `open` (only under the three conditions above) this `core:git-workflow` gate is skipped; `guarded` and `confined` both apply it. The gate also lets the command through when the hook input has no `session_id` or on an internal error, including a mark directory that cannot be read. It is a process gate, not a security boundary: git aliases, `$GIT commit` and `git pull` creating a merge commit are not caught.

## Limits

The hooks are regex gates, not a sandbox: symlinks, `sed -i`, `find -delete` and programs that write files themselves are
not classified by permission. Native Windows has no sandbox, so "inside the project" is only hook configuration. For real
isolation use WSL2, a VM or a container. The full list is under **Limits / residual risk** in
[README.md](../README.md#hooks).

Limits specific to `confined` and `open`:

- Spotting `aip mode` and writes to the config files in `guard-bash` is heuristic. A script an agent writes
  (`node x.mjs`), or a trick with shell escapes, still gets through, so an agent in a bypass session can still change the
  mode. The hooks are not a boundary against a hijacked agent. The recognizer also does not see these writes to the config
  files, none of them a script the agent wrote: `cp -r <source>/.claude .`, `mv <source>/.claude .claude`, `rsync … .claude/aip-gate.json`, `install … .claude/aip-gate.json`, `dd of=.claude/aip-gate.json`, `git restore --source=<rev> -- .claude/aip-gate.json`, `tar -C .claude …` and `ln -s … .claude/aip-gate.json`. Extending `writeTargets` would change `guarded` behavior, so it
  belongs in a separate request. NTFS 8.3 short names (`.claude\AIP-GA~1.JSO`, `SETTIN~1.JSO`) get past the config-file check in
  all three modes. In `open`, `hooks/hooks.json` and the guard scripts in the plugin tree (`hooks/scripts/guard-*.mjs`) can
  be written with the file tools (only `scope-lock.json` is blocked).
- `writeScope` blocks only the file tools, not Bash in a subagent. In `open`, `guard-bash` does not know
  `hooks/scope-lock.json`, so a plain Bash write to it passes and can disable `writeScope` for a later session. A junction or symlink to the `.claude` directory gets
  through because paths are not resolved with realpath.
- In `open`, an internal error lets the call through, `mcpDeny` of `guard-mcp` included when the error comes after the mode
  check.
- Two findings of the independent security review were left unfixed on purpose: an agent that sets
  `bypassPermissions` for itself or a child session through the app's MCP tool [Unverified: not checked whether the app
  forces approval], and an untracked `aip-gate.json` the user did not write (tarball without git, a stranger's
  `.gitignore`, an install script), which still meets the third condition.
- Claude Code may still ask for some delete commands on important paths even when a hook returns nothing [Unverified: per
  Claude Code docs, not measured]; "never asks" is true of the aip hooks only.
