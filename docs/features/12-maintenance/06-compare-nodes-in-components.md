---
status: open
---
# Primitive, component and test-support stories compare with isEqualNode

## What to build

`docs/conventions.md`: rendered DOM is compared with a reference through
`isEqualNode`, never through the HTML string, because attribute order is the
framework's detail. The **Stories** older than that rule follow it now. This
ticket takes `primitives/`, `components/` and `test-support/`; ticket 07 the
rest.

Every comparison of `outerHTML` or `innerHTML` with a reference, or with the
same DOM at an earlier moment, becomes `isEqualNode`:

- `primitives/`: Input, Select and Tag (the glyphs).
- `components/`: Accordion, LoadingOverlay, Modal, NavItem, PageHeader,
  Snackbar, SnackbarHost, Stepper and YearTable, their local helpers that
  return `part.outerHTML` included: those return the element.
- `test-support/`: `readComputedColour` and `readComputedShadow`, whose
  **Stories** compare `document.body` before and after: with a deep clone
  taken before.

How:

- No check becomes weaker. Where ids were stripped with `stripIds`, use
  `cloneWithoutIds`; where they were not, compare the elements as they are.
- Where only the contents are compared, a new
  `test-support/copyContents/copyContents.ts` (with its **Story**) returns a
  `div` holding a deep copy of an element's child nodes, nothing stripped.
- A missing reference must fail the check: `isEqualNode(null)` is false, and
  two missing elements must not compare equal.
- Left as they are, because they compare no markup with a reference: Icon's
  count of 41 distinct glyphs and YearTable's check that an element is empty.
- `stripIds` and its **Story** stay for now: `layouts/` and `App/` still use
  it. Ticket 07 removes it with its last use.

This changes how existing checks compare, not what the app does, so there is
no RED commit for them; `copyContents` itself gets its **Story** first. Each
changed check is proven by a temporary break: alter the rendered element or
its reference, see the check fail, restore. No shipping code and no gate file
changes.

## Acceptance criteria

- [ ] No comparison of `outerHTML` or `innerHTML` is left in the **Stories**
      of the three folders but the two exceptions above and `stripIds`' own.
- [ ] `copyContents` has a **Story** that fails when it drops a node, or
      strips an attribute.
- [ ] The Notes record, per changed check, the temporary break and its
      result.
- [ ] The reviewer has repeated at least one temporary break, and restored it
      with `git status --porcelain` empty.
- [ ] `npm run verify` is green.

## Blocked by

None — can start immediately.
