---
status: done
---
# Text to rows

## Parent PRD

`prd.md`

## What to build

A bank's text becomes its **Header row** and the rows below it, or nothing when it
is no CSV (plan Phase 7; PRD Implementation Decisions "Domain: reading a file";
design log Q10, A2). The **Header row** is found, never assumed to be the first line,
and quoted cells are read correctly: corrections C1 and C2 (design log, "Corrections by
the human", and E2), which win over the PRD and the plan. The lines after the table
follow in `08-closing-lines.md`. Nothing in the app calls it before
`23-import-plan-of-a-bank.md`.

`packages/domain/src/import/parseCsv/parseCsv.ts`, with its test:

```ts
export type CsvTable = {
  columns: string[];
  rows: string[][];
  // Added by ticket 24 (correction C18): the line of the text each row starts
  // on, from 1 at the top.
  lineNumbers: number[];
};
export function parseCsv(text: string): CsvTable | null;
```

- A cell that starts with a quote is quoted, with doubled quotes, delimiters and line
  breaks inside; a quote inside any other cell is text. Lines end in LF or CRLF, the
  last one with or without. Cells keep their text as written, spaces included.
- **Delimiter**: the first of semicolon, tab and comma that gives some row three
  filled cells. A cell of spaces alone is not filled.
- **Header row**: the first of the rows with the most filled cells. What stands
  above it, such as account details, the period and a balance, is skipped.
- A row without a filled cell is dropped, wherever it stands.
- `null` when no delimiter fits, when no row is left below the **Header row**, and
  when a quoted cell is never closed: it would swallow the rows after it.

`packages/domain/src/test-support/bankHeaders/bankHeaders.ts` holds the **Header rows**
of the three real exports, each as one line of text, verbatim from the design log's
"Corrections by the human": `POSTBANK_HEADER`, `SPARKASSE_HEADER` and
`RENAULT_BANK_HEADER`. The tests of later tickets take them from there, main's as
`@dashcash/domain/test-support/bankHeaders/bankHeaders`. Every row below them is
invented by its test.

**Read**: design log Q10, A2, C1, C2 and E2; follow
`packages/domain/src/rules/normaliseMerchant/normaliseMerchant.test.ts`.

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
- [x] Tests, the three exports: each of the three **Header rows** with invented rows
      below it, among them rows with several empty cells, gives its 18, 17 and 18
      columns without quotes; the Postbank one also below invented lines with account
      details, a period and "Letzter Kontostand;;;;1.234,56;EUR".
- [x] Tests, delimiters: each of the three; a text that two of them would fit gives
      the first; amounts with a comma in a semicolon file stay whole.
- [x] Tests, cells: a quoted delimiter, a doubled quote, a line break in quotes, a
      quote inside an unquoted cell; LF and CRLF, with and without a last line break;
      a trailing delimiter, giving an empty cell; a cell's outer spaces kept.
- [x] Tests, rows: the first of two rows with equally many filled cells is the header;
      blank lines and rows of empty cells dropped, above, between and below.
- [x] `null` for: an empty text, a prose text with at most one comma in a line, rows
      of two filled cells, a header alone, a header with only blank lines below it, a
      quote never closed.
- [x] The **Mutation score** stays at or above the **Break threshold**.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 12, 18, 19, 20, 24, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- A quoted cell with text between its closing quote and the delimiter or the line
  end counts as never closed, so `"Nord" Kiel` gives `null`. Otherwise a quote
  missing at a line end is closed by the first quote of the next line, the two lines
  become one row and a booking disappears (E1, E2). The cost: a file with unescaped
  inner quotes is refused, visibly.
- A delimiter is chosen by the rows it reads, a quoted cell left open included. Only
  the chosen delimiter's open quote makes the result `null`, so a quote that stays
  open under an earlier delimiter does not hide a later one.
