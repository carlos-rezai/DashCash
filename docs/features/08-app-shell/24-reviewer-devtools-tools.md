---
status: open
---
# The reviewer's DevTools MCP tools

## Parent PRD

`prd.md`

## What to build

The reviewer can check a change in the running app, not only in its
**Stories** (plan Phase 21; PRD "Reviewer tools and process",
Implementation Decisions "Reviewer tools"; design log Q16, Q17, Q44).

- `.claude/agents/reviewer.md` gains the `chrome-devtools` tools, at least
  those the smoke test of ticket 03 checks: `take_snapshot`,
  `take_screenshot`, `list_console_messages`, `evaluate_script`,
  `navigate_page`, `click` and `resize_page`.
- The issue-loop's and pr-review's review prompts say, as for Storybook
  (06 D15), that the human starts `npm run dev` before a run, that the
  reviewer uses the tools on the running app when they are available and
  says so in one line when not, and that a missing app never blocks a
  review.
- The human's own `chrome-devtools` registration runs the pinned binary
  from `node_modules/.bin` with usage statistics and update checks off and
  `--browser-url` on the **Debug port**. No `.mcp.json` is committed (Q17).

The wording and the server's flags are the human's.

## Who builds it

The human, or an agent with the human's go in an interactive session. A
ticket never counts as approval for `.claude/` (`CLAUDE.md`, "Ask first";
design log Q44), so the issue-loop stops at this ticket. It must be
`status: done` before the feature pull request.

## Acceptance criteria

- [ ] The reviewer's agent file lists the `chrome-devtools` tools the
      smoke test checks.
- [ ] Both review prompts carry the three rules above.
- [ ] No `.mcp.json` is committed.
- [ ] `npm run verify` is green.
- [ ] The human marks the ticket `done`.

## Blocked by

- Blocked by `03-devtools-mcp.md`
- Blocked by `23-reopen-last-page.md`

Numbered last so that the issue-loop builds every other ticket before it
stops here.

## User stories addressed

- User stories 65, 66
