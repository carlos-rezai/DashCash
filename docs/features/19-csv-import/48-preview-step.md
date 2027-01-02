---
status: done
---
# PreviewStep

## Parent PRD

`prd.md`

## What to build

The wizard's second step: four figures, the warning, the suspected **Duplicates** and
the mapping, 1:1 with `ImportWizard.dc.html` but for the list (plan Phase 35; PRD
Implementation Decisions "Renderer components"; design log Q29, P3). Correction C6
(design log, "Corrections by the human", and E9) wins over the PRD, the plan and the
prototype. It is in no wizard before `53-wizard-preview-step.md`.

`apps/desktop/src/renderer/features/import/PreviewStep/` with `PreviewStep.tsx`,
`PreviewStep.styles.ts` and `PreviewStep.stories.tsx`, titled `Features/PreviewStep`:

```ts
type PreviewStepProps = {
  preview: ImportPreview;
  mapping: ColumnMapping;                 // the one to show
  mappingShown: boolean;
  keptDuplicates: readonly number[];      // the choice to show
  onMapping: (mapping: ColumnMapping) => void;
  onShowMapping: () => void;
  onKeptDuplicates: (kept: readonly number[]) => void;
};
```

One below the other, `--space-6` apart:

1. the StatTiles in `StatTileRow`, counts through `formatCount`:

   | Label | Value | Hint |
   | --- | --- | --- |
   | Rows in file | `rowCount` | "15 Sep 2026 – 25 Oct 2026", none without a period |
   | New rows | `newCount` | Will be added to the account |
   | Duplicates skipped | `skippedCount` | Same date, amount, merchant and purpose |
   | Total spending | `totalSpending` as `cents` | Across the new rows |

2. BalanceCheckNotice with the preview's check;
3. DuplicateList with the preview's **Duplicates**;
4. ColumnMappingCard with the preview's columns, first row and profile name.

What renders nothing leaves no gap. The step keeps no state. What it shows for a
**Pending row** follows in `49-preview-step-pending-rows.md`, for an **Unreadable row** in
`50-preview-step-unreadable-rows.md`.

**Read**: the block of `s1` in `docs/design/prototype/ImportWizard.dc.html` (grep
`rowsText`); `StatTile.tsx` in `apps/desktop/src/renderer/components/StatTile/`;
`statTileRow.ts` in `apps/desktop/src/renderer/styles/statTileRow/`; the props of
`BalanceCheckNotice.tsx`, `DuplicateList.tsx` and `ColumnMappingCard.tsx`;
`fakeImport.ts` in `apps/desktop/src/renderer/test-support/`; follow
`FileStep.stories.tsx`.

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
- [x] **Stories**: the sample with every label, value and hint in order and the
      spending in red; counts of 1.234; no period, no hint; no spending, 0,00 €.
- [x] **Stories**, by position: tiles, notice, list and mapping in this order, 20,4 px
      apart; the mapping right below the tiles without a notice and without a
      **Duplicate**.
- [x] **Stories**: a mapping shown that is not the preview's own, and a choice that is
      not the preview's yet; a column chosen, *Show mapping* of a known bank and "Import
      anyway" each reaching their callback; `mappingShown` opening the table.
- [x] Every prop and every style rule has a **Story** that fails without it; the
      **Accessibility check** passes.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `05-stat-tile-row.md`
- Blocked by `44-column-mapping-folded.md`
- Blocked by `45-balance-check-notice.md`
- Blocked by `47-duplicate-list-choice.md`

## User stories addressed

- User stories 25, 26, 27, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

None. The step's stack takes all three rules of the prototype's column that holds each
step, and the tiles' grid is `StatTileRow`.

Deliberate deviation, decided by the human after the first review: the four tiles are
equally high. The prototype's uneven heights come from its preview tool, which puts a
wrapper around each tile, as accepted in `41-file-step.md`. No code changes for it.

Test fix after the review of pull request 46, under the human's standing approval for
test fixes that keep a check equally strict or stricter: `expectRestingColour` looks a
text up as written, and the **Story** passes the spending with its no-break space.

Changed by `81-duplicates-found-and-kept.md`: the third tile reads "Duplicates", with
the count found as its value and the count imported anyway as its hint.
