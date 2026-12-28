---
status: done
---
# FileCard, the drop zone

## Parent PRD

`prd.md`

## What to build

The card with the dashed area that opens the file dialog, 1:1 with the block "CSV
file" of `ImportWizard.dc.html` (plan Phase 29, first half; PRD Implementation
Decisions "Renderer components"; design log Q26, A5, I1). Dropping a file onto it
follows in `38-file-card-drop.md`, a chosen file in `39-file-card-chosen-file.md`.

`apps/desktop/src/renderer/features/import/FileCard/` with `FileCard.tsx`,
`FileCard.styles.ts` and `FileCard.stories.tsx`, titled `Features/FileCard`. Its one
prop so far is `onFile: (file: File) => void`.

- A Card, padding `lg`, kicker "Step 1", title "CSV file".
- In it one button that fills the card's width and the rest of its height, at least
  190 px high, with a dashed hairline in neutral 400 and no ground. Centred, 10 px
  apart: the `upload` icon at 26 px, "Drop a bank CSV here" in the heading font,
  weight 600, 19 px and the text colour, and "or click to choose a file · any date
  range, overlaps are fine" in 13 px. Icon and line are muted.
- Under the pointer the border turns to the accent (500) and the muted parts to the
  text colour.
- A click, or Enter on it, opens one hidden file input that offers ".csv" files and
  takes one file. A chosen file is reported once; the same file chosen again is
  reported again. A dialog closed without a file reports nothing. The input is
  invisible and takes no part in the tab order.

Every value is a **Theme** token: an existing one that fits is reused; a new one
holds exactly the prototype's value and is named after the component.

**Read**: the block "CSV file" in `docs/design/prototype/ImportWizard.dc.html` (grep
`noFile`); SPEC "Import step 1, file slot" in `docs/design/SPEC.md` (grep it);
`Card.tsx` in `apps/desktop/src/renderer/components/Card/`; follow
`TargetAccountCard.stories.tsx` (tickets 35, 36).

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
- [x] **Stories**: every text, the icon and the resting colours; the zone 190 px high
      in a card of its own height and filling a taller one, by size.
- [x] **Stories**: a click and Enter each opening the input, seen by its `click`
      event, and its ".csv" filter; a chosen file reported once, the same one chosen
      twice reported twice.
- [x] **Stories**: hover by its `:hover` rule, focus with `userEvent.tab()`, which
      reaches the zone and nothing else.
- [x] Every prop and every style rule has a **Story** that fails without it; the
      **Accessibility check** passes.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `36-target-account-colours.md`

## User stories addressed

- User stories 5, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- `box-sizing: border-box` on the zone: a button's box is border-box already.
- `width: 100%` on the zone: the card's column stretches it to its width.

The drag handlers and the ground and border colour they switch belong to
`38-file-card-drop.md`.
