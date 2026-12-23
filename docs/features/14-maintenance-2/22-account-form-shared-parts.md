---
status: open
---
# The account form uses the shared parts

## What to build

Feature 13 moved copied parts of its two modals into shared modules.
AccountFormModal still holds the same copies (13's refactor plan, Further Notes).

- `AccountFormModal.stories.tsx` uses `Notifications`, `findNotifications`,
  `waitForSnackbars` and `OtherSnackbars` from the renderer's `test-support/` in
  place of its own, wherever its own does the same.
- `AccountFormModal.styles.ts`: `ConfirmActions` goes; the confirmation uses
  `ModalActions` from `styles/modalActions/`. The form's `Actions` has padding
  above and stays.
- `cleanedCopyOf` stays: it removes other attributes than the shared copy (11's
  refactor plan, Further Notes).

Where a copy does more than the shared module, keep the copy and say so in the
Notes; no shared module changes. Assertions keep their expected values. No gate
file changes, and there is no RED commit.

## Acceptance criteria

- [ ] No copy that does the same as a shared module is left in the two files.
- [ ] With the gap, then the alignment, of `ModalActions` temporarily removed, a
      **Story** of AccountFormModal fails each time. If none does, stop and
      report.
- [ ] With the error of a rejected save temporarily not shown, its **Story**
      fails at the snackbar check.
- [ ] The number of **Stories** is the same before and after.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `01-edit-of-a-deleted-account.md`
