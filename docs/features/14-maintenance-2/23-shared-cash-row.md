---
status: in-progress
---
# The start test uses the shared row of Cash

## What to build

`apps/desktop/src/main/startApp/startApp.test.ts` writes out the stored row of the
**Built-in category**, which `main/db/test-support/categoryRows/` holds as
`CASH_ROW`.

- The test imports `CASH_ROW` and drops its own row. The assertion keeps its
  strictness and its expected values.

No shipping code and no gate file changes. There is no RED commit.

## Acceptance criteria

- [x] With the colour in `CASH_ROW` temporarily changed, the start test fails.
      The Notes record it; the file is restored.
- [x] `npm run verify` is green.

## Blocked by

None — can start immediately.

## Notes

With `colour: 11` in `CASH_ROW`, three `categories:merge` cases of the start test
failed (expected 11, stored 10); the change was undone.
