---
status: done
---
# Pending rows

## Parent PRD

`prd.md`

## What to build

Rows the Sparkasse marks as not booked yet are taken out before anything reads them
(correction C3 of the design log, "Corrections by the human", and E5; it wins over the
PRD and the plan). Added after the plan, beside its Phase 11. First used by
`24-rows-in-the-plan.md`.

`packages/domain/src/import/splitPendingRows/splitPendingRows.ts`, with its test:

```ts
export function splitPendingRows(table: CsvTable): {
  rows: string[][];
  // Added by ticket 24 (correction C18): the lines of the rows kept.
  lineNumbers: number[];
  pendingCount: number;
};
```

- A **Pending row** has a cell "Umsatz vorgemerkt" in a column named "Info". Both
  texts are compared whole, in any case and without outer spaces.
- The column is found by its name in the table's columns. The function takes no
  **Column mapping**, so no mapping can bring such a row back.
- `rows` holds all others in file order, their cells unchanged; `pendingCount` is the
  number of those taken out, whatever else stands in them.
- Without a column "Info" every row stays.

**Read**: `CsvTable` in `packages/domain/src/import/parseCsv/parseCsv.ts`;
`bankHeaders.ts` in `packages/domain/src/test-support/bankHeaders/`; design log C3 and
E5; follow `dropClosingLines.test.ts` in `packages/domain/src/import/dropClosingLines/`.

Touches no gate file and nothing under `.claude/`. The issue-loop's agents write
both the code and its tests (`CLAUDE.md`, Tests). **Stop and report**, without a
workaround, when a step seems to need a gate file or a change under `.claude/`,
when a failing test looks wrong, or when **Verify** fails outside this ticket's
files.

**RED checks.** Before the RED commit, the RED step runs these five on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`
- `npm run test:stories`, the full story suite

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: what typecheck cannot find, the
untyped values ESLint reports because of it, and `not-to-unresolvable`. This
ticket has no **Story**, so in the story suite nothing may fail. Every other
finding is fixed before the commit, and the RED report lists the ones left.

## Acceptance criteria

- [x] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [x] Tests, with the Sparkasse's **Header row** and invented rows: pending ones first,
      between and last, counted and gone, the others in file order; "Umsatz gebucht"
      and an empty Info kept; every row pending.
- [x] Tests: another case and outer spaces in the name and in the cell; a pending row
      with a broken day counted all the same; a row too short to have the column kept.
- [x] Tests: "Umsatz vorgemerkt" in another column, as in a purpose, kept; a table
      without a column "Info", such as Postbank's, unchanged with a count of 0.
- [x] The **Mutation score** stays at or above the **Break threshold**.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `08-closing-lines.md`

## User stories addressed

- User stories 25, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- Nothing is left out.
- With two columns named "Info", only the first counts, as `guessMapping` takes the
  first column of a name. The ticket does not describe that table and no test covers
  it.
- The mark is compared whole, so two spaces or a no-break space between its words
  make it another text, and the row stays. Outer blanks of any kind are dropped with
  `trim`. No test covers either form.
- The comparison in any case and without outer spaces stands here a second time, next
  to the one in `columnMapping`: the build does not refactor.
- The same agents of the issue-loop wrote the code and its tests.
