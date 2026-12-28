---
status: in-progress
---
# ColumnMappingCard, the table

## Parent PRD

`prd.md`

## What to build

The table that shows which column feeds which field, 1:1 with `ImportWizard.dc.html`
(plan Phase 32, first half; PRD Implementation Decisions "Renderer components";
design log Q29, I1). Correction C4 (design log, "Corrections by the human", and E4)
wins over the PRD, the plan and the prototype: Soll and Haben are no choice for the
amount. Choosing a column follows in `43-column-mapping-choice.md`, the folded card in
`44-column-mapping-folded.md`.

`apps/desktop/src/renderer/features/import/ColumnMappingCard/` with
`ColumnMappingCard.tsx`, `ColumnMappingCard.styles.ts` and
`ColumnMappingCard.stories.tsx`, titled `Features/ColumnMappingCard`:

```ts
type ColumnMappingCardProps = {
  columns: string[];
  firstRow: string[];
  mapping: ColumnMapping;
};
```

- A Card, padding `lg`, kicker "Column mapping", title "Map the columns once for this
  bank".
- The table on `styles/table`, five rows:

  | Column | Content |
  | --- | --- |
  | DashCash field | "Date", "Amount", "Merchant", "Purpose", "Balance (optional)" |
  | CSV column, 280 px | an sm Select named by its field, the mapped column chosen |
  | First row | the first row's cell of that column, as the file has it; muted, tabular figures |

- Each Select offers the columns in file order, then "(none)"; that of Amount only the
  columns whose name `canHoldAmount` accepts. An option's value is the column's place in
  the file as a text; "(none)" has a value of its own, not an empty one, so it reads
  like any choice.
- For "(none)", and for a cell the first row does not have, the third cell is empty.
- Choosing does nothing until ticket 43.

The prototype's `width: 280px` stands on the cell. Every value is a **Theme** token:
an existing one that fits is reused; a new one holds exactly the prototype's value.

**Read**: the table of `mappingShown` in
`docs/design/prototype/ImportWizard.dc.html` (grep it) with `mapFields`;
`table.ts` in `apps/desktop/src/renderer/styles/table/`; `Select.tsx` in
`apps/desktop/src/renderer/primitives/Select/`; `canHoldAmount` in
`packages/domain/src/import/columnMapping/columnMapping.ts`; `fakeImport.ts` in
`apps/desktop/src/renderer/test-support/`. Follow, named parts only since the file is
over 1.000 lines long, `RuleList.stories.tsx`'s `TableStyles`, `Columns` and `rowsOf`
in `apps/desktop/src/renderer/features/categories/RuleList/`.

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
- [x] **Stories**: the sample's titles, column names and five rows, each with its
      field, its chosen column and its first value; a field mapped to "(none)" with
      an empty third cell; a first row shorter than the header.
- [x] **Story**: a Select's options in file order with "(none)" last, and each
      Select's accessible name.
- [x] **Story**, Postbank's columns: "Soll" and "Haben" missing from the Amount Select
      alone, "Betrag" chosen there and "Währung" behind them with its own place.
- [x] **Stories**: the column's 280 px and the Selects filling it, by position; the
      28 px of a Select; the muted, tabular first values.
- [x] Every prop and every style rule has a **Story** that fails without it; the
      **Accessibility check** passes.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `09-column-mapping.md`
- Blocked by `29-fake-import.md`

## User stories addressed

- User stories 31, 33, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- None left out: the `width: 280px` of the second cell and the muted colour and
  tabular figures of the third each have a **Story** that fails without it.
