---
status: in-progress
---
# Delete an account

## Parent PRD

`prd.md`

## What to build

*Delete account* deletes the account, and the **User flow** "Delete an
account" (plan Phase 21, the delete half; PRD "AccountFormModal: delete",
"Failures" and "End-to-end and process", Implementation Decisions
"Renderer data", "AccountFormModal" and "End-to-end"; design log Q24,
Q29, Q30, Q36, A2, A3, I1; Implementation Results D3).

- `renderer/features/accounts/api/deleteAccount/deleteAccount.ts` (with
  its unit test against a stubbed **Bridge**): calls
  `window.dashcash.invoke('accounts:delete', { id })` and returns its
  promise.
- `useAccounts()` gains `deleteAccount(id)`, with the same re-read,
  resolve and reject rules as `createAccount` (A2).
- *Delete account* calls `deleteAccount(accountId)`, then `onDeleted` (when
  given) and `onClose`. A rejected delete keeps the confirmation and shows
  the error snackbar as create does, with key `accounts-delete`, titled
  "Couldn't delete the account" (D3); a successful delete calls
  `dismissKey('accounts-delete')`, and every other snackbar stays (D4); a
  second press while pending does nothing, and nothing on screen
  changes (A3).
- In AccountList the card is gone.
- `e2e/delete-account.spec.ts`, "Delete an account", RED in this ticket:
  create an account, *Edit*, *Delete*, *Delete account*; the card is gone
  and only the tile remains. The test reads no date.

Touches no gate file: `e2e/` is not a gate file; a change that needs
`playwright.config.*` stops the builder, who reports it. Before the RED
commit, `node_modules/.bin/prettier --check <files>`,
`node_modules/.bin/eslint <files>` and `npm run typecheck` run clean on
the files written. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [ ] A RED commit adds the `api/deleteAccount` unit test, the **Stories**
      (modal, provider, AccountList) and `e2e/delete-account.spec.ts`, and
      fails on them.
- [ ] `deleteAccount` returns the **Bridge**'s promise for
      `accounts:delete` with `{ id }`.
- [ ] Modal **Stories**: *Delete account* recording one `accounts:delete`
      with the id, then `onDeleted` and `onClose`; a rejected delete
      keeping the confirmation and showing the error snackbar "Couldn't
      delete the account"; a rejected delete, then a successful one,
      removing "Couldn't delete the account" while another snackbar
      shown beside it stays (D4); a second press while pending recording no
      second request.
- [ ] Provider **Story**: `deleteAccount` re-reads the list; a rejected
      write rejects.
- [ ] AccountList **Story**: deleting through the modal removes the card.
- [ ] End-to-end test for deleting an account in `e2e/`
      (`e2e/delete-account.spec.ts`); it and the existing flows pass
      against the **App build**.
- [ ] `npm run verify:full` is green.

## Blocked by

- Blocked by `22-delete-in-main.md`
- Blocked by `23-delete-confirmation.md`

## User stories addressed

- User stories 60, 61, 62, 64 (deleting), 65, 67
