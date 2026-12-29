---
status: in-progress
---
# The account list counts transactions

## Parent PRD

`prd.md`

## What to build

Every AccountCard's balance follows the stored **Transactions** (plan Phase 40; PRD
Implementation Decisions "Main process"; design log Q20, Q21).

`apps/desktop/src/main/db/listAccounts/listAccounts.ts` reads the **Transactions** of
each account and passes them to `computeBalanceToday`, which since ticket 18 counts
those after the **Anchor day** and subtracts them for a mortgage. A stored
**Transaction** whose day fails `isIsoDay` or whose **Cents** fail `isCents` throws,
as a malformed correction does. `listAccounts` stays the one place that works out a
stored account's **Balance today**.

**Read**: `listAccounts.ts`; `listAccounts.test.ts`, which this ticket extends and
follows; `importRows.ts` in `apps/desktop/src/main/db/test-support/`; how
`planImport.ts` checks a stored **Transaction**, so that the check is shared and not
written twice.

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
- [x] Tests: **Transactions** before, on and after the **Anchor day**, beside a
      correction; two accounts, each with only its own; a payment lowering a
      mortgage's **Restschuld**.
- [x] Tests: a stored **Transaction** with a malformed day, and one whose cents are
      no whole number, each throw.
- [x] The existing tests are unchanged and green: every other value and the order.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify:full` is green.

## Blocked by

- Blocked by `15-import-tables.md`
- Blocked by `18-balance-today-with-transactions.md`
- Blocked by `25-duplicates-in-the-plan.md`

## User stories addressed

- User stories 65, 66, 68, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- The shared check of a stored **Transaction** lives in
  `apps/desktop/src/main/db/readTransactions/readTransactions.ts`, moved out of
  `planImport.ts`. `planImport` and `listAccounts` both call it, so
  `listAccounts` also throws for a merchant or purpose that is no text, as
  `planImport` does. The build wrote both this module and its test.
- `listAccounts` reads each account's **Transactions** with one query per
  account, so that no account can meet another's.
