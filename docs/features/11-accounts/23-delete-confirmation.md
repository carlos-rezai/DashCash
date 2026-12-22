---
status: done
---
# AccountFormModal, delete confirmation

## Parent PRD

`prd.md`

## What to build

The edit form's *Delete* and its confirmation, 1:1 with
`AccountFormModal.dc.html` (plan Phase 21, the confirmation half; PRD
"AccountFormModal: delete", Implementation Decisions "AccountFormModal";
design log Q24, I1). The delete itself follows in `24-delete-account.md`.

- The edit form gains the danger *Delete* (`trash`) on the left of its
  actions; create shows none.
- *Delete* replaces the form with the confirmation, titled "Delete
  account": a danger box (danger border and tint, `alert` 18 in danger)
  "Delete **<name>**? Its imported history and recurring items are
  removed. This cannot be undone." with the name as typed in the form, in
  bold; the actions *Keep account* (secondary) and *Delete account*
  (danger, `trash`).
- *Keep account* brings back the form as it was, edits included.
- Opening, or a change of `accountId`, leaves the confirmation (store.js
  `load` sets `confirming: false`).
- Until `24-delete-account.md`, pressing *Delete account* sends nothing.
- Every value a **Theme** token, existing ones reused first.

The **Stories** extend `AccountFormModal.stories.tsx` as before (P3).

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [x] A RED commit adds the **Stories** and fails on them.
- [x] **Stories**: *Delete* only on edit, on the left of the actions; the
      confirmation with its title, the danger box and the typed name in
      bold; *Keep account* restoring the form with its edits; reopening
      showing the form, not the confirmation.
- [x] The **Accessibility check** passes.
- [x] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [x] `npm run verify:full` is green (the confirmation is reachable in the
      app through a card's *Edit*).

## Blocked by

- Blocked by `21-edit-from-list.md`

## User stories addressed

- User stories 57, 58, 59, 65, 67

## Notes

- Left out: three prototype rules that change nothing visible, so no
  **Story** can fail without them: `font-size: 14px` on the confirmation
  text and `color: var(--color-text)` on the danger box (the Modal's content
  already gives the size and the page the colour), and `display: flex` on
  the icon's wrapper.
- For the refactor: pressing *Delete* removes the focused button, so focus
  falls out of the dialog's content, as in the mouse-only prototype.
  Keyboard users should land on the confirmation, on its *Delete account*
  or *Keep account* button.
- For the human to confirm or amend the ticket's token sentence ("every value
  a **Theme** token, existing ones reused first"): one token was added,
  `space.accountFormAlertGap` (10 px), the gap between the alert icon and the
  warning. `space3` is 10.2 px, so the story's 10 px fails with it, and the
  twelve other `space` tokens holding 10 px belong to other components;
  borrowing one breaks the theme's per-component naming (as in
  `10-account-list.md`).
