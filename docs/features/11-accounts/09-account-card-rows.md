---
status: in-progress
---
# AccountCard rows

## Parent PRD

`prd.md`

## What to build

AccountCard gains the Last import row of `AccountCard.dc.html`, and shows
an account without **Imported history** honestly (plan Phase 10; PRD
"AccountCard", Implementation Decisions "AccountCard", second ticket;
design log Q14, Q17, Q19; Implementation Results D1, which supersedes Q18
and A7).

- The Last import row, in the card's fact list under the Goal row: "Last
  import" muted, "No import yet" in accent-600, the prototype's own wording
  for an account with no import (store.js `importAge` without
  `lastImport`).
- No Sparkline, no month labels under it, and no Streak or "Paid off" row:
  every account in this feature has no **Imported history**, so there is
  nothing true to draw or count. They arrive with their features (the
  projection, 19; the streak, 21), designed against real history.
- The app shows no invented value: store.js's sample values (the five
  sample accounts, a flat projection, "0 months in a row", "n/a", the
  `payment || 95500` default) appear only in **Stories** and the fake
  accounts helper, never in app code.
- Every value a **Theme** token, existing ones reused first.

The **Stories** extend `AccountCard.stories.tsx` the same way as
`08-account-card.md` (P3).

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them.
- [ ] **Stories**: the Last import row with "No import yet" in accent-600,
      below the Goal row; for a savings account, a credit card and a
      mortgage, no Sparkline, no month labels and no Streak or "Paid off"
      row are rendered.
- [ ] No app code under `apps/` holds a store.js sample value; they appear
      only in **Stories** and `renderer/test-support/fakeAccounts/`.
- [ ] The **Accessibility check** passes.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `08-account-card.md`

## User stories addressed

- User stories 37 (Goal and Last import only), 65, 67. User stories 35
  and 36, and the Streak / "Paid off" part of 37, move to the projection
  and streak features (D1).
