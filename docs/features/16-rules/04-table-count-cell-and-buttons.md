---
status: in-progress
---
# Table count cell and row of buttons

## Parent PRD

`prd.md`

## What to build

CategoryList's count cell, row of icon buttons and narrow head cell become base
styles of the table, for RuleList to use too (plan Phase 4; PRD Implementation
Decisions "Shared helpers and base styles"; design log Q34).

- `apps/desktop/src/renderer/styles/table/table.ts` gains `CountCell` (a `Cell`
  aligned right, tabular figures), `Actions` (the row of icon buttons at the
  right, 2 px apart) and `ActionsHeadCell` (a `HeadCell` 72 px wide), taken from
  `CategoryList.styles.ts`.
- The two **Tokens** in `renderer/tokens/theme/theme.ts` are renamed after the
  table, their values unchanged: `space.categoryListActionsGap` becomes
  `space.tableActionsGap`, `size.categoryListActionsWidth` becomes
  `size.tableActionsWidth`.
- CategoryList uses the three and drops its own. Its muted `RuleCountCell` stays
  and extends the shared `CountCell`. It looks as before.

**Read**: `CategoryList.styles.ts`; `table.stories.tsx`, which this ticket
extends and follows.

Touches no gate file and nothing under `.claude/`; a step that seems to need
one stops and reports it. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

**RED checks.** Before the RED commit, the RED step runs these four on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: the import or part typecheck cannot
find, the untyped values ESLint reports because of it, and
`not-to-unresolvable`. Every other finding is fixed before the commit, and the
RED report lists the ones left.

## Acceptance criteria

- [ ] A RED commit adds the **Stories** of the three styles to
      `table.stories.tsx` and fails on them; the RED checks pass.
- [ ] **Stories**: the count cell's tabular figures and the position of its text;
      the row of buttons at the right edge of its cell, 2 px apart; the head
      cell's 72 px. Positions are measured, never a computed keyword read.
- [ ] CategoryList has no copy of the three and no **Token** keeps the old name;
      CategoryList's **Stories** are unchanged and green.
- [ ] Every style rule has a **Story** that fails without it; the **Story**
      imports nothing from the **Layers** above tokens (`lint:deps`).
- [ ] `npm run verify:full` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 6 (the styles), 65, 69, 70
