---
status: done
---
# The stated balance

## Parent PRD

`prd.md`

## What to build

The balance a bank's file states, and for which day (plan Phase 17; PRD
Implementation Decisions "Domain: planning an import"; design log Q18). First used
by `26-balance-check-in-the-plan.md`. By corrections C1 and C3 (design log,
"Corrections by the human") neither a **Closing line** nor a **Pending row** is among
its rows; C5 makes Renault Bank's "Saldo nach Buchung" such a balance column.

`packages/domain/src/import/findStatedBalance/findStatedBalance.ts`, with its test:

```ts
export function findStatedBalance(
  rows: readonly ImportRow[],
): { day: string; cents: Cents } | null;
```

- It is the balance cell (`balanceText`, read with `parseBankAmount`) of the newest
  row, for that row's day.
- The newest is the first row when its day is the last row's or later, else the
  last row.
- `null` when that cell is empty or cannot be read, and without rows. It never
  falls back to another row. A mapping without a balance column leaves every
  `balanceText` empty, so it needs no parameter.

**Read**: `readImportRows.ts` for `ImportRow` and `parseBankAmount.ts` in
`packages/domain/src/import/`; follow `findDuplicates.test.ts` (ticket 16).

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
- [x] Tests: a file with the newest row first; one with it last; several rows of one
      day, the first; one row; a negative balance.
- [x] `null` for: an empty cell and an unreadable one in the newest row, with a
      readable one in another row; no rows.
- [x] The **Mutation score** stays at or above the **Break threshold**.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `13-import-rows.md`
- Blocked by `16-duplicates.md`

## User stories addressed

- User stories 28, 30, 77, 78

## Notes

Nothing was left out, and the ticket and its tests settle every result.

- `findStatedBalance` asks only the last row whether there are rows, and reads the
  first as `rows[0] ?? last`. The fallback is there for the type alone and cannot
  be reached, so no test decides it; a second `undefined` check would have left a
  mutant no test could kill.
