---
status: done
---
# An account edit with transactions

## Parent PRD

`prd.md`

## What to build

The balance the user enters holds, also when the edit turns the account into a
mortgage or back (plan Phase 41; PRD Implementation Decisions "Main process"; design
log Q21).

`apps/desktop/src/main/db/updateAccount/updateAccount.ts`: in its one database
transaction it stores the name, the type, the **Goal** and the **Settlement account**
first, and only then reads the **Balance today** from which it works out the
**Balance correction**. A mortgage subtracts its **Transactions**, so the balance
changes with the type. The id is still checked before anything is written, and every
refusal leaves everything as it was.

**Read**: `updateAccount.ts`; `updateAccount.test.ts`, which this ticket extends and
follows; `importRows.ts` in `apps/desktop/src/main/db/test-support/`.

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

An assertion that already passes on the old code is no part of the RED commit; the
two edits that change the type are what fails.

## Acceptance criteria

- [x] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [x] Tests: an account with **Transactions** after its **Anchor day** edited to a
      mortgage, and a mortgage edited to a spending account, each read by
      `listAccounts` with the balance entered; the same with the shown balance left
      unchanged in the form.
- [x] Tests: a refused **Settlement account** together with a new type leaves type,
      corrections and **Transactions** as they were.
- [x] The existing tests are unchanged and green; under the same type an unchanged
      balance still adds no correction.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify:full` is green.

## Blocked by

- Blocked by `57-account-list-counts-transactions.md`

## User stories addressed

- User stories 67, 68, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- Two tests came with the build, not with the RED commit, since they pass on the
  old code: the refused **Settlement account** together with a new type, and an
  account with **Transactions** that keeps its type and the balance shown.
- Seen failing, each by a temporary change to the built code, restored
  afterwards:
  - The four RED tests: with the **Balance today** read before the UPDATE their
    balances fail; with the correction dated another day their corrections fail.
  - The refusal test: without the database transaction and with the
    **Settlement account** stored after the correction, the new type and an extra
    correction remain; with the account's **Transactions** changed outside the
    transaction, they differ; with no **Settlement account** stored, nothing
    throws.
  - The same-type test: with the correction always inserted, one of 0 is stored.
