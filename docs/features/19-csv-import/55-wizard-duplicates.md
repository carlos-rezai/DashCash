---
status: done
---
# ImportWizard, duplicates on the Preview step

## Parent PRD

`prd.md`

## What to build

The user keeps a suspected **Duplicate**, and every figure and the button follow
(correction C6 of the design log, "Corrections by the human", E7 and E8; it wins over
the PRD, the plan and the prototype). Added after the plan, beside its Phase 38.

In `apps/desktop/src/renderer/features/import/ImportWizard/ImportWizard.tsx`:

- The PreviewStep gets the hook's `keptDuplicates` and `chooseDuplicates`. The checkbox
  shows the choice at once, the tiles and "Import 21 rows" follow with the answer; until
  then the primary button is disabled, as for a column.
- The choice is kept while the user goes back and forth. Another account, another file
  and another column reset it, as the hook does; the wizard holds nothing of it.

**Read**: `ImportWizard.tsx` and `ImportWizard.stories.tsx`, which this ticket extends:
follow its **Stories** of a column chosen on the Preview step (ticket 54); the type
`useImportPreview.ts` returns; `holdAnswer.ts` and `fakeImport.ts` in
`apps/desktop/src/renderer/test-support/`; design log E7 and E8.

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
- [x] **Stories**: one **Duplicate** kept, one request with its place, then 21 new rows,
      4 skipped, the new total spending and "Import 21 rows"; given back, the first
      figures again.
- [x] **Story**: the button disabled while the answer is pending, the box checked
      already.
- [x] **Stories**: the choice still there after going back and forth; none after
      another account was chosen on the first step.
- [x] **Story**: a failed choice shows the title-only error, and the box and the figures
      are those of the last answer.
- [x] Ticket 54's **Stories** are unchanged and green.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `54-wizard-choice-on-the-preview-step.md`

## User stories addressed

- User stories 26, 35, 49, 50, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

None: the build adds no styling.

Changed by `81-duplicates-found-and-kept.md`: with one **Duplicate** kept, the third
tile reads "5 found" and "1 imported anyway" in place of "4 skipped".
