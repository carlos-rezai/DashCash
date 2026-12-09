---
status: done
---
# YearTable's label check on the layout

## Parent PRD

`prd.md`

## What to build

YearTable's header-label check stops comparing a computed keyword and
checks where the label sits (plan Phase 1; PRD "YearTable's label check";
design log Q6–Q11). Chromium 159, which Playwright 1.65 brings (Renovate PR
16), reports `justify-content: flex-end` as `flow-end`, so today's check
fails although nothing visible changed.

- `components/YearTable/YearTable.stories.tsx`, in the header check (the
  `labelStyle.justifyContent` assertion, about line 797): the assertion
  goes. In its place, with the story's existing `box()` helper, for every
  column: a right-aligned column's label has its right edge at the right
  edge of its header cell's content box (the cell's right edge minus its
  right border and right padding); a left-aligned column's label has its
  left edge at the left edge of the content box (the cell's left edge plus
  its left border and left padding); equal within `toBeCloseTo(…, 1)`.
- The label's other assertions (`inline-flex`, centred items, the dot gap,
  the dot first) stay as they are; no other **Story** changes (Q10).
- `YearTable.styles.ts` is not changed: `HeadLabel` keeps
  `justify-content: flex-end | flex-start`, 1:1 with `YearTable.dc.html`
  line 22. This ticket names the rule, so it stays even if removing it alone
  moves nothing (`CLAUDE.md`, Design; Q7).
- `docs/conventions.md`, Test layers, a new line after the font check:
  "A story checks the visible result, such as an element's position, size
  or colour, never a computed CSS keyword the browser may rename: compare a
  label's edge with its cell's, not `justify-content` with `flex-end`
  (Chromium 159 reports `flow-end`)."
- Playwright stays at 1.64.1 (Q11).

**RED is a removal run** (Q7, Q8). The ticket changes a test, not
behaviour, so the rewritten check passes on today's code. The tdd-writer:

1. writes the rewritten check;
2. maps the column's `$align` to `left` for every column in
   `YearTable.styles.ts` (both the `th`'s `text-align` and the label's
   `justify-content`), runs the YearTable **Story tests**, and keeps the
   output showing the new check failing for the right-aligned columns;
3. restores `YearTable.styles.ts` and confirms `git status --porcelain`
   lists only the story file and this ticket;
4. commits the RED commit (the rewritten check, which passes) and reports
   the removal run's output.

It also runs the removal of `justify-content` alone (the `th` keeping its
`text-align`), restores it, and records in the Notes below whether the
check catches it. The builder's GREEN commit adds the conventions line and
the Notes.

The issue-loop's agents write both the check and the code (`CLAUDE.md`,
Tests). Touches no gate file.

## Acceptance criteria

- [ ] No **Story** reads `justifyContent`; the label check compares the
      label's edge with its header cell's content edge for every column.
- [ ] The removal run (both alignment rules mapped to left) fails the
      check for the right-aligned columns; its output is in the RED report;
      afterwards `YearTable.styles.ts` is unchanged and
      `git status --porcelain` is empty after the commit.
- [ ] `HeadLabel` keeps `justify-content: flex-end | flex-start`; the Notes
      say whether removing `justify-content` alone fails the new check.
- [ ] The label's other assertions are unchanged; no other **Story**
      changes.
- [ ] `docs/conventions.md` holds the convention line, after the font
      check in Test layers.
- [ ] `@playwright/test` stays at 1.64.1.
- [ ] `npm run verify` is green.

## Blocked by

None — can start immediately.

## User stories addressed

- User stories 1, 2, 3, 4, 5, 6, 68

## Notes

- Removing `justify-content` alone (the `th` keeping its `text-align`) is
  not caught by the new check: the label is `inline-flex`, so it is only as
  wide as its content and `text-align` alone places it at the same edge. The
  rule stays because this ticket names it (`CLAUDE.md`, Design; Q7).
- Manual check after the merge: Renovate PR 16 (Playwright 1.65, Chromium
  159) passes its **Required check** with the rewritten check.
