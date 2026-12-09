---
status: in-progress
---
# AccountsPage

## Parent PRD

`prd.md`

## What to build

The Accounts **Page** in its list state, empty (plan Phase 7; PRD "Empty
pages and Today", Implementation Decisions "Pages"; design log Q24).
`renderer/pages/AccountsPage/` with `AccountsPage.tsx` and
`AccountsPage.stories.tsx` (titled `Pages/AccountsPage`) renders
PageLayout titled "Accounts" with the subtitle "Each account has a balance
today, a type that decides its projection, and an optional monthly goal.",
verbatim from `AccountsPage.dc.html`, and nothing else. It takes no props.

Touches no gate file. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [ ] A RED commit adds the **Story** and fails on it.
- [ ] The **Story** shows the heading "Accounts" and the subtitle verbatim
      from `AccountsPage.dc.html`.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `05-page-layout.md`

## User stories addressed

- User story 24 (Accounts), 68

## Notes

- Left out until their features: the AccountList (09), the detail state
  with AccountDetail and its untitled PageLayout (17), and the props
  `accountId` and `onNavigate(page, accountId?)` that `AccountsPage.dc.html`
  takes.
