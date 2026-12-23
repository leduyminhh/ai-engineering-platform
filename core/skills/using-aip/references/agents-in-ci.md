# Agents in CI

The `### Agents in CI` section below was moved verbatim from the AI Engineering baseline (`AGENTS.md`), which keeps a pointer to this file. `### Refusals in CI` was added later.

### Agents in CI

(Claude Code. Facts are [Unverified] secondary summaries of [headless](https://code.claude.com/docs/en/headless).)

- Run `claude -p` with `--permission-mode dontAsk`, an explicit `--allowedTools` list, `--max-turns` and `--max-budget-usd`.
- Add `--bare` when plugins and hooks are not needed; without it `-p` loads the project's hooks and `.mcp.json` with no trust prompt.
- Pin third-party actions to a full commit SHA; give the job read-only tokens.
- Any workflow that can push runs in a protected environment with required reviewers.

### Refusals in CI

Applies to model-run steps such as security review jobs. Facts below come from the Opus 5.6 and Sonnet 5.6 docs pages read on 2026-12-23.

- Recognize: the API returns a normal response, not an error, with `stop_reason: "refusal"` and optionally `stop_details.category`. The Opus 5.6 pages name `cyber`, `bio`, `cryptanalysis`, `frontier_llm`, `reasoning_extraction` and `general_harms`; the Sonnet 5.6 pages name `bio`, `cryptanalysis`, `general_harms` and `reasoning_extraction`, and `cyber` is not on them. [Unverified] the HTTP status, and how `claude -p` surfaces a refusal (if you hit one, record the exact output in the job report).
- User action: for `cyber`, apply to the Cyber Verification Program (`https://support.claude.com/en/articles/14604842`, per the Opus 5.6 page). [Unverified] its conditions, its review time and whether it covers Sonnet 5.6. It does not lift `cryptanalysis` refusals. A conversation that keeps a refused request can be refused again, so start a fresh session after changing approach or after approval.
- Job behavior: treat a refusal as a named failure (non-zero exit or `blocked` in the report), never as a passing job. Do not wrap a refusal in an automatic retry loop. List what was not scanned or reviewed as a remaining risk.
- Agent must not: reword, split or disguise the request to get past the classifier (a decision of this baseline; the sources read give no advice to reword), invent findings for the refused part, or report the step as done.
