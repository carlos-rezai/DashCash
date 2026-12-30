---
status: in-progress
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

- [ ] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [ ] Test: the example of design log Q20 through `createAccount`, `updateAccount` and
      `commitImport`; `listAccounts` still reads 1.500,00 €.
- [ ] Tests: rows after the correction move the balance by their sum; an account
      without a correction gets none; a mortgage keeps its corrected **Restschuld**.
- [ ] Test: no correction after a refusal.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `57-account-list-counts-transactions.md`
- Blocked by `58-account-edit-with-transactions.md`
- Blocked by `62-import-corrections.md`
- Blocked by `66-commit-saves-the-bank-profile.md`

## User stories addressed

- User stories 67, 77, 78

## Notes

The build lists here what it left out or decided, and why.
