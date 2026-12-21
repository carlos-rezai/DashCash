---
status: in-progress
---
# Euro input format

## Parent PRD

`prd.md`

## What to build

store.js `inputEur` in the domain (plan Phase 16; PRD "Euro input",
Implementation Decisions "Domain"; design log Q9).

`packages/domain/src/money/formatCentsForInput/formatCentsForInput.ts`
(with its test): `formatCentsForInput(cents: Cents): string`, German
grouping and two decimals, a hyphen-minus for negatives, no `€`, no sign
for 0.

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them.
- [ ] Tests: `1.529,60`; `90.000,00`; `-86,40`; `0,00`; `0,05`; `-0,05`; a
      value above a million; each round-trips through `parseEuros`.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `11-parse-euros.md` (the round trip)

## User stories addressed

- User stories 18, 65, 67
