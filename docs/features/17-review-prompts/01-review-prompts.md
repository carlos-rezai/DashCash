---
status: done
---
# Stricter review prompts

## What to build

A review of a **Story** may go ahead without Storybook today: the reviewer says
so in one line and reviews from the code. Nothing asks it to put the rendered
prototype beside the rendered **Story** either, so a visible difference can pass.
And the title of a pull request is first checked in CI, after the pull request
is open.

The human changes these five files by hand, in one commit:

- `.claude/agents/reviewer.md`
- `.claude/skills/pr-review/SKILL.md`
- `.claude/skills/feature-pipeline/SKILL.md`
- `.claude/skills/issue-loop/SKILL.md`
- `.claude/skills/refactor-loop/SKILL.md`

Together they bring:

- Storybook is required for a review that touches **Stories**. When it cannot be
  reached, the reviewer answers `STORYBOOK UNREACHABLE` instead of reviewing
  from the code.
- On `STORYBOOK UNREACHABLE` both loops stop, ask the human to restart Storybook
  and then repeat the review. It does not count as a review round.
- The reviewer compares the prototype and the **Story** as both render, each
  opened in a new page, so the running app's window stays where it is. The
  reviewer prompts of both loops ask for this comparison instead of "otherwise
  say so in one line". The refactor-loop has no reviewer prompt of its own: it
  uses the REFACTOR prompt of pr-review.
- The title of a pull request is checked before the pull request is opened, in
  the step of the issue-loop and of the refactor-loop that opens it, so the
  check also runs when a loop runs without the feature-pipeline.

The agent writes the docs: the row in `docs/feature-checklist.md`, and the new
numbers of the planned features there, in `README.md`, `docs/quality-gates.md`
and `docs/ubiquitous-language.md`.

This ticket approves `docs/quality-gates.md` for the renumbering only, and no
other gate file. It approves nothing under `.claude/`: the human changes the
five files.

## Acceptance criteria

- [x] The human's commit touches exactly the five files above.
- [x] Story reviews require Storybook, with the answer `STORYBOOK UNREACHABLE`
      when it cannot be reached.
- [x] On that answer the issue-loop and the refactor-loop, the latter also
      through pr-review, stop, ask for a Storybook restart and repeat the
      review.
- [x] The reviewer compares the rendered prototype with the rendered **Story**
      in new pages, and every reviewer prompt asks for it.
- [x] The issue-loop and the refactor-loop check the title of a pull request
      before they open it.
- [x] The planned features from csv-import on are 18 to 30 in
      `docs/feature-checklist.md`, `README.md`, `docs/quality-gates.md` and
      `docs/ubiquitous-language.md`.
- [x] `npm run verify` is green.

## Blocked by

None — can start immediately.

## Notes

- When `new_page` is refused, the reviewer says so in one line and compares the
  **Story** with the prototype's source instead. Whether the app's **Debug
  port** allows new pages has not been tried in this ticket.
