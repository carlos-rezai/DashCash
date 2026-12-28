---
status: done
---
# FileCard, dropping a file

## Parent PRD

`prd.md`

## What to build

The area takes a dropped file and lights up while one is over it (plan Phase 29,
second half; PRD Implementation Decisions "Renderer components"; design log Q26, I1).

In `apps/desktop/src/renderer/features/import/FileCard/`:

- A drop on the zone reports its first file through `onFile`, whatever its name: the
  hook refuses what is no CSV. A drop without a file reports nothing. The browser
  never opens the dropped file.
- While something is dragged over the zone its ground is accent 100 and its border
  the accent (500). Both go when it leaves the zone and after the drop, one without a
  file included. Moving over the icon or a text inside the zone does not make the
  tint flicker.

**Read**: `dragOver`, `dragLeave`, `drop:` and `dropBg` in
`docs/design/prototype/ImportWizard.dc.html` (grep them); `FileCard.tsx` and
`FileCard.stories.tsx`, which this ticket extends and follows.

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
- [x] **Stories**, drop: one file reported once and the event's default prevented;
      the first of two; a ".pdf" reported too; a drop without a file reporting
      nothing.
- [x] **Stories**, tint: ground and border while a file is over the zone, also over a
      text inside it; gone after leaving, after a drop and after a drop without a
      file.
- [x] Ticket 37's **Stories** are unchanged and green.
- [x] Every style rule has a **Story** that fails without it.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `37-file-card-drop-zone.md`

## User stories addressed

- User stories 4, 6, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

None left out: the tint's ground and its border both show, and both are built.
