---
status: done
---
# AppShell

## Parent PRD

`prd.md`

## What to build

The **App shell** **Layout**, 1:1 with `AppShell.dc.html` and SPEC §3
(plan Phase 14; PRD "App shell", Implementation Decisions "Layouts and
components"; design log Q23, Q26, A1), in `renderer/layouts/AppShell/`
with `AppShell.tsx`, `AppShell.styles.ts` and `AppShell.stories.tsx`
(titled `Layouts/AppShell`).

- Props: `active: PageId`, `uncategorised: number`, `onNavigate(page:
  PageId, accountId?: string)`, `height?: string` (default `100vh`),
  `children`, `version?: string`, `sidebarCompact?: boolean`,
  `onSidebarCompactChange(compact: boolean)`. It passes `active`,
  `version`, `uncategorised` and `onNavigate` to the **Sidebar**.
- Layout: a grid that always reserves only the 64 px **Rail**, on the
  page ground with the body font; the **Sidebar** absolutely positioned on
  top (z `theme.zIndex.sidebar`), 208 px with `--shadow-lg` when expanded,
  so it overlays the content and never moves it; width and shadow animate
  over 180 ms; the main column scrolls on its own with
  `overflow-anchor: none`; its content column is centred, at most 1320 px
  wide, padding 24 / 24 / 48 px; `min-height` 600 px; height from
  `height`.
- The **Sidebar**'s form (A1): without a **Sidebar choice** it is a
  **Rail** while the window is narrower than 1200 px and follows resizes;
  the choice is seeded from `sidebarCompact` once, at mount (a later change
  of the prop does not move it); the toggle makes the opposite of the form
  shown the choice, which then holds against any width, and reports it
  through `onSidebarCompactChange(compact)`.
- A change of `active` sets the main column's `scrollTop` to 0.

Its **Stories** size the window with `setViewport` (ticket 04). They also
use `stripIds(html)` in `renderer/test-support/stripIds/`, built in this
ticket (commit 45a44d2) and not named by the PRD or the plan (design log,
Implementation Results, D6): it removes the ids and the `url(#…)` references
to them from markup, so two renders of the Logo, whose clip path is named
with `useId`, compare equal. Ticket 13's **Sidebar** **Stories** use it too.
The helper has its own **Story**. Every value
comes from the **Theme**: reuse an existing token first; a value the
**Theme** lacks (the 1320 px content width, the 600 px minimum height, the
48 px bottom padding, the 1200 px window width) is added with a comment
naming `AppShell.dc.html`. Touches no gate file. The issue-loop's agents
write both the code and its tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them.
- [ ] **Stories**: wider and narrower than 1200 px without a choice; a
      resize across 1200 px switches the form; a stored choice either way
      (`sidebarCompact` true on a wide window, false on a narrow one) holds
      against the width; the toggle sets and reports the choice, which then
      holds across a resize; the expanded **Sidebar** overlays the content
      (the content's left edge does not move) with the shadow; the width
      and shadow transitions; the main column scrolls and resets to the top
      when `active` changes; the content column's width cap, centring and
      padding; `overflow-anchor: none`; the minimum height; a given
      `height` and the default.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it; a prototype rule that changes nothing
      visible is left out and listed in the Notes.
- [ ] `npm run verify` is green.

## Notes

- `<main>` carries `tabIndex={0}`, which the prototype lacks: a scrollable
  main column must be reachable by keyboard (axe
  `scrollable-region-focusable`), and the global `:focus-visible` ring shows
  only on keyboard focus; the prototype is mouse-only. Set by the human
  (design log, Implementation Results, D2).
- Left out, as they change nothing visible in any state the app can reach:
  `display: flex; flex-direction: column` on the Sidebar's layer (the
  **Sidebar** fills it with `height: 100%`, and its `flex: 1` / `min-height: 0`
  have no effect outside a flex parent), `min-width: 0` on `<main>` (`<main>`
  scrolls itself with `overflow: auto`, so its minimum width is 0 anyway),
  `left: 0` on the Sidebar's layer (an absolutely positioned grid child
  already starts at the grid's left content edge), `color: theme.color.text`
  on the shell (GlobalStyle already sets it on `html, body`) and
  `box-sizing: border-box` on the content column (GlobalStyle gives every
  element `border-box`).

## Blocked by

- Blocked by `04-story-helpers.md` (`setViewport`)
- Blocked by `13-sidebar.md`

## User stories addressed

- User stories 34, 35, 36, 37, 38, 68
