---
status: in-progress
---
# UncategorisedPage

## Parent PRD

`prd.md`

## What to build

The Uncategorised **Page**, empty (plan Phase 11; PRD "Empty pages and
Today", Implementation Decisions "Pages"; design log Q24).
`renderer/pages/UncategorisedPage/` with `UncategorisedPage.tsx` and
`UncategorisedPage.stories.tsx` (titled `Pages/UncategorisedPage`) renders
PageLayout titled "Uncategorised" with the subtitle "Rows saved without a
category during import, across all accounts.", verbatim from
`UncategorisedPage.dc.html`, and nothing else. It takes no props. It is
built now because a stored **Route** can hold its **Page id**.

Touches no gate file. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [ ] A RED commit adds the **Story** and fails on it.
- [ ] The **Story** shows the heading "Uncategorised" and the subtitle
      verbatim from `UncategorisedPage.dc.html`.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `05-page-layout.md`

## User stories addressed

- User story 24 (Uncategorised), 68

## Notes

- Left out until its feature: the UncategorisedList (15).
