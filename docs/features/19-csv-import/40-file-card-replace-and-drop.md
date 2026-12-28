---
status: done
---
# FileCard, another file in its place

## Parent PRD

`prd.md`

## What to build

A wrong pick costs one click or one drop (plan Phase 30, second half; PRD
Implementation Decisions "Renderer components"; design log Q26, A5, I1).

In `apps/desktop/src/renderer/features/import/FileCard/`, on the slot of ticket 39:

- *Replace file* opens the same hidden file input as the drop zone; a chosen file is
  reported through `onFile`, the one already shown included.
- The slot takes a drop as the zone does: the first file, nothing without one.
- While something is over the slot its ground is accent 100 and its border the accent
  (500), solid; both go after leaving and after the drop.
- The card shows what its props say: the old file stays until the caller passes
  another.

**Read**: `fileBg` in `docs/design/prototype/ImportWizard.dc.html` (grep it);
`FileCard.tsx`; `FileCard.stories.tsx`, which this ticket extends: its **Stories** of
the drop and the tint on the zone are the ones to follow.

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
- [x] **Stories**: *Replace file* opening the input and the chosen file reported once;
      a drop onto the slot reported, the first of two, none without a file.
- [x] **Story**: the slot's tint and border while a file is over it, gone after
      leaving and after the drop.
- [x] The earlier **Stories** of FileCard are unchanged and green.
- [x] Every style rule has a **Story** that fails without it.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `39-file-card-chosen-file.md`

## User stories addressed

- User stories 9, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- `background: {{ fileBg }}` on the slot at rest: it is transparent, as a `div`
  is without a rule. Only the tint of a dragged file sets a ground.
