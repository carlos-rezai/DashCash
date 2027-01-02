---
status: in-progress
---
# No import without a row

## Parent PRD

`prd.md`

## What to build

The last step's button is disabled when the **Import** would store no row. Decided by
the human; it replaces "'Import 0 rows' is allowed" of design log Q31 (D8).

- **ImportWizard**: on the last step "Import 0 rows" stands there disabled while the
  preview has no **New row**. *Preview*, *Summary* and *Back* stay as they are, so the
  user can go back and keep a **Duplicate**; the button is then enabled.
- No **Import** of 0 rows reaches the snackbar or the done card any more, so their
  texts for it go: "Every row is categorised." in `describeStored` and in
  ImportDoneCard.
- Main does not change: it still takes a commit without a **New row**, and an
  **Import** of 0 rows stored earlier still counts as a **Last import**.

This ticket approves changing or removing the existing **Stories** that pin the enabled
button, the stored **Import** of 0 rows, its snackbar or its done card (`NoNewRow`,
`ImportNoRow`, `NoRowConfirmed` and ImportDoneCard's **Story** without a **New row**).
What they check beyond 0 rows stays checked by another **Story**.

Add one line to the Notes of `53-wizard-preview-step.md`, `70-done-card-result.md`,
`72-wizard-stores-the-import.md` and `73-wizard-success-snackbar.md` that names this
ticket and what it changed there.

**Read**: the footer and `describeStored` in `ImportWizard.tsx`, and
`ImportDoneCard.tsx`, in `apps/desktop/src/renderer/features/import/`; in the long
`ImportWizard.stories.tsx` the **Stories** named above and the helpers they use.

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

The only findings allowed are this ticket's own new or changed **Stories** failing in
the story suite. Every other finding is fixed before the commit, and the RED report
lists the ones left.

## Acceptance criteria

- [ ] A RED commit changes the **Stories** and fails on them; the RED checks pass.
- [ ] **Stories**: without a **New row**, "Import 0 rows" is disabled and pressing it
      sends nothing, while *Summary* before it is enabled; after going back and keeping
      one **Duplicate**, "Import 1 row" is enabled; with a **New row** nothing changes.
- [ ] "Every row is categorised." stands nowhere in `apps/`.
- [ ] The **Accessibility check** passes.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify:full` is green.

## Blocked by

- Blocked by `81-duplicates-found-and-kept.md`

## User stories addressed

- User stories 50, 51, 77, 78

## Notes
