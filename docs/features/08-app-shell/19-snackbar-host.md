---
status: in-progress
---
# SnackbarHost

## Parent PRD

`prd.md`

## What to build

The **Snackbar host** **Component**, 1:1 with `SnackbarHost.dc.html` and
SPEC §3 (plan Phase 18; PRD "Snackbar host", Implementation Decisions
"Layouts and components"; design log Q23, Q28, Q40, Q42), in
`renderer/components/SnackbarHost/` with `SnackbarHost.tsx`,
`SnackbarHost.styles.ts` and `SnackbarHost.stories.tsx` (titled
`Components/SnackbarHost`), exported from `components/index.ts` with its
`SnackbarItem` type.

- `SnackbarItem`: `id`, `tone`, `title`, `message?`, `icon?`, `loading?`,
  `actionLabel?`, `actionIcon?`, `onAction?`, `secondaryLabel?`,
  `onSecondary?`, `dismissOnAction?` (the prototype's item without the
  store's `autoHide`).
- Props: `items: SnackbarItem[]`, `onDismiss(id: string)`, `inline?:
  boolean`.
- Fixed 24 px from the bottom right (z `theme.zIndex.snackbar`, 60),
  400 px wide and at most `100vw − 48px`; the last three items in list
  order, newest at the bottom, 10 px apart; each the existing Snackbar
  (with `loading` passed on) in a wrapper that takes the pointer while the
  host does not. `inline` places the host in the flow instead of fixed.
- The action calls the item's `onAction`, then `onDismiss(id)` unless
  `dismissOnAction` is false; the secondary action calls `onSecondary`,
  then `onDismiss(id)`; close calls `onDismiss(id)`.
- The host is labelled "Notifications"; a role the **Accessibility check**
  needs for the label is added without changing anything visible (Q42).
- No store, no `notify` or `dismiss`, and the App does not render it (Q40).

Every value comes from the **Theme**: reuse an existing token first; a
value the **Theme** lacks (400 px, the 10 px stack gap, 24 px from the
edges) is added with a comment naming `SnackbarHost.dc.html`. Touches no
gate file. The issue-loop's agents write both the code and its tests
(`CLAUDE.md`, Tests).

## Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them.
- [ ] **Stories**: empty; one item; three; more than three (only the
      newest three, newest at the bottom); the action with
      `dismissOnAction` absent and false; the secondary action; close;
      `loading` passed on; inline; the width cap on a window narrower than
      448 px (with `setViewport`); a click on the space around the stack
      reaching the page behind it; the "Notifications" label.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it; a prototype rule that changes nothing
      visible is left out and listed in the Notes.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `04-story-helpers.md` (`setViewport`)

## User stories addressed

- User stories 49, 50, 51, 52, 53, 68
