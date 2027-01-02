---
status: done
---
# The import plan: months

## Parent PRD

`prd.md`

## What to build

The plan sums this month and the last, the new rows included (plan Phase 23; PRD
Implementation Decisions "Main process"; design log Q17). With it the plan holds
every value of an `ImportPreview`.

`apps/desktop/src/main/db/planImport/planImport.ts`: `ImportPlan` gains

```ts
months: { current: MonthTotals; previous: MonthTotals };
```

from `sumMonths` over the account's stored **Transactions** and the **New rows**
together, for the `today` of the request. A month of 0 means that nothing was booked
in it.

**Read**: `planImport.ts` and `planImport.test.ts`, which this ticket extends and
follows; `sumMonths.ts` in `packages/domain/src/import/`.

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
- [x] Tests: stored rows and new ones in both months, spending and income; a
      skipped **Duplicate** counted once and a **Kept duplicate** twice (correction C6 of
      the design log, "Corrections by the human"); another account's **Transactions**
      left out; an account without any, the new rows alone; another `today` choosing
      other months.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `21-two-months.md`
- Blocked by `26-balance-check-in-the-plan.md`

## User stories addressed

- User stories 41, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- Nothing was left out.
- The stored **Transactions** and the **New rows** are joined once, and the **Balance
  check** and the months read that one list. The tests decide what it holds, not that
  it is shared.
- The months keep the bank's signs for a mortgage too, so a payment to it is income;
  the tests decide it. Only the **Balance check**'s stated balance drops the sign.
- Seen failing before the change: the nine new tests and the extended first one. The
  `skippedCount` values beside `months` held before; each is part of an assertion
  that failed.
