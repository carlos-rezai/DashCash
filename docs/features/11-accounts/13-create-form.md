---
status: done
---
# AccountFormModal, create form

## Parent PRD

`prd.md`

## What to build

AccountFormModal for a new account, the form and its states, 1:1 with
`AccountFormModal.dc.html` (plan Phase 14, the form half; PRD
"AccountFormModal: create", Implementation Decisions "AccountFormModal";
design log Q23–Q26, I1). Saving follows in `15-create-save.md`.

`renderer/features/accounts/AccountFormModal/` with
`AccountFormModal.tsx`, `AccountFormModal.styles.ts` and
`AccountFormModal.stories.tsx` (titled `Features/AccountFormModal`, P2):

- Props (SPEC §3): `open`, `accountId?` (`''` is absent, as undefined),
  `onClose`, `onDeleted?`. In this ticket only create (no `accountId`) is
  built.
- A Modal of width 500 titled "New account" with the subtitle "History is
  calculated backwards from the balance you enter."
- The two-column grid (`--space-4`): Name across both columns
  (placeholder "e.g. Sparkasse Giro"); Type (a Select of the five labels in
  `ACCOUNT_TYPES` order, Spending preselected, the type's **Projection
  rule** as hint); "Balance today" or, for a mortgage, "Restschuld today"
  (Input with `€` suffix, right aligned, numeric; hint "The anchor for
  history and projection."); the goal labelled by **Goal kind** ("Goal ·
  grow by per month", "Goal · stay under per month", "Goal · reduce by per
  month") with the hint "Met when card spending stays under this amount."
  for `cap`, else "Leave empty for no streak."; for a credit card "Settled
  from" (a Select of the income and spending accounts by name, in creation
  order, the first by default; empty when there is none; hint "Settled to
  0 on the 28th as a transfer.").
- Actions: *Cancel* (secondary) calls `onClose`; *Create account* (primary,
  `check`) is disabled while the trimmed name is empty or
  `parseEuros(balance)` is `null`; no error text. Until
  `15-create-save.md`, pressing it sends nothing.
- Opening (`open` turning true) resets the form: name `''`, Spending,
  balance `''`, goal `''`.
- The Type options carry no colours: the Select shows a colour only with
  `showSwatch`, which the prototype does not pass (Q25); see Notes.
- Every value a **Theme** token, existing ones reused first.

Every **Story** installs its data with `installFakeAccounts` and renders
inside an `AccountsProvider` and a `TodayProvider` fixed at 26 Oct 2026,
composed in this story file (P3).

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [x] A RED commit adds the **Stories** and fails on them.
- [x] **Stories**: the create defaults (title, subtitle, placeholder,
      Spending, the hints); a mortgage's labels ("Restschuld today", "Goal
      · reduce by per month"); a credit card's "Settled from" with its
      first option, its cap goal label and hint; a credit card with no
      account to settle from (an empty Select).
- [x] **Stories**: *Create account* disabled for a blank name and for an
      unparseable balance, enabled once both are valid; *Cancel* calling
      `onClose` and recording no request; reopening resetting the form.
- [x] The **Accessibility check** passes.
- [x] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `06-accounts-provider.md`
- Blocked by `11-parse-euros.md`

## User stories addressed

- User stories 7, 8, 45, 46, 47, 48, 49, 65, 67

## Notes

- The Type options' colours of `AccountFormModal.dc.html` are left out:
  the Select shows a colour only with `showSwatch`, which the prototype
  does not pass, so they change nothing visible (design log Q25;
  `CLAUDE.md`, Design).
- The actions row's `align-items: center` of `AccountFormModal.dc.html` is
  left out: both buttons are `md`, whose fixed `height` and `min-height` of
  `size.controlHeight` make them sit where the default `stretch` puts them,
  so it changes nothing visible (`CLAUDE.md`, Design).
