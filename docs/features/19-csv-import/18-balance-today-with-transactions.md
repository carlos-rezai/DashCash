---
status: done
---
# Balance today with transactions

## Parent PRD

`prd.md`

## What to build

The **Balance today** can count **Transactions** (plan Phase 15; PRD Implementation
Decisions "Domain: planning an import"; design log Q19–Q21). `listAccounts` passes
none until `57-account-list-counts-transactions.md`; none can be stored before
`64-commit-stores-the-rows.md`, so the app shows what it did.

In `packages/domain/src/accounts/balanceToday/balanceToday.ts`:

```ts
// An amount on a day: a Transaction or a Balance correction.
export type DatedCents = { day: string; cents: Cents };
// What an Account was created with.
export type AnchoredAccount = {
  type: AccountType; anchor: Cents; anchorDay: string;
};
export function computeBalanceToday(
  account: AnchoredAccount,
  corrections: readonly Cents[],
  transactions: readonly DatedCents[],
): Cents;
```

- It is the **Anchor** plus every **Balance correction** plus the **Transactions**
  after the **Anchor day**. One of the **Anchor day** itself is history: the
  **Anchor** holds at the end of its day.
- A mortgage subtracts its **Transactions**, never its corrections: its
  **Restschuld** is stored positive, and a payment comes with the bank's plus sign.
- `computeBalanceCorrection` stays as it is.
- `apps/desktop/src/main/db/listAccounts/listAccounts.ts`, its only caller, also
  reads `anchor_day` and passes no **Transactions**. An `anchor_day` that is no
  text makes the account malformed, as its other columns do.

**Read**: `balanceToday.test.ts`, which this ticket extends and whose calls get the
new form; `listAccounts.ts`; design log Q19 to Q21.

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
- [x] Tests: a **Transaction** before, on and just after the **Anchor day**;
      several together with corrections; each **Account type** but the mortgage
      adding them; a mortgage subtracting them and adding its corrections.
- [x] Tests: without **Transactions**, today's results for today's cases.
- [x] The **Mutation score** stays at or above the **Break threshold**.
- [x] `listAccounts`' tests are unchanged and green.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify:full` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 65, 66, 68, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- "`listAccounts`' tests are unchanged and green" is read as covering the
  existing cases. The RED step added one case to `listAccounts.test.ts`, an
  **Anchor day** that is no text, and left every existing case as it was.
- A **Transaction**'s day and the **Anchor day** are compared as text: both are
  `YYYY-MM-DD`, whose text order is the calendar order. The tests before, on and
  just after the **Anchor day** decide the result.
- `listAccounts` checks only that `anchor_day` is a text, not that the text is a
  calendar day: the ticket names no other check. No test decides this.
