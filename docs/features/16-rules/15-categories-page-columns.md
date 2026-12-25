---
status: done
---
# The two columns of the Categories page

## Parent PRD

`prd.md`

## What to build

RuleList joins the Categories **Page**, 1:1 with `CategoriesPage.dc.html`: the
thinnest path from the **Database** to the screen (plan Phase 13; PRD
Implementation Decisions "Renderer components"; design log Q30, I2). A fresh app
shows "0 rules · one list" above an empty table.

- `apps/desktop/src/renderer/features/categories/index.ts` exports `RuleList`.
- `renderer/pages/CategoriesPage/` shows CategoryList and RuleList in a grid of
  columns at least 520 px wide that share the width and wrap
  (`repeat(auto-fit, minmax(520px, 1fr))`), gap `--space-6`, aligned at the top.
  The 520 px is a new **Token** named after the page. Title and subtitle stay;
  still no props.
- The prototype's inner grids and their `min-width: 0` stay only if a **Story**
  fails without them; otherwise they are left out and listed in this ticket's
  Notes.

Existing tests read the page's one table; with a second one the RED step updates
them, since the builder never edits a test:

- `CategoriesPage.stories.tsx`, `Categories`: the reference and the reading of
  the category rows;
- `App.stories.tsx`: `answerSamplesAnd` also answers `rules:list` with
  `SAMPLE_RULES`; `CategoriesPageShowsList` reads the categories from their own
  table;
- `e2e/create-category.spec.ts`: `expectTheRowAfterCash` counts the rows of every
  table on the page. It gets the rows from the categories' table alone, by a
  column only that table has; what it expects of them stays as it is.

**Read**: `CategoriesPage.stories.tsx`, which this ticket extends;
`create-category.spec.ts`. Named parts only, since both files are over 1.000
lines long: `App.stories.tsx`'s `answerSamplesAnd` and
`CategoriesPageShowsList`; `AccountList.stories.tsx`'s `GridColumns` with its
helpers, the one to follow for the columns.

Touches no gate file and nothing under `.claude/`: `e2e/` is not a gate file; a
step that seems to need one stops and reports it. The issue-loop's agents write
both the code and its tests (`CLAUDE.md`, Tests).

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

- [x] A RED commit changes the **Stories** of CategoriesPage and the App and
      fails on them; the RED checks pass.
- [x] CategoriesPage **Stories**: a wide window with two columns of equal width,
      both cards starting at the same height and each keeping its own; a narrow
      one with RuleList below CategoryList, both at full width; still no props.
- [x] A **Category** renamed and recoloured in CategoryList shows its new name
      and colour in its rules' rows without a new `rules:list`.
- [x] App: `CategoriesPageShowsList` finds the rules beside the categories, one
      `rules:list` at mount and none on navigation. Every other App **Story** is
      unchanged and green.
- [x] `e2e/create-category.spec.ts` still expects the head and exactly two
      categories, Cash first.
- [x] `npm run verify:full` is green.

## Notes

Prototype rules left out, from `CategoriesPage.dc.html`:

- `display: grid` and `min-width: 0` on the element around each list. A plain
  element stays around each, since a Card takes its parent's height. With and
  without the two rules every element on the page had the same box and scroll
  width: grids of 300 to 2600 px, tall and short windows, sample names and
  120-character unbreakable category names and patterns.

## Blocked by

- Blocked by `14-rule-list-read-states.md`

## User stories addressed

- User stories 1, 15, 45, 69, 70
