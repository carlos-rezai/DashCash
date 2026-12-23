---
status: open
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

- [ ] `theReference` is left only in LoadingOverlay's and SnackbarHost's
      **Stories**.
- [ ] Per file, one temporary break: the reference altered, and the check that
      compares with it fails. For PageHeader also a missing reference. The Notes
      record them; every file is restored.
- [ ] The number of **Stories** is the same before and after.
- [ ] `npm run verify` is green.

## Blocked by

None — can start immediately.
