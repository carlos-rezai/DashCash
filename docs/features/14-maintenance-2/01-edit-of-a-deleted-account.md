---
status: in-progress
---
# An edit of a deleted account is refused, and its form closes

## What to build

Delete an account, close the dialog while the delete is still running, and
open Edit on the same account: once the delete has finished, the form stays
open. Its Save closes the form although nothing was stored, and shows no
error, because main lets an update of an unknown id succeed. Failing tests
first.

- `updateAccount` in `apps/desktop/src/main/db/` throws `Refused
  accounts:update: no such account` when the id names no account, and writes
  nothing. Its comment follows. This reverses, for the update alone, the
  decision of feature 11 that an unknown id changes nothing and succeeds;
  `deleteAccount` keeps it. The human approved this.
- `installFakeAccounts` does the same: its `accounts:update` rejects for an
  unknown id. Its comment follows.
- The form needs no new code for the error: a rejected update already shows
  "Couldn't save the changes" and leaves the form open. A **Story** pins it for
  this case.
- AccountList closes the edit form once the accounts it has read no longer hold
  the account the form is open for, as CategoryList's form does. The form for a
  new account never closes this way. AccountFormModal does not change: its
  **Story** `EditUnknownAccount` stays true.

This ticket approves changing one existing test, to pin the new rule exactly:
in `updateAccount.test.ts`, "changes nothing and succeeds for an id that names
no account" becomes a refusal that writes nothing. No other existing assertion
changes. If one fails, stop and report it. No gate file changes.

## Acceptance criteria

- [ ] A RED commit adds the tests, each failing at its assertion.
- [ ] `updateAccount` throws for an unknown id and leaves the stored rows as
      they were; an update of a stored account still works.
- [ ] A **Story** of `fakeAccounts`: an update of an unknown id rejects and
      changes nothing.
- [ ] A **Story** of AccountList, the reported case: a delete held with
      `pending`, its dialog closed, Edit opened on the same account, the delete
      released; the form goes, and no error shows.
- [ ] A **Story** in which the account is gone from the store while the list
      still shows it (send `accounts:delete` through the **Bridge** directly, so
      that nothing re-reads): Save shows "Couldn't save the changes", and the
      form stays open with what was typed.
- [ ] A New account form stays open while another account's delete finishes
      (`LateDeleteKeepsNewAccount`, unchanged).
- [ ] `npm run verify:full` is green.

## Blocked by

None — can start immediately.
