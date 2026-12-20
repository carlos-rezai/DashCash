---
status: done
---
# AccountList on the Accounts page

## Parent PRD

`prd.md`

## What to build

The thinnest path from the **Database** to the screen: the stored accounts
on the Accounts page (plan Phase 11; PRD "AccountList and the Accounts
Page", Implementation Decisions "AccountList and AccountsPage" and
"Renderer data"; design log Q21, Q22; Implementation Results D2, which
supersedes Q22's failed read).

- `renderer/features/accounts/AccountList/` with `AccountList.tsx`,
  `AccountList.styles.ts` and `AccountList.stories.tsx` (titled
  `Features/AccountList`, P2), prop `onOpenAccount(id)` (SPEC §3), 1:1 with
  `AccountList.dc.html`: a grid `repeat(auto-fill, minmax(300px, 1fr))`
  with `--space-6` gaps, one AccountCard per account in creation order,
  then the dashed *New account* tile (min-height 330 px, neutral-400 dashed
  border, `plus` 22, "New account" in the heading font 18 px 600, "Income,
  spending, savings, credit card or mortgage" 12 px faint, 10 px gaps;
  hover: accent border, ink, `--sb-hover` fill; its focus ring).
- `status` `loading` renders nothing. `failed` renders the read error
  instead of the grid: the existing Snackbar, inline in the page flow,
  `tone="error"`, title "Couldn't load your accounts", no message, no
  action and no `onClose` (so no close button), and neither cards nor the
  *New account* tile, so nobody creates an account while the existing ones
  cannot be read. The prototype has no error state for accounts: this goes
  beyond it, with the existing error tone and component (Implementation
  Results D2). `ready` with no accounts renders the tile alone. The tile
  opens nothing yet (`16-create-from-list.md`); a card's *Edit* opens
  nothing yet (`21-edit-from-list.md`).
- 300 px and 330 px become **Theme** tokens with exactly those values;
  every other value an existing token.
- `features/accounts/index.ts` also exports AccountList.
- `pages/AccountsPage/`: renders AccountList under its title and subtitle
  with an `onOpenAccount` that does nothing; it still takes no props
  (Q21).
- `App/App/`: mounts `AccountsProvider` around the shell inside
  `TodayProvider`.

Every accounts **Story** installs its data with `installFakeAccounts` and
renders inside an `AccountsProvider` and a `TodayProvider` fixed at 26 Oct
2026 (P3). The App **Stories** answer `accounts:list` through
`installFakeAccounts` with `options.handlers` for the other **Channels**.

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [x] A RED commit adds the **Stories** (AccountList, AccountsPage, App)
      and fails on them.
- [x] AccountList **Stories**: loading (nothing rendered); a failed read
      (the error Snackbar with its title, `role="alert"` and no close
      button; no card and no tile), distinct from empty; empty (the tile
      alone); the five sample accounts in order with the tile last; the
      grid's column minimum and gaps (with `setViewport`); the tile's hover
      rule and focus ring; a card's open reporting `onOpenAccount` with its
      id.
- [x] AccountsPage **Story**: the title, the subtitle, then the list.
- [x] App **Stories**: the Accounts page shows the cards; every existing
      App **Story** still passes.
- [x] The 300 px and 330 px **Tokens** hold exactly those values.
- [x] The **Accessibility check** passes.
- [x] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [x] `npm run verify:full` is green.

## Blocked by

- Blocked by `09-account-card-rows.md`

## User stories addressed

- User stories 40, 41, 42, 43, 44, 65, 67

## Notes

- Left out: `font-size` on the New account tile (`theme.fontSize.md`). Every
  child of the tile sets its own size (heading 18 px, line 12 px, `Icon`
  fixed at 22 px) and the button has no text of its own, so the rule changes
  nothing in any state the app can reach; no **Story** can fail without it.
  The tile takes `font: inherit` as the prototype's button does, so both
  spans inherit the body's line-height 1.55.
- For the human to confirm or amend the ticket's token sentence ("exactly
  two new tokens, 300 px and 330 px; every other value an existing token"):
  two more **Tokens** were added.
  - `fontSize.accountListTileHeading` (18 px): no `fontSize` token holds
    18 px, so a new token is the only way to build the heading 1:1; the
    ticket contradicts itself here.
  - `space.accountListTileGap` (10 px): twelve `space` tokens already hold
    10 px (for example `navItemGap`, `switchGap`, `stepperGap`,
    `accordionGap`), so the literal reading is possible, but borrowing
    another component's gap breaks the theme's per-component naming.
  - Confirmed by the human: both tokens stay, as prototype values.
