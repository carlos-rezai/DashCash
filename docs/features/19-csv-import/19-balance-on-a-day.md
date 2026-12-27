---
status: done
---
# The balance on a day

## Parent PRD

`prd.md`

## What to build

What DashCash calculates for the day of a bank's **Stated balance** (plan Phase 16;
PRD Implementation Decisions "Domain: planning an import"; design log Q19, Q21).
First used by `26-balance-check-in-the-plan.md`.

`packages/domain/src/accounts/computeBalanceOn/computeBalanceOn.ts`, with its test:

```ts
export function computeBalanceOn(
  day: string,
  account: AnchoredAccount,
  corrections: readonly DatedCents[],
  transactions: readonly DatedCents[],
): Cents;
```

By the two formulas of design log Q19:

- on or after the **Anchor day**: the **Anchor**, plus the corrections up to the
  day, plus the **Transactions** after the **Anchor day** and up to the day;
- before the **Anchor day**: the **Anchor**, less the **Transactions** after the day
  and up to the **Anchor day**; corrections do not count.

For a mortgage the sign of the **Transactions** turns round in both. "Up to" always
includes the day itself.

**Read**: `packages/domain/src/accounts/balanceToday/balanceToday.ts` for the types
and for what the two functions can share; follow `balanceToday.test.ts` beside it.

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
- [x] Tests, forwards: the **Anchor day** itself and a later day; **Transactions** on
      the **Anchor day**, on the day and just after it; a correction on the day and
      one after it.
- [x] Tests, backwards: a day before the **Anchor day**; **Transactions** on the day,
      just after it and on the **Anchor day**; corrections left out.
- [x] Tests: a mortgage in both directions; on **Today**, with nothing dated later,
      the same as `computeBalanceToday`.
- [x] The **Mutation score** stays at or above the **Break threshold**.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `18-balance-today-with-transactions.md`

## User stories addressed

- User stories 28, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- The two functions share `computeBalanceToday` itself, so no helper is added and
  `balanceToday.ts` stays as it is. From the **Anchor day** on,
  `computeBalanceOn` passes it the corrections and **Transactions** dated up to
  the day. Before the **Anchor day**, it passes it an **Anchor** of 0 on the day
  and the **Transactions** up to the **Anchor day**, and takes the result back
  from the **Anchor**. The mortgage's turned sign and "after a day" so stay in one
  place. The tests decide the results, not this form.
- Days are compared as text, as in `computeBalanceToday`: all are `YYYY-MM-DD`.
  The tests around the day and the **Anchor day** decide the result.
- `computeBalanceOn` does not check that `day` is a calendar day: the ticket names
  no check. No test decides this.
