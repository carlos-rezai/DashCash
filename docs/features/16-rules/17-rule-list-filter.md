---
status: in-progress
---
# RuleList, filter

## Parent PRD

`prd.md`

## What to build

The filter of RuleList and the row it shares with the search, 1:1 with
`RuleList.dc.html` (plan Phase 14, the filter; PRD Implementation Decisions
"Renderer components"; design log Q22, Q23, I1).

In `apps/desktop/src/renderer/features/categories/RuleList/`:

- A row that wraps, gap `--space-3`, its items centred: the search Input of
  ticket 16, growing from at least 200 px, then the sm Segmented "All", "Exact",
  "Contains", "All" selected at first.
- "Exact" and "Contains" show only the rules with that **Rule match**; the search
  applies as well. The title goes on counting all rules.
- A filter that leaves no row while the query is empty shows the table's head
  alone, without the line "No rules match".
- The filter is not kept across visits.

Every value is a **Theme** token; the 200 px is a new one, named after the
component. A rule that changes nothing visible is left out and listed in this
ticket's Notes.

**Read**: `RuleList.tsx` and `RuleList.stories.tsx`, which this ticket extends;
the search **Stories** of ticket 16 are the ones to follow. The Segmented's props
in `primitives/Segmented/Segmented.tsx`.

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

- [ ] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [ ] **Stories**: the three options in order with "All" selected; "Exact" alone,
      "Contains" alone, and back to "All"; filter and search together, with a row
      and without one (the line); a filter without a row and without a query, the
      head alone; the title unchanged in each.
- [ ] Checked by position: the gap between Input and Segmented, the Input taking
      the rest of the row, both centred on one line, the Input's 200 px at least
      and the Segmented below it in a narrow card.
- [ ] Every style rule has a **Story** that fails without it; ticket 16's
      **Stories** change only where they pin the Input at the card's full width.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `16-rule-list-search.md`

## User stories addressed

- User stories 19, 20, 22, 69, 70
