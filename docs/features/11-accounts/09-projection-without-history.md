---
status: open
---
# Projection without history

## Parent PRD

`prd.md`

## What to build

What store.js `series` projects for an account without **Imported
history** or recurring items (plan Phase 9; PRD Implementation Decisions
"Domain"; design log Q18).

`packages/domain/src/projection/projectWithoutHistory/projectWithoutHistory.ts`
(with its test): `projectWithoutHistory(type: AccountType, balanceToday:
Cents, months: number): Cents[]` gives `months` values from **Today**,
each the **Balance today**, each 0 for a credit card.

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them.
- [ ] Tests: flat for income, spending, savings and mortgage; all 0 for a
      credit card with a negative balance; the count equals `months` (13,
      1, 0).
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `02-account-types.md` (`AccountType`)

## User stories addressed

- User stories 36 (the domain), 65, 67
