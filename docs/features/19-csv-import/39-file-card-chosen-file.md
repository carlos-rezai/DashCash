---
status: done
---
# FileCard, the chosen file

## Parent PRD

`prd.md`

## What to build

The chosen file takes the drop zone's place, with its size and its bank, 1:1 with
`ImportWizard.dc.html` (plan Phase 30, first half; PRD Implementation Decisions
"Renderer components"; design log Q26, Q28, I1). Putting another file in its place
follows in `40-file-card-replace-and-drop.md`.

`apps/desktop/src/renderer/features/import/FileCard/FileCard.tsx` gains three props:

```ts
file: { name: string; size: number } | null;
profileName: string | null;   // null: a New bank format
onRemove: () => void;
```

With a file the card shows the slot instead of the zone: the same size and place, a
solid hairline in the divider colour, no ground, 0 `--space-4` padding, everything
centred and 10 px apart:

- the `file` icon at 26 px in accent 600;
- the name in 14 px, which wraps anywhere inside the card, and 2 px below it, in
  12 px and the faint colour, `formatFileSize(size)` + " · header row read";
- the Tag "<profileName> detected" (accent, `check`), or "New bank format" (warning,
  `info`);
- two sm Buttons, `--space-2` apart: *Replace file* (secondary, `upload`), which does
  nothing until ticket 40, and *Remove* (ghost, `trash`), which reports `onRemove`.

An empty `profileName` is absent, as `null`.

**Read**: the block after `{{ file }}` in
`docs/design/prototype/ImportWizard.dc.html` (grep `fileBd`); `Tag.tsx` in
`apps/desktop/src/renderer/primitives/Tag/`; `FileCard.tsx` and
`FileCard.stories.tsx`, which this ticket extends and follows; `fakeImport.ts` in
`apps/desktop/src/renderer/test-support/` for the sample file's name and size.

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
- [x] **Stories**: the sample file of a known bank and of a **New bank format**, each
      with every text in order, the Tag's tone and icon and the two buttons; an empty
      profile name as a **New bank format**.
- [x] **Stories**: *Remove* reporting once; a long name wrapping inside the card.
- [x] **Story**, by size and position: the slot exactly where the zone was, in a card
      of its own height and in a taller one.
- [x] Tickets 37's and 38's **Stories** change only by the new props.
- [x] Every prop and every style rule has a **Story** that fails without it; the
      **Accessibility check** passes.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `04-file-sizes.md`
- Blocked by `29-fake-import.md`
- Blocked by `38-file-card-drop.md`

## User stories addressed

- User stories 7, 8, 9, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- `box-sizing: border-box` on the slot: the global style sets it on every
  element.
- `background: {{ fileBg }}` on the slot: at rest it is transparent, as a `div`
  is without a rule. The tint of a dragged file comes with ticket 40.
- `display: flex` on the icon's `span`: the slot's flex layout already makes the
  `span` a block, around an icon that is a block, so it has the icon's height
  either way.
- `max-width: 100%` on the group of name and size line: with
  `overflow-wrap: anywhere` the name already breaks at the slot's padding.
