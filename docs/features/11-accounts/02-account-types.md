---
status: in-progress
---
# Account types

## Parent PRD

`prd.md`

## What to build

The five **Account types** in the domain, verbatim from store.js `TYPES`
(plan Phase 2; PRD "Account types", Implementation Decisions "Domain";
design log Q6, Q7).

- `packages/domain/src/accounts/` exists as a new category folder, and
  `docs/conventions.md`'s Folder structure lists `accounts/` among the
  domain folders (`money/ import/ rules/ projection/ saving/
  test-support/`).
- `packages/domain/src/accounts/accountTypes/accountTypes.ts` (with its
  test): `ACCOUNT_TYPES = ['income', 'spending', 'savings', 'card',
  'mortgage'] as const`, `AccountType` derived from it,
  `isAccountType(value: unknown): value is AccountType`, and per type its
  label, **Goal kind** and **Projection rule**:

  | type | label | Goal kind | Projection rule |
  | --- | --- | --- | --- |
  | income | Income | grow | Recurring items only |
  | spending | Spending | grow | Recurring items + typical variable spending |
  | savings | Savings | grow | Recurring items only |
  | card | Credit card | cap | Resets to 0 on settlement day |
  | mortgage | Mortgage | reduce | Recurring transfers + Sondertilgung |

- No colour: the type's colour is the **Token** `theme.color.account[type]`.

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them.
- [ ] Tests: the order of `ACCOUNT_TYPES`; each type's label, **Goal kind**
      and **Projection rule** exactly; `isAccountType` for each type and
      for other strings, `undefined` and non-strings.
- [ ] `docs/conventions.md`'s Folder structure lists `accounts/` among the
      domain folders.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `01-cents-lint-rule.md` (every later ticket is written
  against the rule)

## User stories addressed

- User stories 7, 8, 9 (the domain), 65, 67
