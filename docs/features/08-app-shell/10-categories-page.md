---
status: in-progress
---
# CategoriesPage

## Parent PRD

`prd.md`

## What to build

The Categories **Page**, empty (plan Phase 10; PRD "Empty pages and
Today", Implementation Decisions "Pages"; design log Q24).
`renderer/pages/CategoriesPage/` with `CategoriesPage.tsx` and
`CategoriesPage.stories.tsx` (titled `Pages/CategoriesPage`) renders
PageLayout titled "Categories" with the subtitle "Categories with colour
and usage, and the one rule list that fills them.", verbatim from
`CategoriesPage.dc.html`, and nothing else. It takes no props.

Touches no gate file. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [ ] A RED commit adds the **Story** and fails on it.
- [ ] The **Story** shows the heading "Categories" and the subtitle
      verbatim from `CategoriesPage.dc.html`.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `05-page-layout.md`

## User stories addressed

- User story 24 (Categories), 68

## Notes

- Left out until their features: the column grid, the CategoryList (10)
  and the RuleList (11). A grid without its cards changes nothing visible
  (`CLAUDE.md`, Design).
