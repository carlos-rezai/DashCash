---
status: done
---
# An import keeps a corrected balance

## Parent PRD

`prd.md`

## What to build

A balance the user typed in stays right after an **Import** that explains it (plan
Phase 49; PRD Implementation Decisions "Main process"; design log Q20, Q21).

`apps/desktop/src/main/db/commitImport/commitImport.ts`, in the same database
transaction as the rows: it stores what `computeImportCorrections` gives for the
account, its stored **Balance corrections** and the **New rows**, each as a
correction like those of `updateAccount`. Without a correction nothing is added.

**Read**: `commitImport.ts` and `commitImport.test.ts`, which this ticket extends and
follows; `computeImportCorrections.ts` in `packages/domain/src/import/`;
`updateAccount.ts` for how a correction is stored; `accountRows.ts` in
`apps/desktop/src/main/db/test-support/`; design log Q20 with its example.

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

An assertion that already passes on the old code, such as "none without a
correction", is seen failing by a temporary change instead and named in the report.

## Acceptance criteria

- [x] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [x] Test: the example of design log Q20 through `createAccount`, `updateAccount` and
      `commitImport`; `listAccounts` still reads 1.500,00 €.
- [x] Tests: rows after the correction move the balance by their sum; an account
      without a correction gets none; a mortgage keeps its corrected **Restschuld**.
- [x] Test: no correction after a refusal.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `57-account-list-counts-transactions.md`
- Blocked by `58-account-edit-with-transactions.md`
- Blocked by `62-import-corrections.md`
- Blocked by `66-commit-saves-the-bank-profile.md`

## User stories addressed

- User stories 67, 77, 78

## Notes

- `commitImport` stores the corrections that `planImportWithCorrections`
  (`planImport.ts`) gives beside the plan, the same ones the plan's **Balance
  check** counts (review fix of ticket 26). `ImportPlan` does not return them and
  keeps its shape.
- The tests pin the added corrections by account, day and cents, in creation
  order: after the stored ones, in the order `computeImportCorrections` gives.
- Two tests already passed on the old code; the RED step saw each fail through
  temporary changes.
  - "An account without a correction gets none, and its balance moves by every
    row": the corrections assertion failed when every account's corrections were
    read, the balance assertion when the **Anchor** was changed instead.
  - "No correction when a row is unreadable": the corrections assertion failed
    when the refusal came after the writes without a rollback, the throw
    assertion when the refusal was removed.
- The last assertion of the test with the unwritable correction failed without the
  database transaction, and the second assertions of the first three RED tests
  failed when the correction was dated on the request's **Today**.
- The build wrote no test. No mutation run: `stryker.config.js` covers none of the
  changed files.
