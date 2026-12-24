---
status: in-progress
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

- [x] No copy that does the same as a shared module is left in the two files.
- [x] With the gap, then the alignment, of `ModalActions` temporarily removed, a
      **Story** of AccountFormModal fails each time. If none does, stop and
      report.
- [x] With the error of a rejected save temporarily not shown, its **Story**
      fails at the snackbar check.
- [x] The number of **Stories** is the same before and after.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `01-edit-of-a-deleted-account.md`

## Notes

**Replaced.** The stories' own `Notifications`; `theRegion`, by
`findNotifications`; the waits on `shownTitles`, by `waitForSnackbars`; its
immediate reads, by `readTexts` of the region, as the category modals do;
`OtherSnackbars`; and `ConfirmActions`, by `ModalActions`, whose three rules are
the same.

**Where the copies differed.**

- `shownTitles` read one title per element with the role alert or status. The
  shared read takes every text of the region, so a message or action beside a
  title now fails too, and the role is not read here (Snackbar's own
  **Stories** pin it).
- The shared `OtherSnackbars` also shows an earlier error under the key it is
  given. `SaveAfterRejectedSave` passes the create key and first waits for all
  three, as the category modals do: one new check, no expected value changed.

**Kept.** `cleanedCopyOf`, as above, and the form's `Actions`.
`NoticeAndCreateError` and `CreateAndUpdateErrors` show other snackbars than
`OtherSnackbars`; using it there would change expected values.

**Stories of AccountFormModal:** 48 before, 48 after.

**Proofs.** Temporary breaks, each undone:

| Temporary break | What failed |
| --- | --- |
| `ModalActions` without `gap` | `DeleteConfirmation`, "actions gap" |
| `ModalActions` without `justify-content` | `DeleteConfirmation`, "Delete account at the right" |
| AccountFormModal leaves a rejected save unsettled, so no error shows | `RejectedSave`, `EditRejectedSave`, `SaveAfterRejectedSave`, `EditSaveAfterRejectedSave`, each at `waitForSnackbars`, after about 1.4 s |
| A successful write shows its error | `Save`, `EditSave`, `DeleteAccount` at "no snackbar"; the three after-a-rejection **Stories** at "the error gone, the others kept" |
| A rejected write's error dismisses itself after 20 ms | `RejectedSave`, `EditRejectedSave`, `RejectedDelete` at "still shown" |
| A rejected write's error has no key | The same three at "replaced, not added" |
| `Notifications` ignores the close button | The same three at "dismissed" |
| A rejected write's error has the warning tone | The same three at "the error snackbar, its title and a close button only" |
| `OtherSnackbars` without its earlier error | `SaveAfterRejectedSave` at the wait for all three |
