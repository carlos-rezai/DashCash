---
status: in-progress
---
# Duplicates found and imported anyway

## Parent PRD

`prd.md`

## What to build

The preview, the Summary step and the done card say how many **Duplicates** the file
holds and how many of them are **Kept duplicates**. Decided by the human after the
investigation in `design-log.md` D6: with every **Duplicate** kept, "Duplicates
skipped" read 0, as if the file had none. This wins over the prototype's tile and
sentence (D7).

Found is the length of the preview's `duplicates`; kept is found less `skippedCount`.
The **Channel** and main do not change.

- **PreviewStep**, third tile: label "Duplicates", value "106 found", hint "106
  imported anyway". It is always there, also with "0 found" and "0 imported anyway".
  The tile keeps its place and look; the prototype's hint "Same date, amount, merchant
  and purpose" goes.
- **SummaryStep**: a line above "Target: …", in the same `TargetLine` style, "106
  duplicates found · 106 imported anyway". It is absent when the file holds no
  **Duplicate**, as the list on the Preview step is.
- **ImportDoneCard**: the sentence about duplicates becomes "106 duplicates found ·
  106 imported anyway.", after the one about uncategorised rows; also with "0
  duplicates found · 0 imported anyway.". The prop `skippedCount` gives way to
  `foundCount` and `keptCount`, which the wizard takes from the preview that was sent.

In the singular "1 duplicate found". Counts go through `formatCount` or
`describeCount`. The words of the Summary step and the done card come from one function,
`apps/desktop/src/renderer/features/import/describeDuplicates/describeDuplicates.ts`
with `describeDuplicates(foundCount: number, keptCount: number): string`, without the
full stop.

This ticket approves changing the existing **Stories** and the end-to-end test "Import a
CSV" where they pin the old label, hint, sentence or prop, only to pin the new ones
exactly; no check becomes looser.

Add one line to the Notes of `48-preview-step.md`, `60-summary-target.md` and
`70-done-card-result.md` that names this ticket and what it changed there.

**Read**: `PreviewStep.tsx`, `SummaryStep.tsx`, `SummaryStep.styles.ts`,
`ImportDoneCard.tsx` and `ImportWizard.tsx` in
`apps/desktop/src/renderer/features/import/`, each with its **Stories**, which this
ticket extends; `describeCount.ts` in `apps/desktop/src/renderer/utils/describeCount/`;
`fakeImport.ts` in `apps/desktop/src/renderer/test-support/`; `e2e/import-csv.spec.ts`.
In the long `ImportWizard.stories.tsx` only what greps for `skipped` and `Kept` find.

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
story suite this ticket's own new or changed **Stories** and files that cannot load
because of such an import. Every other finding is fixed before the commit, and the RED
report lists the ones left.

## Acceptance criteria

- [ ] A RED commit adds or changes the tests and fails on them; the RED checks pass.
- [ ] Unit tests of `describeDuplicates`: none found; 1 found, kept and not; several
      found with none, some and all kept; over a thousand of both.
- [ ] **Stories** of PreviewStep, label, value and hint verbatim: no **Duplicate**;
      none, some and all kept.
- [ ] **Stories** of SummaryStep: the line with some and with all kept, above the target
      line and looking like it; no line without a **Duplicate**.
- [ ] **Stories** of ImportDoneCard, the sentence verbatim: some and all kept, one
      found, none found.
- [ ] A **Story** of ImportWizard: with every **Duplicate** kept, the Preview step, the
      Summary step and the done card give the same two numbers.
- [ ] The end-to-end test "Import a CSV" reads the new texts.
- [ ] "Duplicates skipped" and "were skipped" stand nowhere in `apps/` or `e2e/`.
- [ ] Every prop has a **Story** that fails without it; the **Accessibility check**
      passes.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify:full` is green.

## Blocked by

- Blocked by `79-last-import-on-the-card.md`

## User stories addressed

- User stories 26, 52, 77, 78

## Notes
