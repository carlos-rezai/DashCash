---
status: in-progress
---
# Balance today and Balance correction

## Parent PRD

`prd.md`

## What to build

The money math of the **Anchor** and its **Balance corrections** (plan
Phase 3; PRD "Balance today and corrections", Implementation Decisions
"Domain"; design log Q11).

`packages/domain/src/accounts/balanceToday/balanceToday.ts` (with its
test):

- `computeBalanceToday(anchor: Cents, corrections: readonly Cents[]):
  Cents`: the **Anchor** plus every **Balance correction**.
- `computeBalanceCorrection(balanceToday: Cents, entered: Cents): Cents`:
  the entered balance minus the **Balance today**; 0 means no correction
  is stored.

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them.
- [ ] `computeBalanceToday`: no corrections, several, negative values.
- [ ] `computeBalanceCorrection`: up, down, 0.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `02-account-types.md` (the `accounts/` folder)

## User stories addressed

- User stories 10, 11, 12, 13 (the domain), 65, 67
