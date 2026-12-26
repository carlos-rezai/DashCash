---
status: open
---
# Text to rows

## Parent PRD

`prd.md`

## What to build

A bank's text becomes its **Header row** and the rows below it, or nothing when it
is no CSV (plan Phase 7; PRD Implementation Decisions "Domain: reading a file";
design log Q10, A2). Nothing in the app calls it before
`20-import-plan-of-a-bank.md`.

`packages/domain/src/import/parseCsv/parseCsv.ts`, with its test:

```ts
export type CsvTable = { columns: string[]; rows: string[][] };
export function parseCsv(text: string): CsvTable | null;
```

- Cells may be quoted, with doubled quotes, separators and line breaks inside.
  Lines end in LF or CRLF, the last one with or without. Cells keep their text as
  written, spaces included.
- **Delimiter**: the first of semicolon, tab and comma that gives some row three
  filled cells. A cell of spaces alone is not filled.
- **Header row**: the first of the rows with the most filled cells. What stands
  above it is skipped.
- A row without a filled cell is dropped, wherever it stands.
- `null` when no delimiter fits, or no row is left below the **Header row**.

**Read**: design log Q10 and A2; follow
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

- [ ] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [ ] Tests, delimiters: each of the three; a text that two of them would fit gives
      the first; amounts with a comma in a semicolon file stay whole.
- [ ] Tests, cells: a quoted delimiter, a doubled quote, a line break in quotes; LF
      and CRLF, with and without a last line break; a trailing delimiter, giving an
      empty cell; a cell's outer spaces kept.
- [ ] Tests, rows: lines above the header skipped; the first of two rows with
      equally many filled cells is the header; blank lines and rows of empty cells
      dropped, above, between and below.
- [ ] `null` for: an empty text, a prose text with at most one comma in a line, rows
      of two filled cells, a header alone, a header with only blank lines below it.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 12, 18, 19, 20, 24, 77, 78

## Notes

The build lists here what it left out or decided, and why.
