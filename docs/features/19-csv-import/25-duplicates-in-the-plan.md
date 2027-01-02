---
status: done
---
# The import plan: duplicates

## Parent PRD

`prd.md`

## What to build

The plan names every suspected **Duplicate**, checks the user's decisions and says
which rows are new and what they spend (plan Phase 21; PRD Implementation Decisions
"Main process"; design log Q15, Q16). By correction C6 (design log, "Corrections by
the human", and E7), which wins over the PRD and the plan, no **Duplicate** is skipped
silently.

`apps/desktop/src/main/db/planImport/planImport.ts`: `ImportPlan` gains

```ts
duplicates: ImportRow[];           // every suspected one, kept or not
newRows: ImportRow[];              // with the Kept duplicates, in file order
skippedCount: number;              // the Duplicates not kept
totalSpending: Cents;              // of the New rows
```

- `planImport` reads the account's stored **Transactions**, in creation order, and
  uses `findDuplicates`, `chooseNewRows` with the request's `keptDuplicates`, and
  `sumSpending`.
- A place that names no **Duplicate** of this file, account and mapping throws, so the
  preview and the commit refuse it alike.
- A stored **Transaction** whose day fails `isIsoDay`, whose **Cents** fail
  `isCents`, or whose texts are none throws: values are checked in code, never by
  SQLite.
- `rowCount` and `period` still cover all readable rows, **Duplicates** included.

**Read**: `planImport.ts` and `planImport.test.ts`, which this ticket extends and
follows; `findDuplicates.ts`, `chooseNewRows.ts` and `sumSpending.ts` in
`packages/domain/src/import/`; `importRows.ts` in
`apps/desktop/src/main/db/test-support/`; design log E7.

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
- [x] Tests: a file with nothing stored, all new; an overlapping file with its
      **Duplicates** and its new rows, each in file order; a file of only
      **Duplicates**, no new row and a total of 0; the same rows stored in another
      account, all new.
- [x] Tests, kept: one of two **Duplicates** kept is in the new rows and the total
      spending and still in `duplicates`, and `skippedCount` is 1; the place of a new
      row, of an **Unreadable row** and of none each throw.
- [x] Tests: the total spending without income; `rowCount` as the sum of new rows,
      skipped, pending and unreadable ones; the period over all readable rows.
- [x] Tests: a stored **Transaction** with a malformed day, and one whose cents are
      no whole number, each throw.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `14-total-spending.md`
- Blocked by `17-kept-duplicates.md`
- Blocked by `24-rows-in-the-plan.md`

## User stories addressed

- User stories 26, 27, 58, 64, 75, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- The stored **Transactions** are read with `ORDER BY rowid`, as the other db modules
  read in creation order. No test decides it: the order changes no field of the plan.
- Only the account's own **Transactions** are read, so a malformed one of another
  account does not throw here. No test decides the latter.
- Stored texts are none when they are no string; an empty text is a text. No test
  stores an empty one that only this check would refuse.
- A file that is no CSV still gives null before any **Transaction** is read, so its
  kept places are not looked at: it has no rows. No test decides it.
- `skippedCount` is the readable rows less the New rows, which only **Duplicates**
  leave; the tests decide its value.
