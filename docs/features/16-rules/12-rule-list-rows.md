---
status: done
---
# RuleList, the card and its rows

## Parent PRD

`prd.md`

## What to build

RuleList's card and table, 1:1 with `RuleList.dc.html` (plan Phase 11, the rows;
PRD Implementation Decisions "Renderer components"; design log Q22, Q24, I1).

`apps/desktop/src/renderer/features/categories/RuleList/` with `RuleList.tsx`,
`RuleList.styles.ts` and `RuleList.stories.tsx` (titled `Features/RuleList`). No
props; it reads `useRules()` and `useCategories()`.

- A Card, padding `lg`, kicker "Rules", title
  `describeCount(count, 'rule', 'rules')` followed by " · one list".
- The muted 13 px line "Matching runs on the normalised merchant name (lower
  case, legal suffixes and reference numbers removed). For PayPal and Klarna it
  uses the purpose text."
- The table on `styles/table`, one row per rule in list order:

  | Column | Content |
  | --- | --- |
  | Match, 90 px | Tag with `RULE_MATCH_LABELS[match]`, accent for `exact`, outline for `contains` |
  | Pattern | the pattern as stored, tabular figures |
  | Field | `RULE_FIELD_LABELS[field]`, muted |
  | Category | Swatch 10 px in `theme.color.category[colour]`, 8 px gap, the name |
  | Hits | the shared `CountCell`, muted, `formatCount` |

- A category the list does not hold reads "None" with a transparent swatch.
- Left to the next tickets: the **Built-in rule**'s Tag and the column of
  buttons (13), the two read states (14), search and filter (16, 17). Until 14
  RuleList shows whatever rules the hook holds, whatever the status. It is on no
  page until 15.

Every value is a **Theme** token: an existing one that fits is reused; a new one
holds exactly the prototype's value and is named after the component
(`categoryListSwatchGap` is the example). The prototype's `font-size: 14px` on
the table repeats the base style and is left out; list it, and any other rule
that changes nothing visible, in this ticket's Notes.

Every **Story** installs its data with `installFakeCategories` and
`SAMPLE_RULES`, inside a `CategoriesProvider` composed in this story file.
Resting colours are read inside a `pointer-events: none` container, after
checking that the element does not match `:hover`.

**Read**: `RuleList.dc.html`, `CategoryList.tsx` and `CategoryList.styles.ts`.
Follow, named parts only since the file is over 1.000 lines long,
`CategoryList.stories.tsx`'s `renderList`, `rowsOf`, `expectRestingColour`,
`expectTextAtRight`, `SeventeenCategories`, `Columns` and `LargeCounts`.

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

- [x] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [x] **Stories**: the 13 samples in order under "13 rules · one list", with the
      line, the five column names and, per row, every text, tag tone and swatch
      colour; one rule under "1 rule · one list"; none, "0 rules · one list"
      above the head alone; hits of 1.234; a rule whose category the list does
      not hold.
- [x] The 90 px Match column, the 8 px between swatch and name and the hits' right
      edge are checked by position; the row's tint by its `:hover` rule.
- [x] RuleList takes no props; every value comes from the **Theme**; every style
      rule has a **Story** that fails without it; the **Accessibility check**
      passes.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `04-table-count-cell-and-buttons.md`
- Blocked by `11-use-rules-hook.md`

## User stories addressed

- User stories 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 69, 70

## Notes

Prototype rules of `RuleList.dc.html` left out because they change nothing
visible:

- `font-size: 14px` on the table: the base table style already sets it.
- The box around the pattern (`display: flex`, `align-items: center`,
  `gap: 6px`, `flex-wrap: wrap`): with the pattern alone in it, nothing moves.
  It holds the **Built-in rule**'s Tag, so it comes with ticket 13.
