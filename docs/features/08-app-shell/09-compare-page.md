---
status: in-progress
---
# ComparePage

## Parent PRD

`prd.md`

## What to build

The Compare **Page**, empty (plan Phase 9; PRD "Empty pages and Today",
Implementation Decisions "Pages"; design log Q24).
`renderer/pages/ComparePage/` with `ComparePage.tsx` and
`ComparePage.stories.tsx` (titled `Pages/ComparePage`) renders PageLayout
titled "Compare" with the subtitle "Spending per category, side by side.
Only variable spending can be saved on.", verbatim from
`ComparePage.dc.html`, and nothing else. It takes no props.

Touches no gate file. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [ ] A RED commit adds the **Story** and fails on it.
- [ ] The **Story** shows the heading "Compare" and the subtitle verbatim
      from `ComparePage.dc.html`.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `05-page-layout.md`

## User stories addressed

- User story 24 (Compare), 68

## Notes

- Left out until its feature: the CompareTable (20).
