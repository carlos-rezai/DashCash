---
status: done
---
# The import plan: balance check

## Parent PRD

`prd.md`

## What to build

The plan compares what the bank states with what DashCash calculates (plan Phase 22;
PRD Implementation Decisions "Main process"; design log Q18, Q19, Q21). Corrections C5
and C6 (design log, "Corrections by the human", E3 and E7) win over the PRD and the
plan: Renault Bank's "Saldo nach Buchung" feeds the check, and a **Kept duplicate**
counts as the new row it is.

`apps/desktop/src/main/db/planImport/planImport.ts`: `ImportPlan` gains

```ts
balanceCheck: { day: string; stated: Cents; calculated: Cents } | null;
```

- Correction C17, which replaces ticket 20's rule: `findStatedBalance` takes the row
  with the latest day, wherever it stands. Among several rows of that day, in file
  order, their balances decide: read downwards or upwards, each balance is the one
  before it plus the row's amount, and the last row in the direction that fits is the
  newest. `null` when neither direction or both fit, or a balance among them cannot be
  read. This ticket changes
  `packages/domain/src/import/findStatedBalance/findStatedBalance.ts` and its test.
- `findStatedBalance` over all readable rows gives the day and the **Stated
  balance**; `null` when the file states none that can be read.
- `calculated` is `computeBalanceOn` for that day, with the account's **Anchor**,
  **Anchor day**, type and **Balance corrections**, those the **Import** will add
  (`computeImportCorrections`) included, and with its stored **Transactions** and
  the **New rows** together.
- For a mortgage `stated` is the bank's number without its sign.
- Both numbers are carried also when they agree: the page decides what to show.
- A stored correction or **Anchor day** that is malformed throws.

**Read**: `planImport.ts` and `planImport.test.ts`, which this ticket extends and
follows; `findStatedBalance.ts` in `packages/domain/src/import/` and
`computeBalanceOn.ts` in `packages/domain/src/accounts/`; `accountRows.ts` in
`apps/desktop/src/main/db/test-support/`.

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
- [x] Tests: a file that agrees and one that differs, each with both numbers and
      the day; the **New rows** counted; an overlapping file with its **Duplicates**
      not counted twice, and the same with one of them kept, counted again.
- [x] Test: an invented Renault Bank file, by its **Header row** alone and no mapping
      in the request, is checked against the "Saldo nach Buchung" of its newest row.
- [x] Tests, C17, in `findStatedBalance.test.ts`: the latest day first, last and in the
      middle of the file; a file of one day, and several rows of the latest day, each
      in both directions; `null` when no direction fits, when both do and when a
      balance of that day cannot be read. Of ticket 20's tests only those that pin its
      first-or-last rule change.
- [x] Test, C17, through the plan: a Renault Bank file of one day, oldest booking first,
      with 1.000,00 € after the first and −50,00 € as the second, states 950,00 €.
- [x] The **Mutation score** of the domain files this ticket changes, from a run with
      `--mutate` on them alone (correction C19), is at or above the **Break threshold**.
- [x] Tests: a correction up to the day counted and a later one not; a mortgage whose
      bank states a negative balance; no balance column, as in a Postbank and a
      Sparkasse file, `null`, a "Kontostand" line below the table included.
- [x] Test, left open by ticket 25: the plan's `rows` still hold the **Duplicates**.
- [x] Tests: a malformed stored correction and a malformed **Anchor day** each throw.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `19-balance-on-a-day.md`
- Blocked by `20-stated-balance.md`
- Blocked by `25-duplicates-in-the-plan.md`

## User stories addressed

- User stories 28, 30, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- "A stored correction or **Anchor day** that is malformed throws" has no condition,
  so the account and its corrections are read before the file: they throw also when
  the file states no balance, or is no CSV. No test decides that.
- The whole account is checked (type, **Anchor**, **Anchor day**), as the sum needs
  all three; the tests decide each.
- Only the account's own corrections are read, so a malformed one of another account
  does not throw here. No test decides the latter.
- The rows of the latest day are chained in file order with the rows of earlier days
  between them left out; the tests decide it. One row of that day needs no chain;
  the tests decide it.
- Limit of C17's chain, which assumes that the amount raises the stated balance: a
  mortgage whose bank states the Restschuld without a sign while a payment has a plus.
  Several payments of the latest day then fit no direction, so there is no **Balance
  check**, unless all their amounts are equal: then the other direction fits and the
  oldest of them is taken for the newest. No test decides it.
- Review fix, from the review of the feature pull request 46: the plan left out the
  **Balance corrections** the commit adds (ticket 67), so it could warn about a
  balance that was right after the **Import**. `planImportWithCorrections` now
  gives the plan and those corrections, the plan's `calculated` counts them and
  `commitImport` stores the same ones. `ImportPlan` keeps its shape. The test, for
  an account and a mortgage, is in `commitImport.test.ts`; the build wrote it and
  the fix. It departs from design log Q19 (D3).
- Test fix 7a4f44d: one figure in `planImport.test.ts` and two in
  `previewImport.test.ts` pinned a `calculated` without the added corrections.
  Made under the human's standing approval for test fixes that keep a check
  equally strict or stricter: each stays an exact pin.
