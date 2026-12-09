---
status: in-progress
---
# The App version under the logo

## Parent PRD

`prd.md`

## What to build

The App reads the **App version** through the **Bridge** and shows it in
the **Sidebar** (plan Phase 15, the version line; PRD "App",
Implementation Decisions "App and entry" and "Renderer IPC"; design log
Q37, Q38, A6, I1).

- `renderer/types/`: a declaration of `window.dashcash: DashCashBridge`
  from the **Contract**.
- `renderer/api/readAppInfo/readAppInfo.ts` (with its unit test against a
  stubbed **Bridge**): calls `window.dashcash.invoke('app:info',
  undefined)` and returns its promise; the caller handles a rejection.
- The App reads `app:info` once at mount and passes the version to
  AppShell. A rejected read leaves the version out, without an error and
  without a version line.
- The App's **Stories**, ticket 15's included, install the **Fake bridge**
  (ticket 04), answering `app:info` with an invented version; the
  tdd-writer updates ticket 15's stories in the RED commit.
- `e2e/start-app.spec.ts`, "Start the app", RED in this ticket: with the
  **Sidebar** expanded (pressing "Expand sidebar" first when it starts as
  a **Rail**, A6), the `nav` shows "Version" with the desktop manifest's
  version.

Touches no gate file. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [ ] A RED commit adds the App **Stories**, the `readAppInfo` unit test
      and the "Start the app" change, and fails on them.
- [ ] `readAppInfo` returns the **Bridge**'s promise for `app:info`.
- [ ] App **Stories** (with the **Fake bridge**, **Today** 26 Oct 2026):
      the version line "Version {version}" under the logo; a rejecting
      `app:info` shows no version line and no error; the stories of
      ticket 15 still pass.
- [ ] End-to-end test for "Start the app" in `e2e/`: the version line with
      the desktop manifest's version, whatever the screen's width; it
      passes against the **App build**.
- [ ] `npm run verify:full` is green.

## Blocked by

- Blocked by `04-story-helpers.md` (the **Fake bridge**)
- Blocked by `15-app-in-the-window.md`

## User stories addressed

- User stories 39 (the version under the logo), 41
- User story 64 (the version line)
- User story 68
