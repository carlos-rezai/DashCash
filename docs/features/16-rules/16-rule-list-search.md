---
status: done
---
# RuleList, search

## Parent PRD

`prd.md`

## What to build

The search of RuleList, 1:1 with `RuleList.dc.html` (plan Phase 14, the search;
PRD Implementation Decisions "Renderer components"; design log Q22, Q23, I1).

In `apps/desktop/src/renderer/features/categories/RuleList/`:

- Above the line on the matching, an sm Input with the icon `search` and the
  placeholder "Search pattern or category", as wide as the card. Until
  `17-rule-list-filter.md` it stands there alone, without the prototype's row.
- The table shows the rules whose pattern as stored, or whose category's name,
  contains the query; the query is trimmed and capitals make no difference. An
  empty query shows every rule. A category the list does not hold is not found by
  the word "None".
- The title goes on counting all rules.
- With a query (one that is not empty once trimmed) and no row, the muted 14 px
  line "No rules match “…”." stands below the table, whose head stays, with the
  query as typed.
- The query is not kept across visits.

Every value is a **Theme** token. An accessible name for the Input is added only
if the **Accessibility check** asks for one.

**Read**: `RuleList.tsx` and `RuleList.stories.tsx`, which this ticket extends;
its **Story** of the 13 samples (ticket 12) is the one to follow. The Input's
props in `primitives/Input/Input.tsx`.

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
- [x] **Stories**: the empty Input above the line, with its icon, placeholder and
      width; a query found in a pattern; one found in a category's name; one in
      another case with spaces around it; a query without a row, the head and the
      line with the query as typed, its size and colour; a query of spaces alone
      showing every rule and no line; "none" not finding a rule whose category is
      unknown.
- [x] The title reads "13 rules · one list" in each search of the samples.
- [x] Every style rule has a **Story** that fails without it.
- [x] `npm run verify` is green.

## Notes

Style rules, each removed once:

- The "No rules match" line's `font-size` (14 px): `SearchWithoutMatch` fails.
- Its `color` (muted): `SearchWithoutMatch` fails.

The Input's `size`, `icon`, `placeholder` and full width are held by
`EmptySearch`.

Review fix, the Story written by the GREEN step: `SearchForSpacesWithoutRules`
(no rule, a query of spaces) holds "once trimmed" for the line. With
`needle !== ''` replaced by `query !== ''` it alone fails, at "no line":
"No rules match “   ”." is shown. The other 25 RuleList Stories pass.

Prototype rules left out, from `RuleList.dc.html`:

- `display: flex`, `align-items: center`, `gap: var(--space-3)` and
  `flex-wrap: wrap` on the row around the search and the filter, and `flex: 1`
  and `min-width: 200px` on the element around the Input: until
  `17-rule-list-filter.md` the Input stands alone, without the row.

## Blocked by

- Blocked by `14-rule-list-read-states.md`

## User stories addressed

- User stories 16, 17, 18, 21, 22, 69, 70
