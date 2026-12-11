---
status: done
---
# Reopen on the last page

## Parent PRD

`prd.md`

## What to build

The App stores the **Route** and the **Sidebar choice**, so DashCash
reopens where the user left it (plan Phase 20, the write half and the
**User flow**; PRD "Persisted Route and Sidebar choice", Implementation
Decisions "App and entry", "Renderer IPC" and "End-to-end"; design log
Q37, Q41, A6, A7, A8, I3).

- `renderer/api/writeSettings/writeSettings.ts` (with its unit test
  against a stubbed **Bridge**): calls `window.dashcash.invoke(
  'settings:write', settings)` and returns its promise.
- Navigating writes exactly `{ route }` with the new **Route**; AppShell's
  `onSidebarCompactChange(compact)` writes exactly `{ sidebarCompact }`.
  A rejected write is ignored: nothing visible changes and no error shows.
- `e2e/test-support/appFixture/`: the **App fixture** gains `relaunch():
  Promise<{ app, window }>`, which closes the running app and launches the
  **App build** again with the same environment and **Data folder**;
  teardown closes whichever app runs last, then deletes the folder, so
  "Start the app"'s closing checks still hold (A7).
- `e2e/reopen-last-page.spec.ts`, "Reopen on the last page", RED in this
  ticket: after the **Splash** has gone, click Import, press the
  **Sidebar** toggle once and note the form it chose (A6), relaunch on the
  same **Data folder**, wait for the **Splash** to go, and expect the
  Import heading, the Import link marked current, and the chosen form. The
  test asserts no date (A8).

Touches no gate file: `e2e/` and the **App fixture** are not gate files;
a change that needs `playwright.config.*` stops the builder, who reports
it. The issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [x] A RED commit adds the App **Stories**, the `writeSettings` unit test
      and the new **End-to-end test**, and fails on them.
- [x] `writeSettings` returns the **Bridge**'s promise for
      `settings:write` with the settings it is given.
- [x] App **Stories** (with the **Fake bridge**): a click on a link and a
      press of the toggle record `settings:write` requests with exactly
      `{ route }` and `{ sidebarCompact }`; a rejecting write changes
      nothing visible and shows no error.
- [x] `relaunch` keeps the environment and the **Data folder**; teardown
      closes the last app, then deletes the folder; "Start the app"'s
      closing checks still hold.
- [x] End-to-end test for "Reopen on the last page" in `e2e/`
      (`e2e/reopen-last-page.spec.ts`); it and "Start the app" pass against
      the **App build**.
- [x] `npm run verify:full` is green.

## Blocked by

- Blocked by `21-settings-write.md`
- Blocked by `22-open-on-stored-settings.md`

## User stories addressed

- User stories 60, 61, 62 (a failed write), 63, 68

## Notes

- The comment around lines 108-110 of `e2e/reopen-last-page.spec.ts`
  suggests one read is enough, though the test polls. For the refactor.
