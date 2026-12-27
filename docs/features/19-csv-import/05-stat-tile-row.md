---
status: in-progress
---
# Row of StatTiles

## Parent PRD

`prd.md`

## What to build

The base style for the row of figures that the Preview and Summary steps share
(plan Phase 5; PRD Implementation Decisions "Shared helpers and base styles"; design
log Q35). With four tiles it is 1:1 with `ImportWizard.dc.html`. By correction C7
(design log, "Corrections by the human", and E10), which wins over the PRD, the plan
and the prototype, the Summary step has three until 20 adds its own. First used by
`48-preview-step.md` and `59-summary-figures.md`.

`apps/desktop/src/renderer/styles/statTileRow/statTileRow.ts` with
`statTileRow.stories.tsx` beside it, titled `Styles/statTileRow`: `StatTileRow`, a
grid of one row that shares its width equally among the children it holds, each
column `minmax(0, 1fr)`, with the gap `theme.space.space6`. It takes no prop for
their number. No new **Token** is needed.

**Read**: in `docs/design/prototype/ImportWizard.dc.html` the grid around the four
StatTiles (grep `repeat(4`); `apps/desktop/src/renderer/styles/table/table.ts`;
follow `ActionsRow` in `table.stories.tsx` beside it.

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
- [x] **Stories**, by position, with four plain children and with three: in one row,
      of equal width, sharing the row's whole width, 20,4 px apart.
- [x] **Story**: still equal columns inside the row when it is narrower than a
      child's own content.
- [x] The **Story** file imports nothing from the **Layers** above tokens
      (`lint:deps`); every style rule has a **Story** that fails without it.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 25, 41, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

None left out. The prototype's four named columns are one automatic column for
each child (correction C7).
