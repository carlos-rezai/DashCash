---
status: done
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

- [x] A RED commit adds the tests, each failing at its assertion.
- [x] `updateAccount` throws for an unknown id and leaves the stored rows as
      they were; an update of a stored account still works.
- [x] A **Story** of `fakeAccounts`: an update of an unknown id rejects and
      changes nothing.
- [x] A **Story** of AccountList, the reported case: a delete held with
      `pending`, its dialog closed, Edit opened on the same account, the delete
      released; the form goes, and no error shows.
- [x] A **Story** in which the account is gone from the store while the list
      still shows it (send `accounts:delete` through the **Bridge** directly, so
      that nothing re-reads): Save shows "Couldn't save the changes", and the
      form stays open with what was typed.
- [x] A New account form stays open while another account's delete finishes
      (`LateDeleteKeepsNewAccount`, unchanged).
- [x] `npm run verify:full` is green.

## Blocked by

None — can start immediately.

## Notes

The assertions that come after the RED one in their tests, each seen failing
under a temporary break that was restored afterwards:

| Assertion | Temporary break | Result |
| --- | --- | --- |
| `updateAccount.test.ts`, the stored rows unchanged | `updateAccount` renames the rows before its transaction | failed: the name read `Invented Giro`, not `Invented A` |
| `RefusesAnUpdateOfAnUnknownAccount`, the list unchanged | the fake stores the request, then rejects | failed: the list held a fourth account, `a101` |
| `SavingAGoneAccount`, one save sent | the form sends the update twice | failed: "one save", 2 requests |
| `SavingAGoneAccount`, the form still open | the form closes on a rejected update | failed: "the form still open" |
| `SavingAGoneAccount`, the typed name | the form clears the name on a rejected update | failed: "the typed name", empty |
| `SavingAGoneAccount`, the typed balance | the form clears the balance on a rejected update | failed: "the typed balance", empty |
| `LateDeleteClosesItsEdit`, no error | `useSettleWrite` shows the write's error on success | failed: "no error", `Couldn't delete the account` |

`LateDeleteKeepsNewAccount` also fails when AccountList no longer keeps the
form open for `''`.
