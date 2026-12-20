---
status: in-progress
---
# Goal sentence

## Parent PRD

`prd.md`

## What to build

store.js `goalText` in the domain (plan Phase 7; PRD "Goal sentence",
Implementation Decisions "Domain"; design log Q10).

`packages/domain/src/saving/describeGoal/describeGoal.ts` (with its test):
`describeGoal(type: AccountType, goal: Cents): string` is "No goal" for 0;
otherwise "Grow by …", "Stay under …" or "Reduce by …" by the type's
**Goal kind**, followed by " per month", the amount through `formatCents`.
A negative goal reads as entered.

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them.
- [ ] Tests: "Grow by 50,00 € per month" (income, spending, savings),
      "Stay under 150,00 € per month" (credit card), "Reduce by 955,00 €
      per month" (mortgage), "No goal" for 0 on every **Goal kind**, a
      negative goal, the no-break space of `formatCents`.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `02-account-types.md` (the **Goal kind** per type)

## User stories addressed

- User stories 19, 20 (the domain), 65, 67
