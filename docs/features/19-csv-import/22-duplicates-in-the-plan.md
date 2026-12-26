---
status: open
---
# The import plan: duplicates

## Parent PRD

`prd.md`

## What to build

The plan says which rows are new, how many are **Duplicates** and what the new ones
spend (plan Phase 21; PRD Implementation Decisions "Main process"; design log Q15,
Q16).

`apps/desktop/src/main/db/planImport/planImport.ts`: `ImportPlan` gains

```ts
newRows: ImportRow[];
duplicateCount: number;
totalSpending: Cents;              // of the New rows
```

- `planImport` reads the account's stored **Transactions**, in creation order, and
  uses `findDuplicates` and `sumSpending`.
- A stored **Transaction** whose day fails `isIsoDay`, whose **Cents** fail
  `isCents`, or whose texts are none throws: values are checked in code, never by
  SQLite.
- `rowCount` and `period` still cover all readable rows, **Duplicates** included.

**Read**: `planImport.ts` and `planImport.test.ts`, which this ticket extends and
follows; `findDuplicates.ts` and `sumSpending.ts` in `packages/domain/src/import/`;
`importRows.ts` in `apps/desktop/src/main/db/test-support/`.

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
- [ ] Tests: a file with nothing stored, all new; an overlapping file with its new
      rows in file order; a file of only **Duplicates**, no new row and a total of 0;
      the same rows stored in another account, all new.
- [ ] Tests: the total spending without the **Duplicates** and without income; the
      number of rows and the period over all of them.
- [ ] Tests: a stored **Transaction** with a malformed day, and one whose cents are
      no whole number, each throw.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `12-total-spending.md`
- Blocked by `14-duplicates.md`
- Blocked by `21-rows-in-the-plan.md`

## User stories addressed

- User stories 26, 27, 58, 64, 77, 78

## Notes

The build lists here what it left out or decided, and why.
