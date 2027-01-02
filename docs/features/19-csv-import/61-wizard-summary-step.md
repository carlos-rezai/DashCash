---
status: done
---
# ImportWizard, the Summary step

## Parent PRD

`prd.md`

## What to build

The wizard has all three steps of this feature (plan Phase 44; PRD Implementation
Decisions "Renderer components"; design log Q4, Q30).

In `apps/desktop/src/renderer/features/import/ImportWizard/ImportWizard.tsx`:

- "Summary" joins the one list of step names. The Stepper, "Step 2 of 3" and the
  labels follow from it: "Preview", "Summary", and "Import 20 rows" on the last step.
- The third step is the SummaryStep with the hook's preview and the name of the
  account the preview is for.
- What disables the button stays: no file, a missing answer, an **Unreadable row**
  from the Preview step on.

The RED step changes the **Stories** of tickets 51 to 55 where they name the number
of steps or the step the import button is on, and in nothing else.

**Read**: `ImportWizard.tsx` and `ImportWizard.stories.tsx`, which this ticket
extends; its **Story** that goes forward and back is the one to follow; the props of
`SummaryStep.tsx`.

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
of such an import. A **Story** these criteria change counts as new. Every other
finding is fixed before the commit, and the RED report lists the ones left.

## Acceptance criteria

- [x] A RED commit adds and changes the **Stories** and fails on them; the RED checks
      pass.
- [x] **Story**: from File over Preview to Summary, with each step line, each button's
      label and icon, and the figures of the last step.
- [x] **Stories**: back from Summary by *Back*, step by step, and by each of the two
      ticked steps.
- [x] **Story**: one **Duplicate** kept on the Preview step gives "Import 21 rows" and 21
      left uncategorised on the last one (correction C6 of the design log, "Corrections
      by the human").
- [x] **Stories**: "Import 1 row" on the last step; another target account chosen
      first, named in "Target: …".
- [x] The earlier **Stories** change only as said above.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `55-wizard-duplicates.md`
- Blocked by `60-summary-target.md`

## User stories addressed

- User stories 46, 47, 48, 50, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- No prototype rule is left out: the ticket adds no styling. The third step is the
  SummaryStep as it is.
- A missing target account has no fallback: the SummaryStep is rendered for the
  account found. There is no preview without a stored account, since main refuses to
  preview one it does not store, and the chosen account cannot change on the last
  step.
- The last step's button still does nothing; ticket 72 gives it its work.
- What disables the button is unchanged and is the same rule on the Preview and the
  Summary step.
- Changed by `82-no-import-without-a-row.md`: without a **New row** the last step's
  button is disabled.
