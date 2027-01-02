---
status: done
---
# DuplicateList, the choice per row

## Parent PRD

`prd.md`

## What to build

The user decides for each suspected **Duplicate**, and skipping it is the default
(correction C6 of the design log, "Corrections by the human", E7 and E9; it wins over
the PRD, the plan and the prototype). Added after the plan, beside its Phase 35.

`DuplicateList` in `apps/desktop/src/renderer/features/import/DuplicateList/` gains two
props:

```ts
kept: readonly number[];                       // places of the Kept duplicates
onKept: (kept: readonly number[]) => void;     // the whole new choice
```

- A fourth column, head "Choice": in each row the Checkbox "Import anyway", as the
  wizard's Recurring & transfers step of the prototype ends a row with one. It is
  checked when the row's place is in `kept`.
- A click reports the whole new choice: the places kept so far with this one added or
  without it. The other rows keep theirs, an equal row too.
- The list keeps no state: it shows what `kept` says.
- The checkbox stays on one line and at the row's right end beside the amount.

**Read**: `Checkbox.tsx` in `apps/desktop/src/renderer/primitives/Checkbox/`; the
Checkbox "Recurring" in `docs/design/prototype/ImportWizard.dc.html` (grep
`c.toggle`); `DuplicateList.tsx` and `DuplicateList.stories.tsx`, which this ticket
extends and follows; design log E7 and E9.

Touches no gate file and nothing under `.claude/`. The issue-loop's agents write
both the code and its tests (`CLAUDE.md`, Tests). **Stop and report**, without a
workaround, when a step seems to need a gate file, a change under `.claude/` or
styling the prototype lacks, when a failing test looks wrong, or when **Verify**
fails outside this ticket's files.

**RED checks.** Before the RED commit, the RED step runs these five on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`
- `npm run test:stories`, the full story suite

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: what typecheck cannot find, the
untyped values ESLint reports because of it, `not-to-unresolvable`, and in the
story suite this ticket's own new **Stories** and files that cannot load because
of such an import. Every other finding is fixed before the commit, and the RED
report lists the ones left.

## Acceptance criteria

- [x] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [x] **Stories**: none kept, no box checked; one kept, its box alone checked.
- [x] **Stories**: a click on an unchecked and on a checked box, by mouse and by
      keyboard, each reporting the whole new choice once and changing nothing by itself;
      the second of two equal rows kept, its own place reported.
- [x] **Story**, by position: the checkboxes below their head and on one line in a
      narrow card.
- [x] Ticket 46's **Stories** change only by the new props and the fourth column.
- [x] Every prop and every style rule has a **Story** that fails without it; the
      **Accessibility check** passes.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `46-duplicate-list.md`

## User stories addressed

- User stories 26, 60, 62, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- None: the box is the `Checkbox` as it is, and its column adds only the alignment
  at the right and the one line.
- The two assertions that the merchant wraps and that a wide card leaves room beside
  the checkbox guard what their **Stories** measure; no change to the list's own
  rules was made to fail them.
