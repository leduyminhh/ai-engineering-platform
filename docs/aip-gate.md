# Configuring `.claude/aip-gate.json`

> Tiếng Việt: xem [aip-gate_VI.md](aip-gate_VI.md).

This file tunes the `core` plugin hooks per project: permission mode, the Stop gate, MCP filtering, what gets injected at
session start, and how much `plan-execution` asks. This page lists every key in one place and gives a ready-to-copy JSON
template for each mode. The detailed hook rules (H1–H6, path resolution) live in the **Hooks** section of
[README.md](../README.md#hooks).

## Where the file lives and how it is read

- The hooks read three layers, from the lowest priority to the highest: the global file `<home>/.claude/aip-gate.json`,
  the `scopes` entries of that file that contain the directory (shallow to deep), and the project file below. See
  [Global file and scopes](#global-file-and-scopes) for the global file, the merge rules and the trust model.
- Project path: `<git-root>/.claude/aip-gate.json`. Outside a git repo the hooks read no project file; the global file and
  matching scopes still apply. A file in a parent directory is never read.
- In a worktree: the hooks read the file at the worktree root first, then fall back to the main repo. A worktree file
  that exists but is broken (invalid JSON, not an object) counts as no configuration; it does not fall back.
- Each key has a trust level:
  - **untracked**: a loosening key. In the project file it only takes effect when git does **not** track the file. A
    committed file (which may come from a clone you have not reviewed) makes the key fall back to its default. The
    global file and `scopes` entries are trusted for these keys (except top-level `mode` in the global file).
  - **any**: a tightening or neutral key; it applies even from a committed file.
- Add `.claude/aip-gate.json` to `.gitignore`. `aip mode status` and `aip autonomy status` print the file's git state and
  an ignored-keys line when some key has no effect.
- Do not let an agent edit this file with Write/Edit: the hook asks in `guarded` and denies in `confined` and `open`.
  The global file is covered the same way (path ending in `.claude/aip-gate.json`).
  Use `aip mode`, `aip autonomy`, or edit it yourself.

## Global file and scopes

Use the global file for settings that cover several projects, for example a folder that holds several repos but is not
a repo itself. A scope gives one absolute directory its own keys.

### Where the global file lives

- Path: `<home>/.claude/aip-gate.json`, where `<home>` is `os.userInfo().homedir`, the home directory of the account profile.
- It is not read from `HOME`, `USERPROFILE` or `CLAUDE_CONFIG_DIR`. A repo can set those through the `env` key of a
  committed `.claude/settings.json` and point the global file at a file inside that repo. [Unverified: not measured whether
  the `env` key of a project settings file reaches hook processes.] On Windows, with `USERPROFILE` and `HOME` set to
  `C:\evil`, `os.homedir()` returned `C:\evil` and `os.userInfo().homedir` returned the profile path (spike of 2026-12-18,
  [design](../docs/requests/2026-12-18-aip-gate-layered/design.md) §1). [Unverified on POSIX: the Node docs say
  `os.userInfo()` reads the passwd entry; not measured.]
- Consequence: if you set `CLAUDE_CONFIG_DIR`, the global file still goes in `<home>/.claude/`.
- A missing global file means no global layer. A broken one (not a JSON object) stops `aip permissions` and `aip mode` with
  exit 1 and no key from the global file or any scope applies; `guard-mcp` then asks, as it does for a broken project file.

### Format

The global file takes the same keys as the project file, plus `scopes`:

```json
{
  "mcpDeny": ["plugin:data:hex"],
  "scopes": {
    "E:/Work/DAPS": { "allowEnvFiles": true },
    "E:/Work/deploy/FIS/envNew": { "allowEnvFiles": true }
  }
}
```

`mode` at the top level of the global file is ignored (the status line reads `tầng global không nhận mode`). Inside a
scope, `mode` works, so a scope can set `confined` or `open` for its folder.

Scope rules:

- A scope key is an absolute path. On Windows it must start with a drive letter: `E:/Work/DAPS` is valid, while `/Work/DAPS`
  and the MSYS form `/e/Work` are ignored, not guessed. Keys that start with `~`, are UNC paths, or contain `$` or a
  backtick are ignored.
- Two keys that are the same after normalization (slashes, case on Windows, trailing slash) are both ignored.
- A value that is not an object is ignored. A `scopes` object inside a scope is ignored.
- Ignored entries are listed by `aip permissions status` under `Khoá bị bỏ qua`.
- A scope applies to a directory that equals its key or sits below it, compared segment by segment: `E:/Work/DAPS` does
  not match `E:/Work/DAPS2`. Paths are not resolved with realpath (see Limits of the global file).

### Layers and merge

For a directory `d`, the layers apply in this order, lowest priority first: the top level of the global file, the matching
scopes from the shallowest to the deepest, and the project file (only when `d` is inside a git repo). A key with the wrong
type is ignored in its own layer and the layer below applies.

| Keys | How the layers combine |
|---|---|
| `mode`, `allowEnvFiles`, `stopGate`, `bootstrapInject`, `handoffInject`, `ledgerInject`, `resumeWarn`, `bashChainWarn`, `handoffAuto`, `modelHint`, `handoffPath`, `handoffMaxAgeHours`, `statusStaleMinutes`, `handoffAutoTokens`, `agentModelGuard` | The nearest layer that sets the key wins. A project file can override a scope in either direction. |
| `autonomy` | Per field: each field takes the nearest layer that sets it. |
| `fullRoots`, `fullReadRoots`, `fullPaths`, `mcpDeny` | Union of all layers: no layer removes an entry another layer added. |
| `mcpAllow` | Intersection of the layers that set it: a higher layer can only narrow the list. When two layers set lists with nothing in common, no server is allowed. |
| `fullKeep`, `testCommands`, `exemptAgents`, `agentModelTypes` | The whole array from the nearest layer that sets it. |
| `scopes` | Read only from the global file. |

The status output shows where each value came from. Example, from a fixture with the global file above, a scope `D` with
`allowEnvFiles: true` and `fullRoots: ["R1"]`, and a project file in `D/be` (not tracked by git) with
`mode: "confined"`, `fullRoots: ["R2"]` and `mcpDeny: ["b"]`, run from `D/be` with `aip permissions status`:

```text
Gate hiệu lực tại <D>/be
  mode = "confined" [project <D>/be/.claude/aip-gate.json]
  allowEnvFiles = true [scope <D>]
  fullRoots = ["<R1>","<R2>"] [scope <D> + project]
  mcpDeny = ["a","b"] [global + project]
```

When the project file is tracked by git, the status adds `Khoá bị bỏ qua: mode [project: đang được git theo dõi], fullRoots [project: đang được git theo dõi]`
and the `mode` line disappears from the block.

### Trust model

| Layer | `untracked` keys (loosening) | `any` keys |
|---|---|---|
| Global file | Trusted, except top-level `mode` (ignored) | Trusted |
| Scope | Trusted | Trusted |
| Project file | Trusted only when git does not track the file. Tracked, or git cannot tell, drops the key so a lower layer applies. | Trusted |

Why the global file is trusted: it sits in the Claude config folder of the account profile. Whoever can write there can
already edit `<home>/.claude/settings.json` (add hooks, add `allow` rules), so the global file adds no new permission for
that writer. Git is not consulted for it: `~/.claude` can be a dotfiles repo of its own.

Why a scope is trusted: it is written by the account owner in the global file. A repo cloned under a scope inherits the
scope's rights (see Limits of the global file).

When the project file inside a repo is broken (invalid JSON or not an object, in the worktree or in the main repo), or
git fails while locating the repo root although a `.git` exists above, the hooks also drop the `untracked` keys of the global file and the scopes, so a
broken project file never lets a scope loosen permissions (the broken-file case is covered by
`test/contract/99-gate-layered-hooks.contract.mjs`; the git-failure case is read from code). When the file is valid but
`git ls-files` cannot tell whether it is tracked, only the project file's `untracked` keys are dropped; the global and
scope keys stay. `aip permissions` and `aip mode` stop with exit 1 on a broken project file instead.

### allowEnvFiles for each file a command names

`allowEnvFiles` is looked up where the file is, not only in the working directory. For each env-looking file a Bash or
PowerShell command names, the hook checks `allowEnvFiles` in that file's directory. So `cat DAPS/be-admin-management/.env`
run from a parent folder is allowed when `E:/Work/DAPS` is a scope with `allowEnvFiles: true`.

In `guarded`, each case below asks. In `confined` the root rule decides instead (a secret file outside the roots is
denied). In `open` the env-file check does not run.

- A UNC path, a variable, `~` or a path the hook cannot resolve asks.
- More than four different directories in one command ask (the cap bounds the git calls).
- A wildcard is decided by `allowEnvFiles` in the folder before its first wildcard part (`cat */.env` in the working
  directory, `cat ../*/.env` in the parent). A wildcard part after which `..` can appear (`.*`, `*/..`) asks.
- Every other path in the same command counts too: `git -C ../x show HEAD:.env`, `tar -C ../x`, `find ../x -name .env`
  and `grep -r KEY ../x --include=.env` need `allowEnvFiles` in `../x` as well. Bash braces (`{../x,.}/.env`) are
  expanded and each branch is checked.
- Key files and `credentials*` are blocked as before.

### Limits of the global file

- A repo cloned under a scope gets the scope's `allowEnvFiles`, `fullRoots` and the other loosening keys. Keep scopes as
  narrow as you can. The hooks do not block a broad scope such as `E:/` by code.
- A script an agent writes (`node x.mjs`) can still change the global file, and then every project is affected. The hooks
  are not a boundary against a hijacked agent.
- Paths are not resolved with realpath. A junction or symlink inside a scope that points outside it is treated as inside.
  NTFS 8.3 names (`DAPS~1`) do not match a scope and fall back to asking.
- A project file that is untracked but was not written by you (a tarball, an install script) still passes the third
  condition of `confined`/`open`, as noted in the Limits section below.
- A wildcard or recursive search (`cat */.env`, `grep -r --include=*.env .`) is decided by `allowEnvFiles` in the folder
  it starts from. A nested repo under a scope with `allowEnvFiles: false` is checked only for
  paths that name it explicitly.
- A junction or an 8.3 short name (`CLAUDE~1`) that points to `.claude` gets past the config-file check in all three
  modes, as in the Limits section at the end of this page.
- `guard-bash` does not cache the `allowEnvFiles` lookup per repo root within one call. The cost is bounded only by the
  cap of 4 directories: a command that names env files in more than 4 directories asks.
- `aip status` does not read the global file or scopes. It reads the project file only.
- `aip mode status` prints a `git:` line that says the `mode` key is ignored when the cwd is outside a git repo, even when
  the mode comes from a scope. The scope's mode is in effect; the line is misleading (read from `cli/lib/mode.mjs`, not run).
- `aip permissions sync` and `aip init --full` look at `allowEnvFiles` of the project file only. A `settings.json` with a
  `Read(.env)` deny keeps it when a scope sets `allowEnvFiles: true`; `aip permissions status` prints a line that says so.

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
| `scopes` | object | global only | none | Only in the global file (`<home>/.claude/aip-gate.json`): per-directory keys, see [Global file and scopes](#global-file-and-scopes). Ignored in the project file. |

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
3. The layer that sets `mode` is trusted: a `scopes` entry always is; the project file must not be tracked by git (see
   [Trust model](#trust-model)).

If any one is missing, the hooks behave as `guarded`. In a `confined` or `open` project with a non-bypass session,
`guard-bash` asks on `git push`, `curl`, `wget`, `kubectl apply`, `terraform apply` and `helm upgrade` itself, because the
`ask` rules in `settings.json` were removed. When a session starts in such a project the hook prints one line,
`aip: mode hiệu lực = <mode> (nguồn <file>)` (or `(nguồn scope <dir>)` when a scope sets the mode), so you can see which mode the configuration asks for; it cannot tell whether the
session is in bypass.

For the file tools (Read, Grep, Edit, Write, MultiEdit, NotebookEdit) the mode that decides is the stricter of the mode of the
cwd's config and the mode of the config in the directory of the target file (`guarded` > `confined` > `open`). A target
directory without a config inherits the cwd's mode; a nested repo with its own config that is not `open` tightens it.

## `guarded` mode (default)

Risky actions ask the user.

Every gate runs: ask on a push to a protected branch or a force push, deny `commit -m` with non-ASCII text, deny/ask on
secret files, keep the agent's `writeScope`, apply `mcpAllow`/`mcpDeny`. An agent that runs `aip mode <name>` is asking to
rewrite `aip-gate.json`, and one that runs `aip permissions sync` is asking to rewrite `settings.json`, so the hook asks
in both cases. `.claude/settings.json` keeps the `permissions` block generated by `aip init --full` (`allow`, `deny` and
`ask` rules plus the native keys, see [Permission policy](#permission-policy-and-aip-permissions)). No `aip-gate.json` is needed; create one only to tune other keys.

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
  - writes to `.claude/aip-gate.json` or `.claude/settings*.json`, and `aip mode <name>` or `aip permissions sync` run by
    an agent (change the file yourself or run the command yourself).
- Not changed: an MCP call when `aip-gate.json` is broken still asks (the hook does not know the mode), and
  `start_session` without `model` is still denied.

Turn it on with `aip mode confined`. It writes `"mode": "confined"` (keeping other keys) and replaces
`.claude/settings.json` with `{"permissions":{"deny":[],"ask":[]}}` only when that file is an aip-generated one;
otherwise it leaves the file alone and lists the aip rules you have to remove. Check with `aip mode status`.

The file is recognised as aip-generated by comparing sets, not bytes: `permissions` is its only top-level key, every
array in it (`allow`, `deny`, `ask`; a missing array counts as empty) holds exactly the rules of the current policy in any
order, and any native key present equals the value the policy declares (the default policy declares none, so with it a
native key in the file makes it hand-edited). A top-level key of yours, a rule of yours (a policy rule you moved to a
stricter array included), a `defaultMode` or a native key with another value makes it hand-edited, so the file keeps its
bytes. Besides the current policy, only the exact form written by policy version 1 counts (4 `secrets` rules, none when
`allowEnvFiles` is on; the 7 `ask` rules; no `allow`; no other key, compared as sets): `aip mode confined` or `open` still
replaces such a file. A file that only lacks some policy rules (you deleted one, say `Bash(git push *)` in `ask`) is
hand-edited and keeps its bytes. Recognition does not go through `aip permissions sync`.
`aip mode guarded` regenerates the policy only from the empty form above; it does not upgrade a version 1 file to version 2 (run `aip permissions sync` for that), and until you sync, `aip mode status` keeps printing
`đã sửa tay, còn quy tắc của aip` (internal state `custom-with-aip-rules`) for a version 1 file.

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
  plugin's `hooks/scope-lock.json` with the file tools only, and `aip mode <name>` or `aip permissions sync` run by an
  agent, because `mcpDeny` and `writeScope` are read from those files. A Bash write to `scope-lock.json` passes
  (`echo x > …/hooks/scope-lock.json`), so `writeScope` can be switched off for a later session with a plain Bash command.
  `aip mode status`, `aip permissions status` and reading those files pass.
- Not changed: an MCP call when `aip-gate.json` is broken still asks.

Turn it on with `aip mode open`; it prints the warning, handles `settings.json` like `confined` does, and you go back with
`aip mode guarded`.

### Minimal `open` template

```json
{
  "mode": "open"
}
```

## Permission policy and `aip permissions`

`core/permissions/policy.json` (version 2) is the standard permission block. `aip init --full` writes it to
`.claude/settings.json` only when that file does not exist; a file that exists is left alone and `init` prints a warning
that names the policy and `aip permissions sync`. The policy has five groups:

| Group | Action | Rules |
|---|---|---|
| `secrets` | `deny`, left out when `allowEnvFiles` is `true` | `Read(.env)`, `Read(.env.local)`, `Read(.env.production)`, `Read(.env.development)` |
| `git_push` | `ask` | `Bash(git push *)` |
| `network` | `ask` | `WebFetch`, `Bash(curl *)`, `Bash(wget *)` |
| `production_deploy` | `ask` | `Bash(kubectl apply *)`, `Bash(terraform apply *)`, `Bash(helm upgrade *)` |
| `allow` | `allow` | `Bash(ls *)`, `Bash(cat *)`, `Bash(pwd *)`, `Bash(head *)`, `Bash(tail *)`, `Bash(grep *)`, `Bash(wc *)`, `Bash(git status *)` |

`allow` holds 8 specific read-only commands. The source-policy validator (`checkPolicy`, run by the contract test, not by
`init`, `sync` or `mode`) rejects any rule in that group outside these 8; it does not inspect a user's `settings.json`.
`echo`, `find` and `git diff` are left out on purpose: [Unverified] Claude Code matches `Bash(<cmd> *)` by prefix, which
would also let write forms through (`echo … > file`, `find -delete`, `git diff --output=<file>`); this was not checked
against Claude Code. With `allowEnvFiles` off the generated block has 4 `deny`, 7 `ask` and 8 `allow` rules.

The policy can also declare four native keys, written inside `permissions` and named after Claude Code's own permission
settings: `additionalDirectories` (array of absolute paths), `blockWritesOutsideWorkingDirectories` and
`blockReadsOutsideWorkingDirectories` (booleans) and `sandbox` (an object with a boolean `enabled`). The default
`core/permissions/policy.json` declares **none** of them, so `aip init --full` writes none. [Unverified] They were not
trialled with Claude Code: whether it accepts them inside `permissions` without error, and how
`blockWritesOutsideWorkingDirectories` behaves on native Windows, are left to a separate request. The code
(`checkPolicy`, `buildClaudePermissions`, `syncSettings`, the recognition of an aip-generated file) still handles all four
when another policy declares them; a key you put in the file yourself is then kept, and a value that differs from the
policy only prints a warning. When the policy declares none, `sync` neither adds nor warns about them. The hooks do not
depend on any of the four: the path checks of `guard-bash` and `guard-files` stay as they are.

aip does **not** set `defaultMode`, `denyInsteadOfPrompting` or `disableBypassPermissionsMode`. The default mode of a
session, whether a denied action prompts, and whether bypass can be switched on are your decisions. A `defaultMode` you
add is kept by `aip permissions sync` and by `aip mode`.

### `aip permissions sync|status`

Project scope only (`-g` is rejected with exit 2; so is a missing or unknown subcommand).

- `aip permissions sync [--dry-run]` brings `.claude/settings.json` up to the policy without touching what is yours. It
  adds the policy rules that are missing, removes a policy rule that sits in a looser array than the policy says (for
  example `Bash(git push *)` under `allow`), keeps every other rule and key you wrote, and, when the policy declares native
  keys, adds one only if the file lacks it. When the file has a native key with a value different from the policy, it
  keeps your value and prints a warning. It prints, per array,
  a line `<array>: +<added> -<removed> =<unchanged>` followed by the rules (`+`, `-`, `=`), then a line per added key and
  per warning. `--dry-run` prints the same and writes nothing; a file that already matches is not rewritten.
- With no `settings.json`, `sync` creates it (the empty form `{"permissions":{"deny":[],"ask":[]}}` when `aip-gate.json`
  has mode `confined` or `open`, the full block otherwise). With the empty form already present under `confined` or
  `open`, `sync` leaves it alone and suggests `aip mode guarded` first.
- `allowEnvFiles: true` (from a file git does not track) makes `sync` expect no `secrets` rules, so it also removes
  `Read(.env)` and its three siblings from `deny`.
- Arrays rank `deny` > `ask` > `allow`. A rule you wrote with exactly the syntax of a policy rule counts as the policy's,
  but only a **looser** array than the policy's is corrected: `Bash(git push *)` in `allow` is removed from there and
  added to `ask`. A policy rule you put in a **stricter** array than the policy says (`Bash(git push *)` or `Bash(cat *)`
  in `deny`) is read as you tightening it: `sync` keeps it where it is, does not remove it and does not add it back to the
  policy's array. A copy that is still in the policy's array stays there. Write a rule differently (for example
  `Bash(ls -la *)`) to keep it out of this matching altogether. A rule that is no longer in the policy is treated as yours
  and kept. The one exception is a rule the policy declares only in the other `allowEnvFiles` variant (the `secrets` rules
  while `allowEnvFiles` is on): it is removed wherever it is.
- Errors, exit 1 and nothing written: `settings.json` is not valid JSON or not an object, one of its `allow`/`deny`/`ask`
  is not an array, `aip-gate.json` is broken, or `.claude` or the file is a symlink or junction (reported before anything
  else, also with `--dry-run` or when the file already matches).
- `aip permissions status` only reads. It prints the policy source, for each array how many policy rules are present
  (`2/7`, with the missing rules, the policy rules `sync` would remove from a looser array and the ones you already
  keep in a stricter array named), and, when the policy declares native keys, the ones the file lacks and the ones whose
  value differs. It exits 0 even when `settings.json` is missing or broken (it exits 1 when `aip-gate.json` is broken), and it never writes.
- A wrong use (unknown or missing subcommand, extra argument, `-g`) exits 2, and `--dry-run` is valid only with
  `aip permissions` and `aip sync`: `aip install --dry-run` and a bare `aip --dry-run` also exit 2.
- An agent that runs `aip permissions sync` is asking to rewrite `settings.json`: `guard-bash` asks in `guarded` and denies
  in `confined` and `open`. `status`, `--help` and a missing subcommand pass. As with `aip mode`, only a direct call
  (`aip`, `ai-engineering-platform`, `cli/index.mjs`) is recognised; a script the agent wrote still gets through. A backslash inserted into `mode`, a mode name, `permissions` or `sync`
  (`s\ync`, `op\en`) is removed when those words are compared, so it is still caught; other shell escapes are not covered (a backslash-newline inside a token and a backslash inside the binary name, `a\ip`, still get through).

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
