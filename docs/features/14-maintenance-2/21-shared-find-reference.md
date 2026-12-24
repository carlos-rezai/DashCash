---
status: in-progress
---
# Four stories files use the shared `findReference`

## What to build

The **Stories** of Accordion, Snackbar, YearTable and PageHeader each define a
`theReference` of their own. `test-support/findReference/` does the same.

- The four files import `findReference`; their `theReference` goes.
- PageHeader's returns `null` for a missing reference where the shared one
  throws. No check becomes weaker: a missing reference still fails.
- LoadingOverlay's and SnackbarHost's helpers build the test id themselves and
  stay.

Only **Stories** change, no shipping code and no gate file. There is no RED
commit.

## Acceptance criteria

- [x] `theReference` is left only in LoadingOverlay's and SnackbarHost's
      **Stories**.
- [x] Per file, one temporary break: the reference altered, and the check that
      compares with it fails. For PageHeader also a missing reference. The Notes
      record them; every file is restored.
- [x] The number of **Stories** is the same before and after.
- [x] `npm run verify` is green.

## Blocked by

None — can start immediately.

## Notes

The four files held 52 **Stories** before and after (Accordion 9, PageHeader
12, Snackbar 14, YearTable 17), all green both times.

Temporary breaks in the stories files, each restored. Every call of
`findReference` had a check fail through it:

- Accordion: a 17 px chevron fails "the 16 px chevronRight"; another tag label
  fails "the Tag"; the reference replaced by a copy of the title fails "no tag"
  in Closed and in EmptyTagAndMeta.
- Snackbar: a 19 px icon and Loader, another action label, another close title
  and a secondary Button in place of the ghost one fail the icon, the Loader,
  "the primary action", "the close button" and "the secondary action" (in the
  actions row and in SecondaryOnly).
- YearTable: a 17 px chevron, a 10 px dot, other year and month tag labels, a
  bold-swapped Amount and a 15 px cell icon fail the chevron, "the dot of",
  "the tag of" (year row and month row), "shows its Amount" and "shows its
  Icon".
- PageHeader: a 15 px arrow and another tag label fail "the arrow" and "the
  tag". Emptied reference holders fail with `no reference reference-icon` and
  `no reference reference-tag`.
