---
status: open
---
# AccountCard rows

## Parent PRD

`prd.md`

## What to build

AccountCard gains the rest of `AccountCard.dc.html`, with the values of an
account without **Imported history** (plan Phase 10; PRD "AccountCard",
Implementation Decisions "AccountCard", second ticket; design log Q14,
Q17–Q19, A7).

- `renderer/utils/formatShortMonth/formatShortMonth.ts` (with its unit
  test), exported from `utils/index.ts`: `formatShortMonth(day: Date):
  string`, store.js's English short month, sharing its month list with
  `formatDay`.
- The Sparkline (height 40, the type's colour token
  `theme.color.account[type]`): past = the **Balance today** alone, future
  = `projectWithoutHistory(type, balanceToday, 13)`.
- Below it the month labels (11 px, faint, −6 px top margin): the short
  month of **Today** 12 months back, "Today", and 12 months ahead, "Oct ·
  Today · Oct" on 26 Oct 2026.
- The Last import row: "No import yet" in accent-600.
- The Streak row: "0 months in a row" or, for a mortgage, "Paid off" "n/a"
  in the milestone colour; figures tabular.
- Every value a **Theme** token, existing ones reused first.

The **Stories** extend `AccountCard.stories.tsx` the same way as
`08-account-card.md` (P3).

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [ ] A RED commit adds the `formatShortMonth` unit test and the
      **Stories**, and fails on them.
- [ ] `formatShortMonth`: every month's short name from store.js, shared
      with `formatDay`.
- [ ] **Stories**: a flat line in the type's colour for a savings account;
      a credit card's line falling to 0; the month labels under the line;
      "No import yet" in accent-600; "0 months in a row"; a mortgage's
      "Paid off" "n/a" in the milestone colour.
- [ ] The **Accessibility check** passes.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `08-account-card.md`
- Blocked by `09-projection-without-history.md`

## User stories addressed

- User stories 35, 36, 37, 65, 67
