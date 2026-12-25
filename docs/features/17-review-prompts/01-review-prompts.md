---
status: open
---
# Stricter review prompts

## What to build

A review of a **Story** may go ahead without Storybook today: the reviewer says
so in one line and reviews from the code. Nothing asks it to put the rendered
prototype beside the rendered **Story** either, so a visible difference can pass.
And the title of a pull request is first checked in CI, after the pull request
is open.

The human changes these three files by hand, in one commit:

- `.claude/agents/reviewer.md`
- `.claude/skills/pr-review/SKILL.md`
- `.claude/skills/feature-pipeline/SKILL.md`

Together they bring:

- Storybook is required for a review that touches **Stories**. When it cannot be
  reached, the reviewer answers `STORYBOOK UNREACHABLE` instead of reviewing
  from the code.
- The reviewer compares the prototype and the **Story** as both render, each
  opened in a new page, so the running app's window stays where it is.
- The title of a pull request is checked before the pull request is opened.

The agent writes the docs: the row in `docs/feature-checklist.md`, and the new
numbers of the planned features there, in `README.md`, `docs/quality-gates.md`
and `docs/ubiquitous-language.md`.

This ticket approves `docs/quality-gates.md` for the renumbering only, and no
other gate file. It approves nothing under `.claude/`: the human changes the
three files.

## Acceptance criteria

- [ ] The human's commit touches exactly the three files above.
- [ ] Story reviews require Storybook, with the answer `STORYBOOK UNREACHABLE`
      when it cannot be reached.
- [ ] The reviewer compares the rendered prototype with the rendered **Story**
      in new pages.
- [ ] The title of a pull request is checked before it is opened.
- [ ] The planned features from csv-import on are 18 to 30 in
      `docs/feature-checklist.md`, `README.md`, `docs/quality-gates.md` and
      `docs/ubiquitous-language.md`.
- [ ] `npm run verify` is green.

## Blocked by

None — can start immediately.
