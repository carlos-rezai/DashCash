---
status: in-progress
---
# PageLayout

## Parent PRD

`prd.md`

## What to build

The PageLayout **Layout**, 1:1 with `PageLayout.dc.html` (plan Phase 5;
PRD "PageLayout", Implementation Decisions "Layouts and components";
design log Q21, Q23, Q27), in `renderer/layouts/PageLayout/` with
`PageLayout.tsx`, `PageLayout.styles.ts` and `PageLayout.stories.tsx`
(titled `Layouts/PageLayout`); `layouts/` gets no barrel.

- Props: `title?`, `subtitle?`, `primaryAction?: { label: string; icon?:
  IconName; onClick: () => void }`, `children`.
- A column with `--space-6` gaps (`theme.space.space6`): the existing
  PageHeader with the title and subtitle, only when the title is
  non-empty; inside it, when `primaryAction` is given, a primary Button
  with its label, optional icon and click handler; then the children.
- An empty title or subtitle counts as absent (`CLAUDE.md`, Design): an
  empty title renders no header.

Every value comes from the **Theme**. Touches no gate file. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them.
- [ ] **Stories**: title and subtitle; title only; no title (no header);
      an empty title (no header); an empty subtitle (none shown); a primary
      action with and without icon, whose click reaches the handler; the
      children below the header, `--space-6` apart.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it; a prototype rule that changes
      nothing visible is left out and listed in the Notes.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `01-year-table-label-check.md` (the convention its
  **Stories** follow)

## User stories addressed

- User stories 19, 20, 21, 68
