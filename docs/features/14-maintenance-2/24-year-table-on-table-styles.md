---
status: in-progress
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

- [x] No declaration of the shared styles is repeated in YearTable's.
- [x] YearTable's **Stories** are unchanged and green.
- [x] Per rule that YearTable now takes from the shared styles, a temporary break
      there fails a **Story** of YearTable. If one does not, add the missing
      check. The Notes record them.
- [ ] (review) The reviewer compares YearTable in Storybook before and after.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `21-shared-find-reference.md` (the same **Stories** file)

## Notes

Each declaration YearTable now takes was removed from the shared module on its
own, and only YearTable's **Stories** were run. All fail, so no check was added.

| Declaration             | Failing | First failure                                                                                    |
| ----------------------- | ------- | ------------------------------------------------------------------------------------------------ |
| Table width             | 3       | Equal Columns: across the card: expected 1010 to be close to 1200                                |
| Table border-collapse   | 7       | Closed By Default: collapsed: expected 'separate' to be 'collapse'                               |
| Table font-size         | 10      | Closed By Default: table size: expected '15px' to be '14px'                                      |
| HeadCell text-align     | 6       | Closed By Default: first align: expected 'center' to be 'left'                                   |
| HeadCell font-size      | 6       | Closed By Default: header 0 size: expected '14px' to be '11px'                                   |
| HeadCell letter-spacing | 6       | Closed By Default: header spacing: expected 'normal' to be '0.88px'                              |
| HeadCell text-transform | 6       | Closed By Default: header case: expected 'none' to be 'uppercase'                                |
| HeadCell color          | 6       | Closed By Default: header ink: expected 'rgb(233, 241, 250)' to be 'color(srgb 0.913725 0.945... |
| HeadCell padding        | 6       | Closed By Default: header Top padding: expected '1px' to be '6.8px'                              |
| HeadCell border-bottom  | 6       | Closed By Default: header line: expected '0px' to be '1px'                                       |
| HeadCell white-space    | 6       | Closed By Default: header never wraps: expected 'normal' to be 'nowrap'                          |
| Cell text-align         | 6       | Closed By Default: cell 2025 0 align: expected 'start' to be 'right'                             |
| Cell padding            | 7       | Closed By Default: cell 2025 0 Top padding: expected '1px' to be '6.8px'                         |
| Cell border-bottom      | 6       | Closed By Default: cell 2025 0 line: expected '0px' to be '1px'                                  |

Every computed style and box of the elements in all 17 **Stories** is the same
before and after, in the development and the static Storybook build.
