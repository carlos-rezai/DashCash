---
status: in-progress
---
# The App opens on the stored settings

## Parent PRD

`prd.md`

## What to build

The App reads its **User settings** at start and opens where the user left
it (plan Phase 20, the read half; PRD "Persisted Route and Sidebar
choice", Implementation Decisions "App and entry" and "Renderer IPC";
design log Q31, Q32, Q37, A1, P2, I3).

- `renderer/api/readSettings/readSettings.ts` (with its unit test against a
  stubbed **Bridge**): calls `window.dashcash.invoke('settings:read',
  undefined)` and returns its promise.
- At mount the App reads `app:info` and `settings:read` at once. Nothing
  renders behind the **Splash** until the settings read has settled; then
  the shell renders under it with the stored **Route** and the stored
  **Sidebar choice** as AppShell's `sidebarCompact`, so the **Page** under
  the **Splash** is already the stored one. The **Splash** closes when its
  1,6 s timer has run and the read has settled (P2, Q31, Q32).
- A rejected read leaves the defaults: the Dashboard and the automatic
  **Rail** (no `sidebarCompact`), without an error.
- The App's existing **Stories** answer `settings:read` with `{}`; the
  tdd-writer updates them in the RED commit.

Touches no gate file. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [ ] A RED commit adds the App **Stories** and the `readSettings` unit
      test, and fails on them.
- [ ] `readSettings` returns the **Bridge**'s promise for `settings:read`.
- [ ] App **Stories** (with the **Fake bridge**, **Today** 26 Oct 2026):
      a stored **Route** opens its **Page** with its link marked; a stored
      choice either way sets the form against the width (compact on a wide
      window, expanded on a narrow one, with `setViewport`); the **Splash**
      stays while `settings:read` is pending past 1,6 s and no **Page**
      renders behind it; a rejecting read shows the Dashboard and the
      automatic form.
- [ ] The **Stories** of tickets 15, 16 and 18 still pass.
- [ ] `npm run verify:full` is green.

## Blocked by

- Blocked by `18-splash.md`
- Blocked by `20-settings-read.md`

## User stories addressed

- User stories 45 (until the **User settings** are read), 60, 61, 62 (a
  failed read), 68
