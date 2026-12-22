---
status: done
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

- [x] No comparison of `outerHTML` or `innerHTML` is left in the **Stories**
      of the three folders but the two exceptions above and `stripIds`' own.
- [x] `copyContents` has a **Story** that fails when it drops a node, or
      strips an attribute.
- [x] The Notes record, per changed check, the temporary break and its
      result.
- [x] The reviewer has repeated at least one temporary break, and restored it
      with `git status --porcelain` empty.
- [x] `npm run verify` is green.

## Blocked by

None — can start immediately.

## Notes

The same session wrote the comparisons, `copyContents` and its Story. The
reviewer made breaks of their own in YearTable, SnackbarHost, LoadingOverlay,
Modal, NavItem, Stepper, Accordion, `readComputedColour`, `readComputedShadow`
and `copyContents`; each failed at its check and was restored.

- Input, Select and Tag find the reference glyph with `findReference`, which
  throws when there is none.
- YearTable's Amount and Icon cells compared a cell's contents with one whole
  reference element, not with its contents. The local `holdsOnly` keeps that:
  one child node, equal to the reference. `copyContents` on both sides would
  have dropped the reference element itself from the comparison.

`copyContents`' Story, seen failing before the helper existed (import not
resolved), then with each of these breaks in the helper:

| Break in `copyContents` | Result |
| --- | --- |
| the first child node is left out | `EveryNodeAsItIs` failed, `every node` |
| `data-kind` is removed from the copy | `EveryNodeAsItIs` failed, `node 1` |
| the nodes are moved, not copied | `OriginalKeepsItsContents` failed |

Per changed check, one temporary break, each restored afterwards. "Reference"
is the hidden element the Story renders for the comparison.

| Check | Temporary break | Result: the Stories that failed, at that check |
| --- | --- | --- |
| Input `glyph` | reference Icon `x` | `LeftIcon` |
| Select `glyph` | reference Icon `chevronLeft` | `Empty` |
| Tag `glyph` | reference Icon `x` | `WithIcon`, `PaidOff` |
| Accordion chevron | reference Icon `chevronLeft` | `Closed`, `Open` |
| Accordion `the Tag` | reference Tag `accent` | `WithMetaAndTag` |
| Accordion `no tag`, closed | reference a copy of the title | `Closed` |
| Accordion `no tag`, empty tag | reference a copy of the title | `EmptyTagAndMeta` |
| LoadingOverlay Loader | reference Loaders 1 px larger | all nine, 48 and 72 px |
| Modal close button | reference Button `secondary` | `Default` |
| NavItem icon | reference Icon `x` | seven, `the icon` |
| PageHeader arrow | reference Icon `arrowRight` | `WithBackTagAndActions`, `DefaultBackLabel`, `EmptyBackLabel` |
| PageHeader tag | reference Tag `neutral` by default | `DefaultTagTone` |
| Snackbar icon | reference Icons `x` | the four tones, `DefaultIcons` |
| Snackbar close button | reference icon `check` | the four tones, `LongFileName` |
| Snackbar primary action | reference label with a dot added | the four tones, `WithoutMessage` |
| Snackbar secondary action | reference label with a dot added | `InfoTone`, `WarningTone` |
| Snackbar `SecondaryOnly` | the same break | `SecondaryOnly` |
| Snackbar Loader | reference Loader 1 px larger | `Loading` |
| SnackbarHost Snackbar | reference title with a dot added | seven, `the Snackbar with its close button` |
| Stepper check | reference Icon `x` | `MiddleStep`, `LastStep`, `Narrow` |
| YearTable dot | reference Swatch 1 px larger | `EqualColumns`, `NarrowWithSeveralAccounts` |
| YearTable chevron | reference Icon `chevronLeft` | `ClosedByDefault`, `OpenByDefault`, `PayoffMonth`, `CellKinds` |
| YearTable year tag | reference label with a dot added | `ClosedByDefault`, `OpenByDefault`, `PayoffMonth` |
| YearTable month tag | reference label with a dot added | `PayoffMonth` |
| YearTable Amount cell | reference Amount tone `neutral` | five, `shows its Amount` |
| YearTable Icon cell | reference Icon `x` | `OpenByDefault`, `TodayMonth`, `CellKinds` |
| `readComputedColour`, after a colour | the probe is not removed | `LeavesNoProbe` |
| `readComputedColour`, after a throw | the probe is left before the throw | `LeavesNoProbe` |
| `readComputedShadow`, after a shadow | the probe is not removed | `LeavesNoProbe` |
| `readComputedShadow`, after a throw | the probe is left before the throw | `LeavesNoProbe` |
