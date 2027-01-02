---
status: done
---
# PreviewStep, pending rows

## Parent PRD

`prd.md`

## What to build

The preview says how many rows were left out as not booked yet, and why (correction C3
of the design log, "Corrections by the human", and E6; it wins over the PRD, the plan
and the prototype). Added after the plan, beside its Phase 36.

In `apps/desktop/src/renderer/features/import/PreviewStep/PreviewStep.tsx`, when the
preview has a **Pending row**:

- an inline info Snackbar with the title "2 rows left out", or "1 row left out",
  through `describeCount`, and the message "Marked “Umsatz vorgemerkt” by your bank: not
  booked yet. A later file brings what is booked." It has no action and no close button;
- it stands below the **Balance check** and above the suspected **Duplicates**,
  `--space-6` from its neighbours.

Without one nothing shows and no gap is left. "Rows in file" counts them, as main does;
the step computes nothing.

**Read**: `PreviewStep.tsx` and `PreviewStep.stories.tsx`, which this ticket extends and
follows; `Snackbar.tsx` in `apps/desktop/src/renderer/components/Snackbar/`;
`describeCount.ts` in `apps/desktop/src/renderer/utils/describeCount/`;
`PENDING_PREVIEW` in `fakeImport.ts` in `apps/desktop/src/renderer/test-support/`. Named
parts only, since the file is over 1.000 lines long: `RuleList.stories.tsx`'s
`RulesFailed` and `renderErrorReference` in
`apps/desktop/src/renderer/features/categories/RuleList/`, for an inline Snackbar.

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

- [x] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [x] **Stories**: 2 of 27 rows with both texts verbatim and the info tone; one; 1.234;
      none, no Snackbar.
- [x] **Story**, by position: the notice, the Snackbar and the list in this order,
      20,4 px apart.
- [x] Ticket 48's **Stories** are unchanged and green.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `48-preview-step.md`

## User stories addressed

- User stories 25, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

None: the notice is the Snackbar component as it is (correction C3), and the step's
column already gives the `--space-6` around it.
