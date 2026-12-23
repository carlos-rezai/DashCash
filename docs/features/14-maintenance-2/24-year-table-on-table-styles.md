---
status: open
---
# YearTable on the shared table styles

## What to build

YearTable's styles repeat the base styles of the table that
`apps/desktop/src/renderer/styles/table/table.ts` holds since feature 13 (its
design log, Q30).

- YearTable's `Table`, `Head` and `DataCell` extend the shared `Table`,
  `HeadCell` and `Cell`, and keep only what differs: the fixed layout and least
  width; the head's width and bottom alignment; the month's inset.
- `YearRow` stays: its hover is 6 %, the shared row's 4 %. So do the month rows.
- The shared module does not change, and nothing visible changes, in YearTable or
  in CategoryList.

No gate file changes, and there is no RED commit. If the shared styles would have
to change, or YearTable has to undo one of them, stop and report.

## Acceptance criteria

- [ ] No declaration of the shared styles is repeated in YearTable's.
- [ ] YearTable's **Stories** are unchanged and green.
- [ ] Per rule that YearTable now takes from the shared styles, a temporary break
      there fails a **Story** of YearTable. If one does not, add the missing
      check. The Notes record them.
- [ ] (review) The reviewer compares YearTable in Storybook before and after.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `21-shared-find-reference.md` (the same **Stories** file)
