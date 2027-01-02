---
status: done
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

- [x] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [x] Tests: both signs mixed; only income, 0; only spending; no rows, 0; the
      amounts listed in store.js's `importSample` give the prototype's `spendTotal`,
      −557,83 €.
- [x] The **Mutation score** stays at or above the **Break threshold**.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 27, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- Nothing from What to build is left out.
- `sumSpending` adds `Math.min(row.cents, 0)` to a start value of 0, as the
  prototype's `spendTotal` does. Starting at 0 rather than at the first amount
  is what keeps the result from being -0.
- Assertions seen failing: the build broke the function three times for a
  moment. Without the income filter, mixed signs and only income failed; with
  a start value of -0, no rows and the -0 amount failed; with nothing added,
  mixed signs, only spending and the `importSample` amounts failed.
- `npm run verify` first went red on the browser setup of
  `answerPrototypeRequests.test.ts`, outside this ticket. Commit 7f0990f, which
  the user approved, raised that timeout.
- **Mutation score** 87.45 against a **Break threshold** of 83;
  `sumSpending.ts` 100, no surviving mutant.
