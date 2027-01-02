---
status: in-progress
---
# Hide the way to uncategorised rows

## Parent PRD

`prd.md`

## What to build

Nothing leads to the Uncategorised **Page** before feature 22 fills it. Decided by the
human, following correction C7 (design log D9): the **Page** is blank and the
**Sidebar** has no entry for it, although every row is uncategorised.

- **ImportDoneCard**: no *Review uncategorised*, and no prop `onReview`. *Go to
  dashboard* and *Import another file* stay, in this order.
- **ImportWizard** passes none; its `onNavigate` stays for *Go to dashboard*.
- **SummaryStep**: the tile "Left uncategorised" keeps its value and tone and has no
  hint.
- The counts stay, in the tile, the done card and the snackbar: they are true.
- The Uncategorised **Page**, its **Page id** and the **Sidebar** do not change.

22 brings back the button and the hint, from the prototype.

This ticket approves changing or removing the existing **Stories** that pin the button,
the prop or the hint; no other check becomes looser.

Add one line to the Notes of `59-summary-figures.md`, `71-done-card-buttons.md` and
`75-done-card-navigation.md` that names this ticket and what it changed there.

**Read**: `ImportDoneCard.tsx`, `ImportWizard.tsx` and `SummaryStep.tsx` in
`apps/desktop/src/renderer/features/import/`, and the **Stories** that a grep for
`Review uncategorised`, `REVIEW`, `onReview` and `Finish later` finds, ImportPage's and
the App's included.

Touches no gate file and nothing under `.claude/`. The issue-loop's agents write
both the code and its tests (`CLAUDE.md`, Tests). **Stop and report**, without a
workaround, when a step seems to need a gate file, a change under `.claude/` or
styling the prototype lacks, when a failing test looks wrong, or when **Verify**
fails outside this ticket's files.

**RED checks.** Before the RED commit, the RED step runs these five on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`
- `npm run test:stories`, the full story suite

The only findings allowed are those caused by the prop this ticket is still to remove,
and this ticket's own new or changed **Stories** failing in the story suite. Every other
finding is fixed before the commit, and the RED report lists the ones left.

## Acceptance criteria

- [ ] A RED commit changes the **Stories** and fails on them; the RED checks pass.
- [ ] **Stories** of ImportDoneCard: with uncategorised rows exactly the two buttons, in
      order, each reporting its press; the props pinned without `onReview`.
- [ ] A **Story** of SummaryStep: the tile "Left uncategorised" with its value and tone
      and no hint.
- [ ] "Review uncategorised" and "Finish later from the sidebar" stand in `apps/` only
      in assertions that they are absent.
- [ ] The **Accessibility check** passes.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify:full` is green.

## Blocked by

- Blocked by `82-no-import-without-a-row.md`

## User stories addressed

- User stories 43, 54, 55, 77, 78

## Notes
