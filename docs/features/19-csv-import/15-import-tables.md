---
status: done
---
# The import tables

## Parent PRD

`prd.md`

## What to build

A new **Database** and an existing one hold the three empty import tables and keep
everything else (plan Phase 13; PRD Implementation Decisions "Schema"; design log
Q22).

- `apps/desktop/src/main/db/migrations/migrations.ts`: `MIGRATIONS` gains version 5,
  `create the import tables`, with exactly the SQL of design log Q22:
  `bank_profiles`, `imports`, `transactions` and the index `transactions_by_account`.
  No row is stored. The earlier **Migrations** are not touched.
- `apps/desktop/src/main/db/test-support/importRows/importRows.ts`, the harness for
  these rows, in the manner of `ruleRows.ts`: literal invented rows (a **Bank
  profile**, an **Import**, two **Transactions**), `storeBankProfile`, `storeImport`
  and `storeTransaction`, which check nothing, and one reader per table that returns
  every row as stored, in creation order.
- `deleteAccount` needs no change: the foreign keys remove the account's
  **Imports** and **Transactions**.

**Read**: design log Q22; `migrations.test.ts`, which this ticket extends: its
`expectVersion4` and the version-4 expectations become version 5, and the version-3
test is the one to follow for a version-4 **Database** (`MIGRATIONS.slice(0, 4)`);
`deleteAccount.test.ts`, whose first test it extends; `ruleRows.ts` and
`accountRows.ts` in `apps/desktop/src/main/db/test-support/`.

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

- [x] A RED commit adds the unit tests and the row helper and fails on them; the
      RED checks pass.
- [x] Tests: the list of versions and names with version 5; a new **Database** at
      version 5 with the three tables, their columns, foreign keys and the index,
      all empty.
- [x] Tests: a version-4 **Database** keeps its accounts, corrections, categories,
      rules and settings; the older versions reach 5.
- [x] Tests: two profiles with one **Header row** fail, and so does an import or a
      **Transaction** on an unknown account; a deleted import leaves its
      **Transactions** without an import.
- [x] `deleteAccount` removes the account's imports and **Transactions** and leaves
      another account's.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify:full` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 70, 71, 72, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- Nothing is left out. **Migration** 5 keeps the two column comments of Q22's
  SQL, since the ticket asks for exactly that SQL.
