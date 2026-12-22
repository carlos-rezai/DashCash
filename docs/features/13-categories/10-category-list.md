---
status: done
---
# CategoryList

## Parent PRD

`prd.md`

## What to build

CategoryList, 1:1 with the card of `CategoryList.dc.html` (plan Phase 10;
PRD Implementation Decisions "Renderer components"; design log Q19–Q21,
Q28).

`apps/desktop/src/renderer/features/categories/CategoryList/` with
`CategoryList.tsx`, `CategoryList.styles.ts` and `CategoryList.stories.tsx`
(titled `Features/CategoryList`). No props; it reads `useCategories()`.

- A Card, padding `lg`, kicker "Categories", title
  `describeCount(count, 'category', 'categories')`.
- A row, `--space-3` between its ends: the muted 13 px line "Renaming updates
  everywhere. Deleting merges into a replacement." and, on the right, the
  secondary sm Button "New category" with `plus`.
- The table on `styles/table`, one row per **Category** in list order:

  | Column | Content |
  | --- | --- |
  | Name | Swatch 10 px in `theme.color.category[colour]`, 10 px gap, the name |
  | Kind | neutral Tag with `CATEGORY_KIND_LABELS[kind]`; for the **Built-in category**, 4 px on, an outline Tag "Built-in" |
  | Transactions | right-aligned, tabular figures, `formatCount` |
  | Rules | right-aligned, tabular figures, muted, `formatCount` |
  | unnamed, 72 px | right-aligned, 2 px apart: ghost sm icon Buttons `pencil` titled "Rename" and `merge` titled "Delete and merge" |

  For the **Built-in category** the second Button is disabled and titled
  "Built-in category, cannot be deleted".
- `loading` renders nothing. `failed` renders only the inline error Snackbar
  "Couldn't load your categories", without the card.
- The three kinds of button open nothing yet: `17-create-from-list.md`,
  `21-rename-from-list.md` and `25-merge-from-list.md` wire them.

Every value is a **Theme** token: an existing one that fits is reused; a new
one holds exactly the prototype's value and follows the per-component naming
of `space.accountCardLabelGap`. A name for the unnamed column header is added
only if the **Accessibility check** asks for one, and never shows.

Every **Story** installs its data with `installFakeCategories` and renders
inside a `CategoriesProvider`, composed in this story file. Resting colours
are read inside a `pointer-events: none` container, after checking that the
element does not match `:hover`.

Touches no gate file and nothing under `.claude/`; a step that seems to
need one stops and reports it. The issue-loop's agents write both the code
and its tests (`CLAUDE.md`, Tests).

**RED checks.** Before the RED commit, the RED step runs these four on the
RED state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`

The only findings allowed are those caused by a module or export this
ticket is still to build, or by a part one is still to gain (a parameter, a
prop, a field, a **Channel**; design log I3): the import or part typecheck
cannot find, the untyped values ESLint reports because of it, and
`not-to-unresolvable`. Every other finding is fixed before the commit, and
the RED report lists the ones left.

## Acceptance criteria

- [x] A RED commit adds the **Stories** and fails on them; the RED checks
      pass.
- [x] **Stories**: the 17 samples in order under "17 categories", with their
      swatch colours, kind tags, counts and rules; a count shown as "1.234";
      Cash alone under "1 category" with 0 and 0; Cash's "Built-in" tag and
      its disabled button with its title, every other row's enabled with
      "Delete and merge"; loading (nothing); a failed read (the Snackbar, no
      card).
- [x] The counts' right alignment and the actions column are checked by
      position, never by a computed keyword.
- [x] The **Accessibility check** passes.
- [x] Every value comes from the **Theme**; every style rule has a **Story**
      that fails without it, and a prototype rule that changes nothing
      visible is left out and listed in this ticket's Notes.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `02-table-base-styles.md`
- Blocked by `04-counts.md`
- Blocked by `09-categories-provider.md`

## User stories addressed

- User stories 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 65

## Notes

- `style="font-size: 14px;"` on the prototype's table repeats the 14 px of
  the base styles, so it is left out.
- No other prototype rule is left out.
- The unnamed column's head cell is a `td` with the head-cell styles, not
  the prototype's `th`, and looks the same. The **Accessibility check** asks
  a `th` for text inside it, which an `aria-label` on the cell does not
  give and which the column header must not show.
