---
status: done
---
# Corrections of an import

## Parent PRD

`prd.md`

## What to build

A balance the user corrected stays right when a later file brings the rows that
explain it (plan Phase 45; PRD Implementation Decisions "Domain: planning an import";
design log Q20, Q21). First used by `67-commit-keeps-a-corrected-balance.md`.

`packages/domain/src/import/computeImportCorrections/computeImportCorrections.ts`,
with its test:

```ts
export function computeImportCorrections(
  account: AnchoredAccount,
  corrections: readonly DatedCents[],
  newRows: readonly DatedCents[],
): DatedCents[];
```

- It looks at the **New rows** dated after the **Anchor day** and not after a
  **Balance correction**. Each belongs to the day of the first correction that is not
  before it; rows of the correction's own day belong to it.
- For each such day it gives one correction of the opposite of what those rows do to
  the balance: the opposite of their sum, and for a mortgage their sum as it is, since
  a mortgage subtracts its **Transactions**.
- A sum of 0 gives none, so nothing of 0 is ever stored and never -0. The result is in
  the order of the days, one a day also when a day has two corrections.
- The corrections may come in any order.

**Read**: design log Q20 with its example; `balanceToday.ts` in
`packages/domain/src/accounts/balanceToday/` for the types; follow
`balanceToday.test.ts` beside it.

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
- [x] Tests: the example of design log Q20; two corrections with rows before each;
      rows on a correction's own day; rows up to the **Anchor day** and after the last
      correction, none for them.
- [x] Tests: two corrections on one day, one result; corrections given out of order;
      a sum of 0; a mortgage; no corrections; no rows.
- [x] Test, for each case above: `computeBalanceToday` with the rows and the new
      corrections gives the balance before the import plus the rows after the last
      correction.
- [x] The **Mutation score** of the domain files this ticket changes, from a run with
      `--mutate` on them alone (design log, correction C19), is at or above the **Break
      threshold**. The full run stays with the feature PR and the **Daily**.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `18-balance-today-with-transactions.md`

## User stories addressed

- User stories 67, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- A **Balance correction** on or before the **Anchor day** never receives a row. The
  RED step derived this from the rule: only rows after the Anchor day count, so each of
  them is later than such a correction, which is therefore never the first one that is
  not before the row. The code needs no check of its own for it.
- The corrected days are made unique and sorted on a copy, so two corrections on one
  day give one result and neither argument is changed.
- A day whose rows sum to 0 is dropped before the sign is applied, so there is no -0.
- Not wired up: `67-commit-keeps-a-corrected-balance.md` is the first caller.
  `balanceToday.ts` is unchanged and only its types are reused.
- Seen failing on the final code, each change restored afterwards: the correction's own
  day left out, the Anchor day counted, the mortgage treated like the others, a
  correction of 0 kept, a day listed twice, the days left unsorted, and the wrong sign
  together with an invented correction for a sum of 0.
- Mutation run over `computeImportCorrections.ts` alone: 36 mutants, all killed.
