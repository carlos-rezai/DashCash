---
status: done
---
# The end of the table

## Parent PRD

`prd.md`

## What to build

A closing balance line below the table is no row, while a damaged last row stays one
(correction C1 of the design log, "Corrections by the human", and E1; it wins over the
PRD, the plan and Q14). Added after the plan, beside its Phase 7.

`packages/domain/src/import/dropClosingLines/dropClosingLines.ts`, with its test:
`dropClosingLines(rows: readonly string[][]): string[][]`. `parseCsv` gives its rows
through it, so nothing later sees a **Closing line**.

- Going up from the last row, a row goes as long as it is a **Closing line**. The
  first one that is none ends the search; what stands above it always stays.
- A **Closing line** is known by its first filled cell alone. That cell starts with
  "Kontostand", "Saldo", "Endsaldo", "Schlusssaldo", "Abschlusssaldo", "Anfangssaldo",
  "Summe" or "Gesamtsumme", in any case, also after "Letzter", "Neuer", "Alter" or
  "Aktueller". After the word it may hold only a day, an amount, "€" or "EUR", a colon
  and "am", "vom", "per" or "zum". Day and month have one digit or two (correction C9
  of the design log, "Further corrections by the human").
- Blank lines after a **Closing line**, between two of them or below the last row
  change nothing: `parseCsv` has dropped them before (correction C10, same section).
- Its other cells are not looked at: a readable day or amount in any of them, in the
  date or amount column too, does not make it a row.
- Every other row stays, however short, empty or broken. `readImportRows` counts it as
  unreadable then; nothing is dropped silently.
- `parseCsv` gives `null` when only **Closing lines** stand below the **Header row**.

**Read**: `parseCsv.ts` and `parseCsv.test.ts`, which this ticket extends and follows;
`bankHeaders.ts` in `packages/domain/src/test-support/bankHeaders/`; design log C1, C9,
C10, E1 and E2.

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
- [x] Tests, dropped: "Kontostand" with a day in the next cell and an amount in
      another; one with a readable day in the date column and an amount in the amount
      column; "Kontostand am 25.10.2026: 1.234,56 EUR" in one cell, and the same with
      "5.7.2026"; "Alter Kontostand" and "SUMME"; two **Closing lines** in a row; a first cell that is empty before
      the word.
- [x] Tests, kept: a last row cut short after its day; one with a broken day and a
      good amount; one with neither; a note such as "Alle Angaben ohne Gewähr"; a
      last row whose first cell is "Saldo Cafe"; "Kontostand" in a later cell only; a
      **Closing line** with a row below it.
- [x] Tests, `parseCsv`: a Postbank file with a preamble and a "Kontostand" line gives
      the rows between them, also with blank lines before and after the "Kontostand"
      line; one with a **Closing line** alone below the header gives `null`.
- [x] The **Mutation score** stays at or above the **Break threshold**.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `07-parse-csv.md`

## User stories addressed

- User stories 24, 38, 77, 78

## Notes

The build lists here what it left out or decided, and why.

Forms of the first cell that the ticket and its tests leave open. A row kept by mistake
blocks the **Import** as an **Unreadable row**, a row dropped by mistake is a booking
lost without a word, so an open form is kept:

- The word, a day, an amount, a currency and "am", "vom", "per" or "zum" stand apart by
  spaces or a colon; only "€" or "EUR" may touch its amount. "Kontostand1,00" is a row.
- An amount is written as a bank's amount (design log Q13 and A1): German notation, full
  stops only between groups of three, one or two decimals or none, with a plus, a minus,
  U+2212 or no sign before it. "1,234.56", "1.234,567" and "1.234,56-" keep the row.
- A day is "D.M.YY", "D.M.YYYY" or "YYYY-MM-DD", judged by its form, not by the calendar.
  A day without a year and a range with a dash keep the row.
- "Euro", "Schlußsaldo", brackets and any other word or sign keep the row.

Decided the other way: the parts after the word may stand in any order and more than
once, and "am", "vom", "per", "zum" and "EUR" are read in any case, like the word.
