---
status: done
---
# Two months

## Parent PRD

`prd.md`

## What to build

Spending and income of this month and the last, for the Summary step (plan Phase 18;
PRD Implementation Decisions "Domain: planning an import"; design log Q17). First
used by `27-months-in-the-plan.md`.

`packages/domain/src/import/sumMonths/sumMonths.ts`, with its test:

```ts
export type MonthTotals = { spending: Cents; income: Cents };
export function sumMonths(
  rows: readonly { day: string; cents: Cents }[],
  today: string,
): { current: MonthTotals; previous: MonthTotals };
```

- `current` is the calendar month of `today` ('YYYY-MM-DD'), whole, also its days
  after `today`; `previous` the month before it.
- `spending` is the sum of the amounts below 0 as a positive number, `income` that
  of the others, by the bank's signs. An empty month has twice 0, never -0.
- The type lives here because the domain imports nothing; the **Contract** takes it
  over in `22-preview-request-guard.md`.

**Read**: design log Q17; follow `sumSpending.test.ts` (ticket 14) in
`packages/domain/src/import/sumSpending/`.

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
- [x] Tests: both months with both signs; the first and the last day of each month
      counted, the days just outside them not; the same month of another year not.
- [x] Tests: January with the December before it; an empty month; a month of only
      one sign; no rows.
- [x] The **Mutation score** stays at or above the **Break threshold**.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `14-total-spending.md`

## User stories addressed

- User stories 41, 77, 78

## Notes

Nothing was left out. The tests settle every result; how it is computed was open:

- `spending` comes from `sumSpending` (ticket 14), so what counts as spending is
  one rule. It is subtracted from 0, since negating a sum of 0 gives -0. The tests
  decide the result, not the reuse.
- A day's month is a count of months read from its digits, so January needs no
  case of its own and no `Date` brings in the machine's time zone. The tests
  decide which days count, not this way of finding them.
