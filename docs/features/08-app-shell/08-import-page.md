---
status: in-progress
---
# ImportPage

## Parent PRD

`prd.md`

## What to build

The Import **Page**, empty (plan Phase 8; PRD "Empty pages and Today",
Implementation Decisions "Pages"; design log Q24).
`renderer/pages/ImportPage/` with `ImportPage.tsx` and
`ImportPage.stories.tsx` (titled `Pages/ImportPage`) renders PageLayout
titled "Import" with the subtitle "Bring in a bank CSV. Duplicates are
skipped, rows without a category never block the import.", verbatim from
`ImportPage.dc.html`, and nothing else. It takes no props.

Touches no gate file. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [ ] A RED commit adds the **Story** and fails on it.
- [ ] The **Story** shows the heading "Import" and the subtitle verbatim
      from `ImportPage.dc.html`.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `05-page-layout.md`

## User stories addressed

- User story 24 (Import), 68

## Notes

- Left out until their features: the ImportWizard (12, 13, 14), the
  ImportedFiles (16), and the props `initialStep`, `initialAccount` and
  `onNavigate(page)` that `ImportPage.dc.html` takes.
