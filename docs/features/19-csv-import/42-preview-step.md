---
status: open
---
# PreviewStep

## Parent PRD

`prd.md`

## What to build

The wizard's second step: four figures, the warning and the mapping, 1:1 with
`ImportWizard.dc.html` (plan Phase 35; PRD Implementation Decisions "Renderer
components"; design log Q29, P3). It is in no wizard before
`46-wizard-preview-step.md`.

`apps/desktop/src/renderer/features/import/PreviewStep/` with `PreviewStep.tsx`,
`PreviewStep.styles.ts` and `PreviewStep.stories.tsx`, titled `Features/PreviewStep`:

```ts
type PreviewStepProps = {
  preview: ImportPreview;
  mapping: ColumnMapping;                 // the one to show
  mappingShown: boolean;
  onMapping: (mapping: ColumnMapping) => void;
  onShowMapping: () => void;
};
```

One below the other, `--space-6` apart:

1. the StatTiles in `StatTileRow`, counts through `formatCount`:

   | Label | Value | Hint |
   | --- | --- | --- |
   | Rows in file | `rowCount` | "15 Sep 2026 – 25 Oct 2026", none without a period |
   | New rows | `newCount` | Will be added to the account |
   | Duplicates skipped | `duplicateCount` | Same date, amount, merchant and purpose |
   | Total spending | `totalSpending` as `cents` | Across the new rows |

2. BalanceCheckNotice with the preview's check, which leaves no gap when it renders
   nothing;
3. ColumnMappingCard with the preview's columns, first row and profile name.

The step keeps no state. What it shows for an **Unreadable row** follows in
`43-preview-step-unreadable-rows.md`.

**Read**: the block of `s1` in `docs/design/prototype/ImportWizard.dc.html` (grep
`rowsText`); `StatTile.tsx` in `apps/desktop/src/renderer/components/StatTile/`;
`statTileRow.ts` in `apps/desktop/src/renderer/styles/`; the props of
`BalanceCheckNotice.tsx` and `ColumnMappingCard.tsx`; `fakeImport.ts` in
`apps/desktop/src/renderer/test-support/`; follow `FileStep.stories.tsx`.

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

- [ ] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [ ] **Stories**: the sample with every label, value and hint in order and the
      spending in red; counts of 1.234; no period, no hint; no spending, 0,00 €.
- [ ] **Stories**, by position: the notice between the tiles and the mapping, and the
      mapping right below the tiles without one, 20,4 px apart each time.
- [ ] **Stories**: a mapping shown that is not the preview's own; a column chosen and
      *Show mapping* of a known bank each reaching their callback; `mappingShown`
      opening the table.
- [ ] Every prop and every style rule has a **Story** that fails without it; the
      **Accessibility check** passes.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `05-stat-tile-row.md`
- Blocked by `40-column-mapping-folded.md`
- Blocked by `41-balance-check-notice.md`

## User stories addressed

- User stories 25, 26, 27, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.
