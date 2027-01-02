---
status: done
---
# The import plan: rows and period

## Parent PRD

`prd.md`

## What to build

The plan reads the file's rows and says how many there are and what they cover (plan
Phase 20, second half; PRD Implementation Decisions "Main process"; design log Q14,
I1). Corrections C1 and C3 (design log, "Corrections by the human", E2 and E5) win over
the PRD and the plan: a **Closing line** is no row, and **Pending rows** are left out
and counted. Which rows are new follows in `25-duplicates-in-the-plan.md`.

`apps/desktop/src/main/db/planImport/planImport.ts`: `ImportPlan` gains

```ts
rows: ImportRow[];                 // the readable rows, in file order
rowCount: number;                  // with the Unreadable and the Pending rows
unreadableLines: number[];         // the Unreadable rows' lines in the file, ascending
pendingCount: number;
period: { from: string; to: string } | null;
```

- The table goes through `splitPendingRows` before any mapping is applied, its rest
  through `readImportRows` with the plan's mapping. So a **Pending row** is never
  readable or unreadable, whatever the mapping, and a row's place is the same for
  every mapping.
- Correction C13: a row with a filled cell beyond the **Header row**'s last column is an
  **Unreadable row**, even when its day and amount read; empty cells there, blank ones
  included, are ignored.
- Correction C14: a row whose cell in the column named "Währung" or "Waehrung" is no
  currency code is an **Unreadable row**, even when its day and amount read. A code is
  three letters, in any case and without outer spaces; an empty or missing cell is
  none. The column is found by its name, in any case and without outer spaces, not
  through the mapping. A file without such a column is not checked.
- `readImportRows` decides C13 and C14: it takes the **Header row** as a third argument,
  `columns: readonly string[]`. The rows around such a row keep their places. A
  **Pending row** stays one either way.
- Correction C18: an **Unreadable row** is known by the line of the file it starts on, as
  an editor shows it: from 1 at the top, the lines above the **Header row**, blank ones
  and line breaks inside quotes included. `parseCsv` gives `lineNumbers: number[]`, one
  per row, in its `CsvTable`; `splitPendingRows` gives those of the rows it keeps, under
  the same name; `readImportRows` gives `unreadablePlaces: number[]` in place of
  `unreadableCount`; the plan joins them. A row's `place` stays as it is (E7).
- `rowCount` is every row of the table: readable, unreadable and pending.
- `period` runs from the earliest to the latest day of the readable rows, whichever
  way the file runs; `null` without one.

**Read**: `planImport.ts` and `planImport.test.ts`, which this ticket extends and
follows; `parseCsv.ts`, `readImportRows.ts` and `splitPendingRows.ts` in
`packages/domain/src/import/`; `bankHeaders.ts` in
`packages/domain/src/test-support/bankHeaders/`; design log E5, C13, C14 and C18.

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
- [x] Tests, rows: the readable rows in file order; an **Unreadable row**, the last
      one of the file too, in `rowCount` and `unreadableLines` and not in `rows`; a
      "Kontostand" line in none; the rows read with a mapping of the request, not the profile's.
- [x] Tests, a Sparkasse file with **Pending rows**: in `rowCount` and `pendingCount`,
      in no other field, their later day not in the period; the same counts with
      another mapping, one without an amount included; every row pending: no rows, no
      period, nothing unreadable.
- [x] Tests, period: a file with the newest row first, one with it last and an
      unsorted one; one row; none readable, `null`.
- [x] Tests, C13, in `readImportRows.test.ts` and through the plan: a row with one empty
      cell beyond the columns, with several and with a blank one is read as without
      them; a row with a filled cell there is unreadable though its day and amount read,
      also behind an empty one, and the next row keeps its place.
- [x] Test, C14, through the plan: a Renault Bank file, by its **Header row**, with an
      invented row of −86,40 € whose unquoted purpose is "Rechnung; 4471" and whose last
      column is empty: the row is unreadable, not read as +4.471,00 €; the same row
      without that semicolon is read as −86,40 €.
- [x] Tests, C14, in `readImportRows.test.ts`: both names of the column, in another case
      and with outer spaces; EUR, another code, "eur" and " EUR " read; an amount, an
      empty cell, a missing one, "€", two letters and four are unreadable; without such a
      column nothing is checked.
- [x] Tests, C18, in `parseCsv.test.ts`: the line of each row with the **Header row**
      first and with lines above it, with a blank line between rows, below a row with a
      line break inside quotes, and with CRLF and LF.
- [x] Tests, C18, through the plan: the first and the last row unreadable; one between
      and one below **Pending rows**; every row unreadable; none, `[]`.
- [x] The tests of tickets 07 and 12 change only by `lineNumbers`, ticket 13's only by
      the new argument and `unreadablePlaces`, ticket 23's only by the new fields and,
      where a row's currency cell is empty, by EUR in it.
- [x] The **Mutation score** of the domain files this ticket changes, from a run with
      `--mutate` on them alone (correction C19), is at or above the **Break threshold**.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `12-pending-rows.md`
- Blocked by `13-import-rows.md`
- Blocked by `23-import-plan-of-a-bank.md`

## User stories addressed

- User stories 24, 25, 38, 75, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- `firstRow` stays what ticket 23 made it: the first row below the **Header row**, a
  **Pending row** included. No test decides it.
- With both currency columns, "Währung" and "Waehrung", or one of them twice, only the
  first is checked, as `splitPendingRows` takes the first "Info". No test decides it.
- A letter of a currency code is A to Z, so a cell such as "ÄUR" is none. No test
  decides it.
- The period is worked out in `planImport.ts` from the days, which sort by time as ISO
  texts; no new domain module. The tests decide the result, not the place.
- Mutation run (C19) on `parseCsv.ts`, `splitPendingRows.ts` and `readImportRows.ts`:
  99.36. The one survivor, `readImportRows.ts` line 43, makes `column === null` false
  and changes nothing, since `row[null]` is empty too.
