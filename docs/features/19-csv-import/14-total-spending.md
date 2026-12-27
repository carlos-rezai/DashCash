---
status: in-progress
---
# Total spending

## Parent PRD

`prd.md`

## What to build

The Preview step's "Total spending" (plan Phase 12; PRD user story 27; design log
Q16, P2). First used by `25-duplicates-in-the-plan.md`.

`packages/domain/src/import/sumSpending/sumSpending.ts`, with its test:
`sumSpending(rows: readonly { cents: Cents }[]): Cents`, the sum of the amounts
below 0, itself at most 0. The result is never -0.

**Read**: `spendTotal` in `docs/design/prototype/ImportWizard.dc.html` (grep it) and
the `transactions` of `importSample` in `docs/design/prototype/lib/store.js` (grep
it); follow `packages/domain/src/accounts/balanceToday/balanceToday.test.ts`.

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

- [ ] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [ ] Tests: both signs mixed; only income, 0; only spending; no rows, 0; the
      amounts listed in store.js's `importSample` give the prototype's `spendTotal`,
      −557,83 €.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 27, 77, 78

## Notes

The build lists here what it left out or decided, and why.
