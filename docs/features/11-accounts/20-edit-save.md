---
status: in-progress
---
# AccountFormModal, save changes

## Parent PRD

`prd.md`

## What to build

*Save changes* stores the edits (plan Phase 18, the save half; PRD
"AccountFormModal: edit" and "Failures", Implementation Decisions
"Renderer data" and "AccountFormModal"; design log Q24, Q29, Q30, A2, A3,
I1; Implementation Results D3).

- `renderer/features/accounts/api/updateAccount/updateAccount.ts` (with
  its unit test against a stubbed **Bridge**): calls
  `window.dashcash.invoke('accounts:update', update)` and returns its
  promise.
- `useAccounts()` gains `updateAccount(update)`, with the same re-read,
  resolve and reject rules as `createAccount` (A2).
- AccountFormModal's save in edit builds the draft as create does (the
  trimmed name, the type, the parsed balance, the parsed goal or 0,
  `settledFrom` for a credit card only, `today` from `formatIsoDay`), adds
  the `id`, calls `updateAccount` and calls `onClose` on success. A
  rejected write keeps the form as entered and shows the error snackbar as
  create does, with key `accounts-update`, titled "Couldn't save the
  changes" (D3); a successful save calls `dismissKey('accounts-update')`,
  and every other snackbar stays (D4); a second press
  while pending does nothing, and nothing on screen changes (A3).

The **Stories** extend `AccountFormModal.stories.tsx` and
`useAccounts.stories.tsx` as before (P3).

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [ ] A RED commit adds the `api/updateAccount` unit test and the
      **Stories** (modal, provider), and fails on them.
- [ ] `updateAccount` returns the **Bridge**'s promise for
      `accounts:update` with the update it is given.
- [ ] Modal **Stories**: save recording one `accounts:update` with the
      exact request (the id, `today` `2026-10-26`) and calling `onClose`; a
      rejected save keeping the form and showing the error snackbar
      "Couldn't save the changes"; a rejected save, then a successful
      one, removing "Couldn't save the changes" while another snackbar
      shown beside it stays (D4); a second press while pending
      recording no second request.
- [ ] Provider **Story**: `updateAccount` re-reads the list; a rejected
      write rejects.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `18-update-in-main.md`
- Blocked by `19-edit-form.md`

## User stories addressed

- User stories 56, 61, 62, 65, 67
