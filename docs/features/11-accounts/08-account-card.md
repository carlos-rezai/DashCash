---
status: done
---
# AccountCard

## Parent PRD

`prd.md`

## What to build

The first half of AccountCard, 1:1 with `AccountCard.dc.html` (plan Phase
8; PRD "AccountCard", Implementation Decisions "AccountCard", first
ticket; design log Q13–Q16, Q19, Q20). The Last import row
follows in `09-account-card-rows.md`; the Sparkline, its month labels and
Streak / Paid off are not built in this feature (Implementation Results
D1).

`renderer/features/accounts/AccountCard/` with `AccountCard.tsx`,
`AccountCard.styles.ts` and `AccountCard.stories.tsx` (titled
`Features/AccountCard`, P2):

- Props (SPEC §3): `accountId`, `onOpen(id)`, `onEdit(id)`. It reads its
  account from `useAccounts()` by `accountId` and renders nothing for an
  unknown id (store.js `if (!a) return {}`).
- A Card with padding `lg`, the type's label (`accountTypes`) as kicker and
  the name as title.
- "Balance today" or, for a mortgage, "Restschuld today" (12 px, muted)
  over the Amount `xl` of the **Balance today**, tone `auto`, for a
  mortgage `negative` (red though stored positive).
- The Goal row (13 px, muted label, a divider above) with `describeGoal`.
- *Open details* as a real button with the prototype's look (accent-600
  text, `arrowRight` 14, no frame); *Edit* the secondary sm Button with
  `pencil`.
- A pointer click on the frame calls `onOpen(id)`; *Open details* calls
  `onOpen(id)`; *Edit* calls `onEdit(id)` and not `onOpen`. The frame takes
  no `role` and no `tabIndex` (Q16).
- The frame's `--sb-hover` tint stays only if a **Story** can fail without
  it, in a state the app can reach (wide, narrow, short); otherwise it is
  left out and listed in this ticket's Notes (Q15).
- Every value a **Theme** token, existing ones reused first.

Every **Story** installs `SAMPLE_ACCOUNTS` with `installFakeAccounts` and
renders inside an `AccountsProvider` and a `TodayProvider` fixed at 26 Oct
2026, composed in this story file (P3). Hover is read from the `:hover`
rule (`readHoveredStyle`), focus driven with `userEvent.tab()`, resting
colours read inside a `pointer-events: none` container.

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [x] A RED commit adds the **Stories** and fails on them.
- [x] **Stories**: a positive account (green amount); a credit card (red,
      "Stay under"); a mortgage ("Restschuld today", red though positive,
      "Reduce by"); no goal ("No goal"); an amount of 0 in ink; an unknown
      id rendering nothing.
- [x] A click on the card and on *Open details* reports `onOpen` with the
      id; *Edit* reports `onEdit` and not `onOpen`; *Open details* and
      *Edit* are reached with `userEvent.tab()` and pressed by keyboard;
      the Buttons' hover and focus are their own.
- [x] The frame carries no `role` and no `tabIndex`; the **Accessibility
      check** passes.
- [x] The hover tint has a **Story** that fails without it, or this
      ticket's Notes list it as left out.
- [x] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `06-accounts-provider.md`
- Blocked by `07-goal-sentence.md`

## User stories addressed

- User stories 19, 20, 32, 33, 34, 37 (the Goal row), 38, 39, 65, 67

## Notes

- Left out (Q15): the frame's `--sb-hover` tint. The Card's fill is opaque
  and covers the frame edge to edge, under its translucent border too, so
  the tint is never seen, wide, narrow or short; no **Story** can fail
  without it.
- Left out: the Rows column gap (4 px) and Rows' `display: flex` and
  `flex-direction: column`. `Rows` has one child, the Goal row, a block-level
  flex container that fills the width either way, so these three rules change
  nothing in any state the app can reach; no **Story** can fail without them.
  All three come back with the Last import row in `09-account-card-rows.md`.
- Left out: the 8 px gap on `Row` and on `Actions`. The content is about
  337 px wide at the story's 380 px and about 257 px at the grid's 300 px
  minimum, so a label and its value, or Open details and Edit, never meet;
  `justify-content: space-between` alone gives the visible result and no
  **Story** can fail without the gap.
- Left out: `height: 100%` on the frame. Every **Story** renders the card in
  a cell with no height, and in the AccountList grid the frame is a stretched
  grid item whose Card already fills it with its own `height: 100%`; no
  **Story** can fail without it.
