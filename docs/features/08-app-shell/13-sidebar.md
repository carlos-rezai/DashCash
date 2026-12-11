---
status: done
---
# Sidebar

## Parent PRD

`prd.md`

## What to build

The **Sidebar** **Layout**, 1:1 with `Sidebar.dc.html` and SPEC §3/§4
(plan Phase 13; PRD "Sidebar", Implementation Decisions "Layouts and
components" and "Contract"; design log Q22, Q23, Q25, P1), in
`renderer/layouts/Sidebar/` with `Sidebar.tsx`, `Sidebar.styles.ts` and
`Sidebar.stories.tsx` (titled `Layouts/Sidebar`), built from the existing
Logo, NavItem (with its `compact`) and Icon.

- **Contract** (`packages/contract/src/channels/`, with its test):
  `PAGE_IDS = ['dashboard', 'accounts', 'import', 'compare', 'categories',
  'uncategorised', 'settings'] as const` and `PageId = (typeof
  PAGE_IDS)[number]`.
- Props: `active: PageId`, `version?: string`, `compact?: boolean`,
  `uncategorised: number`, `onNavigate(page: PageId)`,
  `onToggleCompact()`.
- A `nav` labelled "Main". Expanded: 208 px on the sunken ground with a
  right hairline; the full Logo; "Version {version}" under it, aligned with
  the wordmark, only when a non-empty version is given; links Dashboard
  (`dashboard`), Accounts (`wallet`), Import (`upload`), Compare
  (`columns`), Categories (`tags`), the one whose **Page id** is `active`
  marked; the "To do" group, with its kicker and Uncategorised (`inbox`)
  carrying a warning badge of the count, only while `uncategorised` is
  above 0; at the bottom Settings, then the 38 px icon-only toggle,
  `chevronLeft` with "Collapse sidebar" as its title and accessible name,
  with the prototype's hover fill and ink.
- The **Rail** (`compact`): 64 px with the prototype's narrower padding;
  the Logo's mark (28 px), centred; icon-only links with their names as
  tooltips and the count as a corner badge (NavItem's `compact`); the "To
  do" kicker hidden; the toggle `chevronRight` "Expand sidebar", centred.
  Settings and the toggle keep their place at the bottom in both forms.
- The width animates over 180 ms.
- A click on a link calls `onNavigate` with its **Page id**; the toggle
  calls `onToggleCompact()`.

Its **Stories** use two shared test helpers in `renderer/test-support/`,
neither named by the PRD or the plan (design log, Implementation Results,
D6): `takeElementAt(items, index)` (`takeElementAt/`, first built here as
`elementAt`, commit f8613db, renamed in 77f1883), which returns the item at
an index or throws, naming the index, so a **Story** fails at a missing
element; and `stripIds(html)` (`stripIds/`, built in ticket 14, commit
45a44d2), which they use to compare the Logo's markup without its ids. Each
helper has its own **Story**.

Every value comes from the **Theme**: reuse an existing token first; a
value the **Theme** lacks (such as the version line's inset and type, the
180 ms) is added with a comment naming `Sidebar.dc.html`. Every prototype
class state (the toggle's hover, the focus ring) is built and has a
**Story**. Touches no gate file. The issue-loop's agents write both the
code and its tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [x] A RED commit adds the **Contract** test for `PAGE_IDS` and the
      **Stories**, and fails on them.
- [x] `PAGE_IDS` holds exactly the seven **Page ids** in the order above;
      `PageId` is derived from it.
- [x] **Stories**: expanded and **Rail**; with a version, without one, and
      with an empty one (no version line); with uncategorised rows (group
      and badge) and with 0 (no group); each of the five links active and
      Settings active; the **Rail** hides the kicker, shows the mark and the
      corner badge; the toggle's hover rule (read from `:hover`) and focus
      ring (driven by `userEvent.tab()`); every link and the toggle
      reachable by Tab; the toggle's name and icon in both forms; the width
      transition.
- [x] A click on each link reports its **Page id**; the toggle reports once.
- [x] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it; a prototype rule that changes nothing
      visible is left out and listed in the Notes.
- [x] `npm run verify` is green.

## Notes

- Prototype rules left out because they change nothing visible in any state
  the app can reach: the toggle's `font: inherit` and `font-size: 13px` (it
  holds only an icon, no text) and its `gap: 10px` (one child); likewise the
  logo row's `gap: 8px` (one child); the logo row's `align-items: flex-start`
  (its one child, the column, is as high as itself either way); and the
  `box-sizing: border-box` on the nav and the toggle (GlobalStyle already
  sets it on every element).

## Blocked by

- Blocked by `01-year-table-label-check.md` (the convention its
  **Stories** follow)

## User stories addressed

- User stories 26, 27, 28, 29, 30, 31, 32, 33, 68
