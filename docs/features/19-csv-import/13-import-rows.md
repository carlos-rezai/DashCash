---
status: done
---
# The rows of an import

## Parent PRD

`prd.md`

## What to build

The rows of a CSV become readable rows, and those that cannot be read are counted
(plan Phase 11; PRD Implementation Decisions "Domain: reading a file"; design log
Q14, A2). Corrections C1 and C6 (design log, "Corrections by the human", E2 and E7)
win over the PRD and the plan: every row it gets is a row of the table, so none is
left out as a footer, and each carries its place. Nothing in the app calls it before
`24-rows-in-the-plan.md`.

`packages/domain/src/import/readImportRows/readImportRows.ts`, with its test:

```ts
export type Transaction = {
  day: string; cents: Cents; merchant: string; purpose: string;
};
export type ImportRow = Transaction & {
  // Its number among the rows given, from 0: a file's rows without its Closing
  // lines and Pending rows, so the same for every mapping and account.
  place: number;
  // The text of the balance cell, for the Stated balance.
  balanceText: string;
};
export function readImportRows(
  rows: readonly (readonly string[])[],
  mapping: ColumnMapping,
  // The Header row, added by ticket 24 (corrections C13 and C14).
  columns: readonly string[],
): { rows: ImportRow[]; unreadablePlaces: number[] };
```

- Day and amount both read: a readable row, in file order, its texts as written,
  unless its cells may have moved (ticket 24). A row with a filled cell beyond the
  **Header row**'s last column is an **Unreadable row** (C13), and so is one whose cell
  in the column named "Währung" or "Waehrung" is no currency code of three letters
  (C14).
- Else an **Unreadable row**: also when neither reads, and wherever it stands, the
  last one included.
- `unreadablePlaces` holds the places of the **Unreadable rows**, ascending (ticket 24,
  in place of `unreadableCount`).
- `place` counts the unreadable rows too, so it never shifts.
- A cell the row does not have reads as empty. An empty merchant is no error.
  Purpose or balance without a column reads as empty.
- Date, amount or merchant without a column: every row is unreadable, `rows` is empty
  and `unreadablePlaces` holds every place.

**Read**: `parseBankDay.ts`, `parseBankAmount.ts` and `columnMapping.ts` in
`packages/domain/src/import/`; design log Q14, C1, E2 and E7; follow the first cases of
`packages/domain/src/rules/findMatchingRule/findMatchingRule.test.ts`.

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
- [x] Tests, rows: two readable rows in file order with every field; only the day
      readable, only the amount, and neither, each counted, between two good rows and
      as the last row; a row cut short after its day counted; an empty merchant
      accepted; merchant and purpose with their spaces and capitals.
- [x] Tests, places: from 0 in file order; the rows after an unreadable one keep
      theirs; the same row has the same place under another mapping.
- [x] Tests, columns: purpose and balance without a column read as empty; date,
      amount and merchant without one, each alone, makes every row unreadable; no rows
      give no unreadable place (a count of 0 before ticket 24).
- [x] The **Mutation score** stays at or above the **Break threshold**.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `09-column-mapping.md`
- Blocked by `10-bank-day.md`
- Blocked by `11-bank-amount.md`

## User stories addressed

- User stories 24, 34, 37, 38, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- Nothing is left out.
- A row where neither the day nor the amount reads is counted, as this ticket and
  correction E2 say; the PRD's older rule to leave it out does not apply. A row with
  no cell, or with empty cells only, is counted the same way.
- Two fields may name the same column, and each then reads it. The mapping is not
  checked here. No test covers this form.
- Cells in columns the mapping does not name are ignored, but for two that ticket 24
  reads: a filled cell beyond the **Header row**'s last column (C13) and the currency
  column's cell (C14) can make the row unreadable.
- Only the merchant's column is asked for: without a column for the date or the
  amount the cell reads as empty, which neither parser accepts.
- One mutant survives and is equivalent: without the check for a missing column,
  `row[null]` reads as empty as well.
- The same agents of the issue-loop wrote the code and its tests.
