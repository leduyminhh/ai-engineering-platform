# Configuring `.claude/aip-gate.json`

> Tiếng Việt: xem [aip-gate_VI.md](aip-gate_VI.md).

This file tunes the `core` plugin hooks per project: permission mode, the Stop gate, MCP, what is injected at session start, and the autonomy level of `plan-execution`. The detailed hook rules (H1–H6, path resolution) are in the **Hooks** section of [README.md](../README.md#hooks).

## Quick start

| Mode | Meaning |
|---|---|
| `guarded` (default) | Risky actions ask the user. |
| `confined` | Never asks: work inside the fence passes, work outside it is denied. |
| `open` | Never asks, no fence: only writes to permission config files, `writeScope` and `mcpDeny` still block. |

`confined` and `open` take effect only when the session runs `bypassPermissions` and (in a project) the `aip-gate.json` file is not tracked by git ([The three modes](#the-three-modes)); otherwise they behave as `guarded`.

Three layers; for a single-value key the lower one wins, and list keys are merged ([Layers and merge](#layers-and-merge)) (the annotations in the blocks below are copied from the CLI help, which prints Vietnamese):

```text
  global   ~/.claude/aip-gate.json         mcpDeny, allowEnvFiles… (không có mode)
     ↓
  scope    scopes["E:/Work/DAPS"]   mode, allowEnvFiles… cho cả cây thư mục
     ↓
  project  <repo>/.claude/aip-gate.json    ghi đè scope (khoá nới quyền: chỉ khi git không theo dõi)
```

Four command patterns (replace `E:/Work/DAPS` with your folder):

```text
  1. Cả workspace nhiều repo, full quyền:   aip mode open --scope E:/Work/DAPS
  2. Một project confined, chặn push nhánh gốc:  aip mode confined          (chạy ở gốc repo)
  3. Cho đọc .env trong một thư mục:        aip permissions env on --scope E:/Work/DAPS/be-iam
  4. Xem gate hiệu lực:                     aip permissions status     aip mode scopes
```

Check, and go back to `guarded`:

```text
  aip mode status [--scope <dir>]    chế độ hiện tại và nguồn của nó
  aip mode guarded [--scope <dir>]   về hỏi như mặc định (scope: ghi guarded tường minh)
  aip mode unset --scope <dir>       gỡ hẳn scope khỏi file global
  --dry-run xem trước, không ghi; --yes/-y cần khi scope là thư mục home hoặc gốc ổ đĩa.
```

## Where the file lives and how it is read

- The three layers are read as described in [Global file and scopes](#global-file-and-scopes); the project file is `<git-root>/.claude/aip-gate.json`. Outside a git repo the hooks read no project file (the global file and matching scopes still apply), and they never read a file in a parent directory.
- Worktree: the hooks read the file at the worktree root first, then fall back to the main repo. A worktree file that is broken (invalid JSON, not an object) counts as no configuration; it does not fall back to the main repo.
- Each key has a trust level, **untracked** (loosening) or **any** (tightening or neutral). In the project file an `untracked` key takes effect only when git does **not** track the file (a committed file may come from a clone you have not reviewed, so the key falls back to its default); an `any` key still applies. Details: [Trust model](#trust-model).
- You should add this file to `.gitignore`. `aip mode status` and `aip autonomy status` print the git state and the `Khoá bị bỏ qua` line.
- An agent does not edit this file with Write/Edit: the hook asks in `guarded` and denies in `confined` and `open`. Use `aip mode`, `aip autonomy`, or edit it yourself. The global file is protected the same way (path ending in `.claude/aip-gate.json`); write it with the [commands](#configuring-with-commands).

## Global file and scopes

Use the global file for settings that cover several projects (for example a folder that holds several repos and is not a repo itself); a scope gives one absolute directory its own keys.

### Where the global file lives

- Path: `<home>/.claude/aip-gate.json`, where `<home>` is `os.userInfo().homedir`, the home directory of the account profile.
- `HOME`, `USERPROFILE` and `CLAUDE_CONFIG_DIR` are not read (with `CLAUDE_CONFIG_DIR` set, the global file is still in `<home>/.claude/`), because a repo can set them through the `env` key of a committed `.claude/settings.json` and point the global file at a file inside that repo.
  [Unverified: not measured whether the `env` key of a project settings file reaches hook processes.]
- On Windows, with `USERPROFILE` and `HOME` both set to `C:\evil`, `os.homedir()` returns `C:\evil` and `os.userInfo().homedir` returns the profile path (spike of 2026-12-18, measured again while writing this page).
  [Unverified on POSIX: the Node docs say `os.userInfo()` reads the passwd entry; not measured.]
- A missing global file means no global layer. A broken one (not a JSON object) stops `aip permissions` and `aip mode` with exit 1; no key of the global file or of any scope applies, and `guard-mcp` asks, as it does for a broken project file.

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

`mode` at the top level of the global file is ignored (the status line reads `tầng global không nhận mode`); inside a scope `mode` works, so a scope can set `confined` or `open` for its folder. Scope rules:

- A scope key is an absolute path. On Windows it must start with a drive letter: `E:/Work/DAPS` is valid, while `/Work/DAPS` and the MSYS form `/e/Work` are ignored, not guessed. A key that starts with `~`, is a UNC path, or contains `$` or a backtick is also ignored.
- Two keys that are the same after normalization (slashes, case on Windows, trailing slash) are both ignored. A value that is not an object, and a `scopes` object inside a scope, are also ignored. `aip permissions status` lists the ignored entries on the `Khoá bị bỏ qua` line.
- A scope applies to a directory equal to or below its key, compared segment by segment: `E:/Work/DAPS` does not match `E:/Work/DAPS2`. Paths are not resolved with realpath ([Limits](#limits)).

### Layers and merge

For a directory `d`, the layers apply lowest priority first: the top level of the global file, the matching scopes (shallowest to deepest), the project file (only when `d` is inside a git repo). A key with the wrong type is ignored in its own layer and the layer below still applies.

| Keys | How the layers combine |
|---|---|
| `mode`, `allowEnvFiles`, `stopGate`, `bootstrapInject`, `handoffInject`, `ledgerInject`, `resumeWarn`, `bashChainWarn`, `handoffAuto`, `modelHint`, `handoffPath`, `handoffMaxAgeHours`, `statusStaleMinutes`, `handoffAutoTokens`, `agentModelGuard` | The nearest layer that sets the key wins. The project file overrides a scope in both directions. |
| `autonomy` | Per field: each field takes the nearest layer that sets it. |
| `fullRoots`, `fullReadRoots`, `fullPaths`, `mcpDeny` | Union of all layers: no layer removes an entry another layer added. |
| `mcpAllow` | Intersection of the layers that set the key: a higher layer can only narrow the list. When two layers set lists with nothing in common, no server is allowed. |
| `fullKeep`, `testCommands`, `exemptAgents`, `agentModelTypes` | The whole array from the nearest layer that sets the key. |
| `scopes` | Read only from the global file. |

`aip permissions status` prints the source of each value, for example `fullRoots = ["<R1>","<R2>"] [scope <D> + project]`, `mcpDeny = ["a","b"] [global + project]`, `mode = "confined" [project <D>/be/.claude/aip-gate.json]`. When git tracks the project file, the `mode` line disappears from the block and the line `Khoá bị bỏ qua: mode [project: đang được git theo dõi], fullRoots [project: đang được git theo dõi]` appears.

### Trust model

| Layer | `untracked` keys (loosening) | `any` keys |
|---|---|---|
| Global file | Trusted, except top-level `mode` (ignored) | Trusted |
| Scope | Trusted | Trusted |
| Project file | Trusted only when git does not track the file. Tracked, or git cannot tell, drops the key so a lower layer applies. | Trusted |

The global file is trusted because it sits in the Claude config folder of the account profile: whoever can write there can already edit `<home>/.claude/settings.json` (add hooks, `allow` rules), so the file adds no new permission. The hook does not ask git about this file (`~/.claude` can be a dotfiles repo of its own). A scope is trusted because the account owner writes it; a repo cloned under a scope inherits the scope's rights ([Limits](#limits)).

When the project file is broken (invalid JSON or not an object, in the worktree or in the main repo), or git fails while locating the repo root although a `.git` exists above, the hooks also drop the `untracked` keys of the global file and the scopes, so a broken file never lets a scope loosen permissions (the broken-file case is covered by `test/contract/99-gate-layered-hooks.contract.mjs`; the git-failure case is read from code). When the file is valid but `git ls-files` cannot tell whether it is tracked, only the project file's `untracked` keys are dropped; the keys of the global file and the scopes stay. `aip permissions` and `aip mode` exit 1 on a broken project file.

### allowEnvFiles for each file a command names

`allowEnvFiles` is looked up in the directory of the env file the Bash or PowerShell command names, not only in the working directory: `cat DAPS/be-admin-management/.env` run from a parent folder passes when `E:/Work/DAPS` is a scope with `allowEnvFiles: true`. In `guarded` the result follows the table below; in `confined` the root fence decides instead (a secret file outside the roots is denied); in `open` this check does not run.

| Case | Result |
|---|---|
| A UNC path, a variable, `~`, or a path the hook cannot resolve | asks |
| More than four different directories in one command (the cap bounds the git calls; `guard-bash` does not cache the repo-root lookup within one call) | asks |
| A wildcard or a recursive search (`cat */.env`, `cat ../*/.env`, `grep -r --include=*.env .`) | decided by `allowEnvFiles` in the folder before the first wildcard part (`cat */.env` in the working directory, `cat ../*/.env` in the parent); a wildcard part after which `..` can appear (`.*`, `*/..`) asks; a nested repo under a scope with `allowEnvFiles: false` is checked only for paths that name it explicitly |
| Every other path in the same command (`git -C ../x show HEAD:.env`, `tar -C ../x`, `find ../x -name .env`, `grep -r KEY ../x --include=.env`, Bash braces `{../x,.}/.env`) | needs `allowEnvFiles` in `../x` as well; braces are expanded and each branch is checked |
| Key files and `credentials*` | still blocked |

## Configuring with commands

These commands write or show the `scopes` of the global file instead of hand-editing. `--scope` is an absolute directory and is no longer an alias of `-g`; `aip mode` and `aip permissions` still reject `-g` (exit 2).

- `aip mode <guarded|confined|open> --scope <dir>` writes `scopes[<dir>].mode` (a scope does not accept `ask`/`full`); `aip mode unset --scope <dir>` removes the whole entry; `aip mode status --scope <dir>` prints the exact entry, the covering scopes and the effective gate at `<dir>`; `aip mode scopes` lists the valid scopes (wrong or duplicate entries go on the `Khoá bị bỏ qua` line); `aip permissions env <on|off> --scope <dir>` writes `scopes[<dir>].allowEnvFiles`; `aip permissions help` (also `aip mode help`, `aip help permissions`).
- `--dry-run` prints the change and writes nothing. `--yes` is needed only when `<dir>` is a home directory or a drive root (the grant would cover every project below it); `unset` does not need it.
- Only the global file is written, through a temp file and a rename. Input is rejected with exit 2 by two checks. The scope-key check is shared with the hook (`scopeKeyError`): relative path, `~`, UNC, `$` or a backtick, and (on Windows) no drive letter. The CLI's own check: on Windows, 8.3 names and a segment ending in a space or a dot; the directory must exist when setting a mode or `env`, while `unset` and `status` do not require it. A global file that is broken, changed mid-write, or a symlink/junction gives exit 1 and nothing is written.
- The command prints the global file, the scope entry after the write, `Gate hiệu lực tại <dir>` and, when it loosens permissions, warnings (a repo cloned under the scope inherits the grant, `confined`/`open` need `bypassPermissions`, the hooks are not a boundary against a hijacked agent, native Windows has no sandbox: [Limits](#limits)).
- The commands run only when you type them: an agent that runs `aip mode <name>`, `unset`, `aip permissions sync` or `aip permissions env on|off` is asked by `guard-bash` in `guarded` and denied in `confined` and `open`; `status`, `scopes` and `help` pass.
- In a project, `aip mode guarded` writes an explicit `"mode": "guarded"` (instead of dropping the key) when a covering scope sets another mode, and only when git does not track the project file (inside a git repo); otherwise it only warns that the project still gets the scope's mode.

## Keys

| Key | Type | Trust | Default | Effect |
|---|---|---|---|---|
| `mode` | string | untracked | `guarded` | `"guarded"`, `"confined"` or `"open"` ([The three modes](#the-three-modes)). Old names still work: `"ask"` is `guarded`, `"full"` is `confined`. Missing, or anything else (`"bypass"`, wrong case), is `guarded`. |
| `fullKeep` | array | untracked | `["push"]` | Gates that stay denied in `confined`. Only `"push"` exists today. `[]` opens everything; a non-empty array with no recognised item (typo `"Push"`) keeps the default. |
| `fullRoots` | array | untracked | `[]` | In `confined`, absolute directories outside the project with read, write and delete. |
| `fullReadRoots` | array | untracked | `[]` | In `confined`, absolute directories with read only. |
| `fullPaths` | array | untracked | `[]` | In `confined`, per-directory permissions: `[{"path": "<absolute>", "allow": ["read","write","delete"]}]`. |
| `allowEnvFiles` | boolean | untracked | `false` | `true` stops blocking/asking on env files (`.env*`, `*.env`, `.envrc`). Key files and `credentials*` stay blocked. |
| `stopGate` | boolean | untracked | on | `false` turns off the Stop gate (blocks once when code was edited but no test/lint/build ran). |
| `testCommands` | array | untracked | no extra patterns | Extra regexes the Stop gate accepts as a test command, e.g. `"^make test\\b"`. Invalid regexes are skipped. |
| `exemptAgents` | array | untracked | `["data-migration-writer"]` | Agents the Stop gate never blocks on `SubagentStop`. |
| `autonomy` | object | untracked | `{mergeLocal: false, cleanup: false, partRunner: "session", planRunner: "subagent"}` | How much `plan-execution` asks; not a tool permission, no hook enforces it. |
| `mcpAllow` | array | any | no filter | Only listed MCP servers are allowed. Ignored while `confined` or `open` is in effect. |
| `mcpDeny` | array | any | no filter | Listed MCP servers are denied. Wins over `mcpAllow` and stays in `confined` and `open`. |
| `bootstrapInject`, `handoffInject`, `ledgerInject`, `resumeWarn`, `bashChainWarn` | boolean | any | on | `false` turns off, in this order: the skill-first rule at session start; loading `handoff.md`; loading the tail of the ledger `.aip/runs/*/*/progress.md`; the warning on a cold resume/fork; the `&&` warning of `guard-bash` (it never blocks). |
| `handoffPath` | string | any | auto-discovered | A `.md` file inside the session cwd to use as the handoff. A path outside cwd or a non-`.md` file is ignored. |
| `handoffMaxAgeHours` | number | any | `24` | Maximum age of the handoff and ledger that get loaded. |
| `statusStaleMinutes` | number | any | `30` | Minutes of silence before `aip status` marks a part as silent too long. |
| `handoffAuto` | boolean | any | on | `false`: `Stop` and `PostToolUse` do not write a draft `handoff.md` when the context reaches `handoffAutoTokens`; they only suggest `aip handoff`. |
| `handoffAutoTokens` | number | any | `250000` | Context size (tokens) that triggers the draft. An integer of at least `50000`; any other value means the default. |
| `agentModelGuard` | string | any | `"once"` | `"once"`: deny an `Agent`/`Task` call without `model` once per session and `subagent_type`; `"deny"`: every time; `"off"`: no guard; anything else means `"once"`. It never asks. |
| `agentModelTypes` | array | any | `[]` | `subagent_type` values the guard covers in addition to a missing one and `general-purpose`, e.g. `["Explore"]`. Non-string items are ignored. |
| `modelHint` | boolean | any | on | `false` drops the one-line reminder at session start that a session opened on Opus should use Sonnet (shown only when `source` is `startup`, the payload `model` contains `opus` and `bootstrapInject` is not `false`). Whether the SessionStart payload carries `model` is [Unverified]; without it the hook stays silent. |
| `scopes` | object | global only | none | Only in the global file: per-directory keys ([Global file and scopes](#global-file-and-scopes)). The project file ignores it. |

`fullKeep`, `fullRoots`, `fullReadRoots` and `fullPaths` take effect only in `confined`, not in `open`. MCP server names are `<server>` or `plugin:<plugin>:<server>`, matched case-sensitively.

## The three modes

Switch with `aip mode guarded|confined|open|status` ([Configuring with commands](#configuring-with-commands) for `--scope`); the command always writes the new name, and `ask` and `full` still run as aliases. In a project, `guarded` removes the `mode` key and keeps the others (except the pin case). `aip mode status` prints the effective mode, its one-line meaning and, when the file still uses an old name, a hint to rerun `aip mode <new name>`.

`confined` and `open` take effect only when **all three** hold:

1. `aip-gate.json` (or a scope) has `"mode": "confined"` or `"open"` (`"full"` counts as `confined`).
2. The session runs with `permission_mode` `bypassPermissions` (`claude --permission-mode bypassPermissions` or set in your user settings; project settings cannot turn on bypass).
3. The layer that sets `mode` is trusted: a `scopes` entry always is; the project file must not be tracked by git ([Trust model](#trust-model)).

If any one is missing, the hooks behave as `guarded`. In a `confined` or `open` project with a non-bypass session, `guard-bash` itself asks on `git push`, `curl`, `wget`, `kubectl apply`, `terraform apply` and `helm upgrade` (the `ask` rules of `settings.json` were removed). When a session starts in such a project the hook prints `aip: mode hiệu lực = <mode> (nguồn <file>)` (or `(nguồn scope <dir>)`); the hook cannot tell whether the session is in bypass.

For the file tools (Read, Grep, Edit, Write, MultiEdit, NotebookEdit) the mode that decides is the stricter of the cwd's mode and the mode of the directory holding the target file (`guarded` > `confined` > `open`); a target directory without a config inherits the cwd's mode, and a nested repo with its own config that is not `open` tightens it.

## `guarded` mode (default)

Risky actions ask the user.

Every gate runs: ask on a push to a protected branch or a force push, ask on `git commit` while HEAD is `main`, `master`, `dev` or `develop` (not during a merge, nor for a lone `git commit -F`/`-m`, without pipes or `$(…)`, including `git commit -F - <<'EOF'` with a quoted delimiter, whose staged files all sit in `docs/requests/`), deny `commit -m` with non-ASCII text, deny/ask on secret files, keep the agent's `writeScope`, apply `mcpAllow`/`mcpDeny`. An agent that runs a command that writes the permission config (`aip mode <name>`, `unset`, `aip permissions sync`, `aip permissions env on|off`) is asked by the hook. `.claude/settings.json` keeps the `permissions` block generated by `aip init --full` ([Permission policy](#permission-policy-and-aip-permissions)). No `aip-gate.json` is needed; create one only to tune other keys. Back to `guarded`: `aip mode guarded`. A template that tunes the Stop gate, MCP and session-start loading:

```json
{ "testCommands": ["^make test\\b", "^pnpm vitest\\b"], "mcpDeny": ["plugin:playwright:playwright"], "handoffMaxAgeHours": 48 }
```

## `confined` mode

Never asks: work inside the fence passes, work outside it is denied.

For a project you trust, so an agent can run unattended without a prompt hanging the session; it needs the [three conditions](#the-three-modes). The fence is the roots and the keys `fullKeep`, `fullRoots`, `fullReadRoots`, `fullPaths`; this is the old `full` mode with every `ask` turned into a `deny`. One exception, in the file tools only: in a nested repo whose own `aip-gate.json` is `guarded`, `guard-files` applies the `guarded` rules (ask before a write to a permission config file, deny secret files) on top of the cwd's root fence.

While in effect:

- Dropped: the non-ASCII `commit -m` deny, the secret-file deny/ask inside the roots, `mcpAllow`.
- Kept: the agent's `writeScope`, `mcpDeny`, the Stop gate, session-start loading.
- Root confinement (a heuristic, not a sandbox): the project root (plus the main repo root in a worktree), the session `scratchpad_dir`, `<tmpdir>/claude` and `fullRoots`. The `<tmpdir>/claude` directory itself is always blocked.
- Denied (`deny`), each with a reason that says how to open it (a `Mở:` sentence; a write outside the roots ends in `Cần mở rộng → …`; `<tmpdir>/claude` itself has no way to open):
  - a push to a protected branch, a force push, or a push to an unknown branch while `fullKeep` has `"push"` (remove it from `fullKeep`, push yourself, or use `open`);
  - writes outside the roots (the reason lists the roots that have the missing permission and points to `fullPaths` or `fullRoots`);
  - reads outside the read grants (`fullReadRoots`, `fullPaths`): this covers only Read/Grep and the source of `cp`/`Copy-Item`, not other Bash reads such as `cat` ([Limits](#limits)); paths that cannot be resolved (`$VAR`, `~`, odd globs); a command that mentions a secret file outside the roots; a command with more than 1000 segments; a hook internal error;
  - writes to `.claude/aip-gate.json` or `.claude/settings*.json`, and a command that writes the permission config run by an agent (`aip mode <name>`, `unset`, `aip permissions sync`, `aip permissions env on|off`).
- Not changed: an MCP call when `aip-gate.json` is broken still asks (the hook does not know the mode), and `start_session` without `model` is still denied.

Turn it on with `aip mode confined`. It writes `"mode": "confined"` (keeping other keys) and replaces `.claude/settings.json` with `{"permissions":{"deny":[],"ask":[]}}` only when that file is an aip-generated one; otherwise it leaves the file alone and lists the rules you have to remove yourself. Check with `aip mode status`.

"Aip-generated" is decided by comparing sets, not bytes: `permissions` is the only top-level key; every array (`allow`, `deny`, `ask`; a missing one counts as empty) holds exactly the rules of the current policy in any order; any native key present equals the value the policy declares (the default policy declares none, so with it a native key makes the file hand-edited). Any other top-level key, a rule of yours (a policy rule you moved to a stricter array included), a `defaultMode`, a native key with another value, or a missing part of the policy rules (say you deleted `Bash(git push *)` from `ask`) makes it hand-edited and the file keeps its bytes. Besides the current policy, only the exact form written by policy version 1 counts (4 `secrets` rules, none when `allowEnvFiles` is on; 7 `ask` rules; no `allow`; no other key; compared as sets): `aip mode confined`/`open` still replaces that file. This recognition does not go through `aip permissions sync`. `aip mode guarded` regenerates the policy only from the empty form above and does not upgrade version 1 to version 2 (run `aip permissions sync`); until you sync, `aip mode status` keeps printing `đã sửa tay, còn quy tắc của aip` (`custom-with-aip-rules`) for a version 1 file.

A minimal template (pushes to protected branches and force pushes are denied; work stays inside the project):

```json
{ "mode": "confined" }
```

An unattended template (opens pushes, allows writes to one extra output directory, reads a data directory and `.env`, and raises `autonomy`: approving G3 means a local merge, merged branches are cleaned up):

```json
{
  "mode": "confined",
  "fullKeep": [],
  "fullRoots": ["E:/work/shared-out"],
  "fullReadRoots": ["E:/datasets"],
  "fullPaths": [{ "path": "E:/cache", "allow": ["read", "write"] }, { "path": "E:/scratch", "allow": ["read", "write", "delete"] }],
  "allowEnvFiles": true,
  "autonomy": { "mergeLocal": true, "cleanup": true, "partRunner": "subagent", "planRunner": "subagent" }
}
```

`fullPaths`: `path` must be absolute; an invalid entry (relative `path`, non-array `allow`) is silently dropped. The three permissions are independent (`write` does not imply `read`, `delete` does not imply `write`) and entries with the same `path` only add permissions: `Read`/`Grep` need `read`, `Write`/`Edit` need `write`, `rm` and the source of `mv` need `delete`, and a missing one is denied. Secret-looking files are exempt only in a directory that has all three. `aip autonomy high` writes `mergeLocal`, `cleanup` and `partRunner`; `aip autonomy safe` removes them; it is independent of `aip mode` and needs no bypass.

## `open` mode

Never asks, no fence: only writes to permission config files, `writeScope` and `mcpDeny` still block.

It needs the [three conditions](#the-three-modes). Use it only where you accept that a bypass session can read and write anywhere, read secret files and push protected branches without a prompt; a VM, a container or WSL2 is the sane place.

While in effect:

- Dropped: everything `confined` drops, plus the push gate, root confinement, the `<tmpdir>/claude` block, the deny of key files and `credentials*`, the deny of `start_session` without `model`, and `mcpAllow`. `fullKeep`, `fullRoots`, `fullReadRoots` and `fullPaths` have no effect (`aip mode status` says so when the file has them).
- Kept: `mcpDeny`; the agent's `writeScope` (it blocks only the file tools Edit/Write/MultiEdit/NotebookEdit, not Bash); the Stop gate; session-start loading.
- Denied (never asked): writes to `.claude/aip-gate.json` and `.claude/settings*.json` (file tools and Bash), writes to a plugin's `hooks/scope-lock.json` with the file tools only, and a command that writes the permission config run by an agent (`aip mode <name>`, `unset`, `aip permissions sync`, `aip permissions env on|off`), because `mcpDeny` and `writeScope` are read from those files. A Bash write to `scope-lock.json` passes (`echo x > …/hooks/scope-lock.json`), so `writeScope` can be switched off for a later session with a plain Bash command. `aip mode status`, `aip permissions status` and reading those files pass.
- Not changed: an MCP call when `aip-gate.json` is broken still asks.

Turn it on with `aip mode open` (it prints the warning and handles `settings.json` like `confined`); go back with `aip mode guarded`. Minimal template:

```json
{ "mode": "open" }
```

## Permission policy and `aip permissions`

`core/permissions/policy.json` (version 2) is the standard permission block. `aip init --full` writes it to `.claude/settings.json` only when that file does not exist; a file that exists is left alone and `init` prints a warning that names the policy and `aip permissions sync`. Five groups:

| Group | Action | Rules |
|---|---|---|
| `secrets` | `deny`, left out when `allowEnvFiles` is `true` | `Read(.env)`, `Read(.env.local)`, `Read(.env.production)`, `Read(.env.development)` |
| `git_push` | `ask` | `Bash(git push *)` |
| `network` | `ask` | `WebFetch`, `Bash(curl *)`, `Bash(wget *)` |
| `production_deploy` | `ask` | `Bash(kubectl apply *)`, `Bash(terraform apply *)`, `Bash(helm upgrade *)` |
| `allow` | `allow` | `Bash(ls *)`, `Bash(cat *)`, `Bash(pwd *)`, `Bash(head *)`, `Bash(tail *)`, `Bash(grep *)`, `Bash(wc *)`, `Bash(git status *)` |

`allow` holds 8 read-only commands; the source-policy validator (`checkPolicy`, run by the contract test, not by `init`, `sync` or `mode`) rejects any other rule in this group and does not inspect a user's `settings.json`. `echo`, `find` and `git diff` are left out on purpose: [Unverified] Claude Code matches `Bash(<cmd> *)` by prefix, so the write forms (`echo … > file`, `find -delete`, `git diff --output=<file>`) would pass too; not checked against Claude Code. With `allowEnvFiles` off the generated block has 4 `deny`, 7 `ask` and 8 `allow` rules.

The policy can declare four more native keys inside `permissions` (named after Claude Code's permission settings): `additionalDirectories` (array of absolute paths), `blockWritesOutsideWorkingDirectories` and `blockReadsOutsideWorkingDirectories` (booleans), `sandbox` (an object with a boolean `enabled`). The default policy declares **none** of them, so `aip init --full` writes none.
[Unverified] Not trialled with Claude Code: whether it accepts these keys inside `permissions` without error, and how `blockWritesOutsideWorkingDirectories` behaves on native Windows; left to a separate request.
The code (`checkPolicy`, `buildClaudePermissions`, `syncSettings`, recognition of an aip-generated file) still handles all four when another policy declares them: a key you set is kept and a value that differs from the policy only warns; when the policy declares none, `sync` stays silent. The hooks do not depend on these four keys.

aip does **not** set `defaultMode`, `denyInsteadOfPrompting` or `disableBypassPermissionsMode`: the session's default mode, whether a denied action prompts, and whether bypass can be switched on are your decisions. A `defaultMode` you add is kept by `aip permissions sync` and `aip mode`.

### `aip permissions sync|status`

Project scope only.

- `aip permissions sync [--dry-run]` brings `.claude/settings.json` up to the policy without touching what is yours: it adds the missing policy rules, removes a policy rule that sits in a looser array than the policy says (for example `Bash(git push *)` under `allow`), and keeps every other rule and key you wrote. A native key of the policy is added only when the file lacks it; an existing key with another value keeps yours and prints a warning. It prints a diff per array (`<array>: +<added> -<removed> =<unchanged>`, then each rule prefixed `+`, `-` or `=`), the added keys and the warnings. `--dry-run` prints the same and writes nothing; a file that already matches is not rewritten.
- With no `settings.json`, `sync` creates it: the empty form `{"permissions":{"deny":[],"ask":[]}}` when `aip-gate.json` has mode `confined` or `open`, the full block otherwise. With the empty form already present under `confined` or `open`, `sync` leaves it alone and suggests `aip mode guarded` first.
- `allowEnvFiles: true` (from a file git does not track) makes `sync` remove `Read(.env)` and the other three `secrets` rules from `deny`.
- Arrays rank `deny` > `ask` > `allow`. A rule you wrote with exactly the syntax of a policy rule counts as the policy's, but is corrected only when it sits in a **looser** array: `Bash(git push *)` under `allow` is removed and added to `ask`. In a **stricter** array (`Bash(git push *)` or `Bash(cat *)` under `deny`) it is read as you tightening it: `sync` keeps it, does not remove it and does not add it back to the policy's array; a copy that is still in the policy's array stays there. A rule written differently (for example `Bash(ls -la *)`) is outside the matching, and a rule no longer in the policy is yours and is kept. The one exception: a rule the policy declares only in the other `allowEnvFiles` variant (the `secrets` rules while `allowEnvFiles` is on) is removed wherever it is.
- Errors, exit 1 and nothing written: `settings.json` is not valid JSON or not an object, one of `allow`/`deny`/`ask` is not an array, `aip-gate.json` is broken, or `.claude` or the file is a symlink/junction (reported before anything else, also with `--dry-run` or when the file already matches).
- `aip permissions status` only reads: it prints the policy source; per array, how many policy rules are present (`2/7`) with the missing rules, the rules `sync` would remove from a looser array and the ones you keep in a stricter array; and, when the policy declares native keys, the keys the file lacks or whose value differs. It exits 0 even when `settings.json` is missing or broken (exit 1 when `aip-gate.json` is broken).
- A wrong use (unknown or missing subcommand, extra argument, `-g`) exits 2. `--dry-run` is valid only with `aip permissions`, `aip mode … --scope` and `aip sync`: `aip install --dry-run` and a bare `aip --dry-run` also exit 2.
- An agent that runs a command that writes the permission config (`aip permissions sync`, `aip mode <name>`, `unset`, `aip permissions env on|off`) is asking to rewrite `settings.json` or `aip-gate.json`: `guard-bash` asks in `guarded` and denies in `confined` and `open`; `status`, `scopes`, `help`, `--help` and a missing subcommand pass. Only a direct call (`aip`, `ai-engineering-platform`, `cli/index.mjs`) is recognised; a script the agent wrote still gets through. A backslash inserted into `mode`, a mode name, `permissions` or `sync` (`s\ync`, `op\en`) is removed when those words are compared, so it is still caught; other shell escapes are not covered (a backslash-newline inside a token and a backslash in the binary name, `a\ip`, still get through).

## Commit gate for `core:git-workflow`

- Scope: `guard-bash` denies `git commit`, `merge`, `revert` and `cherry-pick` (Bash or PowerShell; a word `--abort`, `--quit` or `--skip` after the subcommand lets it pass, `--continue` does not) until the session or the calling subagent has invoked skill `core:git-workflow`.
- Mark: `mark-git-workflow.mjs` writes it on a `Skill` call or a `/git-workflow` command expansion into `os.tmpdir()/aip-git-workflow/` (outside the working tree); marks are per session and per subagent, so a subagent must invoke the skill itself.
- Compact and clear: when `SessionStart` reports source `compact` or `clear`, `session-start.mjs` deletes every mark of the session, so `core:git-workflow` must be invoked again; `resume` and `fork` keep the marks.
- Mode: with `open` (only under the three conditions above) the `core:git-workflow` gate is skipped; `guarded` and `confined` both apply it. The gate lets the command through when the hook input has no `session_id` or on an internal error, including a mark directory that cannot be read. It is a process gate, not a security boundary: git aliases, `$GIT commit` and a `git pull` that creates a merge commit are not caught.

## Handoff draft and Agent model guard

**Handoff draft.** When the last assistant turn in the transcript (the last 512 KiB are read) shows a context of at least `handoffAutoTokens`, the hook writes `.aip/runs/<request>/handoff.md` once per session, built only from the newest open ledger of the request that matches the current branch and from git (never any transcript text), at most 3,000 characters. `feature/<slug>` matches the request folder `<yyyy-mm-dd>-<slug>`; `fix/<slug>` and `bugfix/<slug>` match `<yyyy-mm-dd>-<slug>` or `<yyyy-mm-dd>-fix-<slug>`; `worktree-<slug>-p<nn>` matches `<yyyy-mm-dd>-<slug>`, and only its part folder `<nn>` or `<nn>-*`. Any other branch matches nothing. An open ledger is one without `Plan: complete` or `Part: complete` that was modified within `handoffMaxAgeHours`. With no matching open ledger, or when `.aip/` does not exist (the hook never creates it), the hook writes nothing and only suggests `aip handoff --request`; a `handoff.md` younger than `handoffMaxAgeHours` is never overwritten. `Stop` checks at the end of a turn, `PostToolUse` at most once every 30 seconds per session (a long autonomous run never reaches `Stop`); neither blocks. The default of 250,000 comes from a simulation on 13 local sessions in the request's `design.md` [Inference: a cost model with assumed cache-write prices, not a measured saving]. Turn it off with `{"handoffAuto": false}`, change the size with `{"handoffAutoTokens": 300000}`; `aip handoff [--request <slug>] [--print] [--force]` builds a draft on demand and does not look at the branch: by itself it picks the newest open request, with no age limit; `--request` takes the folder name under `.aip/runs/` (`<yyyy-mm-dd>-<slug>`).

**Agent model guard.** A subagent without `model` inherits the session model, often the most expensive one. The `PreToolUse` hook for `Agent` and `Task` denies such a call once per session and `subagent_type` (a missing one counts as `general-purpose`), with a reason that tells the model to repeat the call at once with `model` and not to ask the user. A repeat without `model` passes (the way out when the tool errors on `model`). Agents from plugins (for example `backend:backend-fixer`) are not covered by default; add other types in `agentModelTypes`. With `open` in effect the guard is off; remove it with `{"agentModelGuard": "off"}`.

## Bash `&&` warning

`guard-bash` warns, and never blocks, when a Bash command joins steps with a top-level `&&` (for example `cd x && ls`). The warning goes to the model through `additionalContext` [Unverified: not checked in a live session]; it does not stop the command or ask the user. The hook counts only an `&&` outside quotes, heredocs, `$( )`, `( )` and the body of an `if`/`for`/`while`/`case`/`{ }` block (even on one line), and skips `[[ … ]]`; `a || b && c` still counts. A simple heredoc (`cat` or `tee` with a quoted delimiter, and no `$(`, `${`, `$[`, `$'` or open quote anywhere in the command) has its body skipped; otherwise the scan stops at the line that opens the heredoc, so later commands are not checked (for example `git commit -m "$(cat <<'EOF' … EOF)" && ls` gets no warning). The hook stays silent when it already returns `ask` or `deny`, for commands over 20,000 characters, and on an internal error; it applies to the `Bash` tool only, not PowerShell. Turn it off with:

```json
{"bashChainWarn": false}
```

## Limits

The hooks are regex gates, not a sandbox. Native Windows has no sandbox, so "inside the project" is only hook configuration; for real isolation use WSL2, a VM or a container. The full list is under **Limits / residual risk** in [README.md](../README.md#hooks). Limits specific to the global file, `confined` and `open`:

- **Boundary.** Symlinks, `sed -i` and programs that write files themselves are not classified by permission. `find … -delete`/`-exec` (Bash and PowerShell) and `… | xargs <write command>` (Bash) are checked as the command they run: the search roots or the paths listed before the pipe need the same permission as `rm`/`cp`/`mv`. A source that does not list file names (`cat list.txt | xargs rm`, `grep` without `-l`, `sed`, `awk`, `cut`) is denied; write the paths out or use `find … -delete`. Still not seen: `find -fprint`, `find -files0-from`, a relative path under `-execdir`, a variable as the `-exec` command, a source inside `( … )`, `fd -x`, `xargs` in PowerShell, `parallel`.
- **Boundary.** Spotting `aip mode` and config-file writes in `guard-bash` is heuristic: a script an agent writes (`node x.mjs`) or a shell escape still gets through, so an agent in a bypass session can still change the mode. A script an agent writes can also edit the global file, and then every project is affected. The hooks are not a boundary against a hijacked agent.
- **Boundary.** The recognizer also does not see these writes to the config files, none of them a script the agent wrote: `cp -r <source>/.claude .`, `mv <source>/.claude .claude`, `rsync … .claude/aip-gate.json`, `install … .claude/aip-gate.json`, `dd of=.claude/aip-gate.json`, `git restore --source=<rev> -- .claude/aip-gate.json`, `tar -C .claude …` and `ln -s … .claude/aip-gate.json`. Extending `writeTargets` would change `guarded` behavior, so it belongs in a separate request.
- **Third condition.** Two findings of the independent security review were left unfixed on purpose: an agent that sets `bypassPermissions` for itself or a child session through the app's MCP tool
  [Unverified: not checked whether the app forces approval], and an `aip-gate.json` that git does not yet track but the user did not write (tarball without git, a stranger's repo `.gitignore`, an install script) still meets the third condition.
- **No realpath.** A junction or symlink inside a scope that points outside it is treated as inside. NTFS 8.3 names (`DAPS~1`) do not match a scope and fall back to asking.
- **No realpath.** A junction or symlink to the `.claude` directory, and 8.3 names that point to `.claude` (`CLAUDE~1`, `.claude\AIP-GA~1.JSO`, `SETTIN~1.JSO`), get past the config-file check in all three modes.
- **Scope.** A repo cloned under a scope gets the scope's `allowEnvFiles`, `fullRoots` and other loosening keys. Declare the narrowest scope you can; the hooks do not block a broad scope such as `E:/` by code (`aip … --scope` asks for `--yes`, or `-y` which acts the same, only at a drive root and the home directory). The per-file `allowEnvFiles` cases (UNC, more than four directories, wildcards, no cache) are in the [table](#allowenvfiles-for-each-file-a-command-names).
- **`writeScope` and `open`.** `writeScope` blocks only the file tools, not Bash in a subagent. In `open`, `guard-bash` does not know `hooks/scope-lock.json`, so a Bash write to it passes and can switch `writeScope` off for a later session; `hooks/hooks.json` and the guard scripts in the plugin tree (`hooks/scripts/guard-*.mjs`) can be written with the file tools (only `scope-lock.json` is blocked); an internal error lets the call through, including `mcpDeny` of `guard-mcp` when the error comes after the mode check.
- **`aip` commands.** `aip status` does not read the global file or scopes, only the project file. `aip mode status` prints a `git:` line saying the `mode` key is ignored when the cwd is outside a git repo, even when the mode comes from a scope: the scope's mode is still in effect and the line is misleading (read from `cli/lib/mode.mjs`, not run).
- **`aip` commands.** `aip permissions sync` and `aip init --full` look at `allowEnvFiles` of the project file only: a `settings.json` that still has the `Read(.env)` deny keeps it when a scope sets `allowEnvFiles: true`; `aip permissions status` prints a line that says so.
- **Outside the hooks.** Claude Code may still ask for some delete commands on important paths even when a hook returns nothing
  [Unverified: per Claude Code docs, not measured]; "never asks" is true of the aip hooks only.
