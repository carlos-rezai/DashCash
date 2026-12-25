---
status: done
---
# Stricter review prompts

## What to build

A review of a **Story** may go ahead without Storybook today: the reviewer says
so in one line and reviews from the code. It is asked to compare what a
**Story** shows with the prototype, but not to say what it compared against, so
its verdict does not tell how far the comparison reached. And the title of a
pull request is first checked in CI, after the pull request is open.

The human changes these five files by hand, in several commits:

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
- The reviewer compares each changed **Story**, as Storybook shows it, with the
  prototype's source in `docs/design/prototype/`, and says in one line that the
  comparison was against the source. The reviewer prompts of both loops ask for
  this comparison instead of "otherwise say so in one line". The refactor-loop
  has no reviewer prompt of its own: it uses the REFACTOR prompt of pr-review.
- The title of a pull request is checked before the pull request is opened, in
  the step of the issue-loop and of the refactor-loop that opens it, so the
  check also runs when a loop runs without the feature-pipeline.

Out of scope: the rendered comparison, with the rendered prototype beside the
rendered **Story**. It follows as its own ticket in the next maintenance
feature: a Playwright script, `compare:render`, that serves the prototype over a
short-lived local HTTP server, as `docs/design/README.md` asks, and screenshots
it next to the **Story**.

The agent writes the docs: the row in `docs/feature-checklist.md`, and the new
numbers of the planned features there, in `README.md`, `docs/quality-gates.md`
and `docs/ubiquitous-language.md`.

This ticket approves `docs/quality-gates.md` for the renumbering only, and no
other gate file. It approves nothing under `.claude/`: the human changes the
five files.

## Acceptance criteria

- [x] Under `.claude/`, the branch changes exactly the five files above, by
      the human's hand.
- [x] Story reviews require Storybook, with the answer `STORYBOOK UNREACHABLE`
      when it cannot be reached.
- [x] On that answer the issue-loop and the refactor-loop, the latter also
      through pr-review, stop, ask for a Storybook restart and repeat the
      review.
- [x] The reviewer compares each changed **Story**, as Storybook shows it, with
      the prototype's source and says so in one line, and every reviewer prompt
      asks for the comparison.
- [x] The issue-loop and the refactor-loop check the title of a pull request
      before they open it.
- [x] The planned features from csv-import on are 18 to 30 in
      `docs/feature-checklist.md`, `README.md`, `docs/quality-gates.md` and
      `docs/ubiquitous-language.md`.
- [x] `npm run verify` is green.

## Blocked by

None — can start immediately.

## Notes

- Why the rendered comparison is out of scope: round 1 of the review found that
  the app's **Debug port** refuses `new_page` (`Target.createTarget`: Not
  supported), and that the prototype should be served over HTTP, not opened from
  disk. The reviewer therefore has neither `new_page` nor `close_page`.
