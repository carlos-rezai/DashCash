---
status: done
---
# ImportWizard, storing the import

## Parent PRD

`prd.md`

## What to build

"Import 20 rows" stores the **Import**, and a failure loses nothing (plan Phase 53,
first half; PRD Implementation Decisions "Renderer data"; design log Q31, I1). The
success snackbar follows in `73-wizard-success-snackbar.md`; until
`74-wizard-done-card.md` the wizard stays on its last step after an import. The kept
**Duplicates** are part of what is sent: correction C6 (design log, "Corrections by the
human", and E7), which wins over the PRD and the plan.

In `apps/desktop/src/renderer/features/import/`:

- `api/commitImport/commitImport.ts` with its unit test: `commitImport(request:
  ImportCommit): Promise<void>`, the call of `import:commit`.
- `useImportPreview` returns what a commit needs: the request behind the answer shown,
  with its account, its file with the bytes, the mapping of the answer, the kept
  **Duplicates** and **Today**.
- `ImportWizard.tsx`: the last step's button sends that through `useSettleWrite`,
  with the error key `import-commit` and the title "Couldn't import the file". Once
  stored it calls `reReadAccounts`.
- A second press while the write is pending sends nothing. An import of 0 rows is
  sent like any other.
- After a rejection the step, the file, the account, the mapping and the kept
  **Duplicates** stay, nothing is read again, and the button works for a retry.

**Read**: `useSettleWrite.ts` in `apps/desktop/src/renderer/hooks/useSettleWrite/`;
`ImportWizard.tsx`, `useImportPreview.ts` and `ImportWizard.stories.tsx`, which this
ticket extends; `previewImport.test.ts` (ticket 30) for the call. Follow, named parts
only since the file is over 1.000 lines long, `RuleFormModal.stories.tsx`'s `Save`,
`SecondPressWhilePending`, `RejectedSave` and `SaveAfterRejectedSave` in
`apps/desktop/src/renderer/features/categories/RuleFormModal/`.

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

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: what typecheck cannot find, the
untyped values ESLint reports because of it, `not-to-unresolvable`, and in the
story suite this ticket's own new **Stories** and files that cannot load because
of such an import. Every other finding is fixed before the commit, and the RED
report lists the ones left.

## Acceptance criteria

- [x] A RED commit adds the unit test and the **Stories** and fails on them; the RED
      checks pass.
- [x] `commitImport` in `api/` sends one request, returns the **Bridge**'s own promise
      and passes on its rejection.
- [x] **Stories**: the exact request with the bytes and the guessed mapping, then one
      more `accounts:list`; a mapping, an account and a **Duplicate** the user chose in
      the request; an import of 0 rows sent.
- [x] **Story**: a second press while pending sends nothing.
- [x] **Stories**, rejected: the error's title, the step, the file and the mapping
      kept and no `accounts:list`; the retry that succeeds removes the error and
      leaves another snackbar.
- [x] The earlier **Stories** of the wizard are unchanged and green.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `61-wizard-summary-step.md`
- Blocked by `67-commit-keeps-a-corrected-balance.md`
- Blocked by `68-fake-import-commit.md`
- Blocked by `69-re-read-accounts.md`

## User stories addressed

- User stories 51, 56, 57, 58, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- Every new assertion was seen failing: those reached on the RED state there, the later
  ones through a temporary implementation with 25 switchable defects in the wizard and
  one in `commitImport`, removed before the RED commit.
- In `ImportWizard.stories.tsx` the shared render moved from the meta into
  `renderWizard(beside?)`, so that one **Story** can show other snackbars beside the
  wizard; no earlier **Story**'s body changed.
- Prototype rules left out because they change nothing visible: none. This ticket adds
  no styling.
- `useImportPreview` returns the request to store as `importCommit`, named after the
  **Contract**'s `ImportCommit`. Its **Today** is that of the request behind the answer
  shown.
- Changed by `82-no-import-without-a-row.md`: without a **New row** the button is
  disabled, so the wizard sends no **Import** of 0 rows.
