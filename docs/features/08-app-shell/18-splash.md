---
status: done
---
# The Splash at start

## Parent PRD

`prd.md`

## What to build

The App opens on the **Splash** for one loader loop (plan Phase 17; PRD
"LoadingOverlay and Splash", Implementation Decisions "App and entry";
design log Q31, A9, P2).

- The App renders the LoadingOverlay as the **Splash** (`variant="splash"`,
  no title, so "Opening your accounts…"). At mount it starts a 1,6 s timer
  and closes the **Splash** when the timer has run. `DashCash.dc.html`'s
  4 s fallback is left out (Q31). The shell renders under the **Splash**
  from the start; waiting for the **User settings** arrives with ticket 22
  (P2).
- The App gets no prop that only tests use (A9): its **Stories** let the
  real timer run and wait for the **Splash** to go with a find whose
  timeout is above 1,6 s. The stories of tickets 15 and 16 wait the same
  way before they act; the tdd-writer updates them in the RED commit.
- `e2e/start-app.spec.ts`, "Start the app", RED in this ticket: it waits
  for the **Splash** (`role="status"` named "Opening your accounts…") to go
  before its shell checks.

The ticket also gave the hook tests in `gates/claudeFolderGuard/claudeFolderGuard.test.ts`
and `gates/dangerousGitGuard/dangerousGitGuard.test.ts` a 15 s timeout under
load (commit 2867237), approved by the human (design log D5). The issue-loop's
agents write both the code and its tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [ ] A RED commit adds the App **Stories** and the "Start the app" change,
      and fails on them.
- [ ] App **Stories** (with the **Fake bridge**, **Today** 26 Oct 2026):
      at start the **Splash** shows the wordmark and "Opening your
      accounts…" as a status; after the real 1,6 s it is gone and the
      Dashboard is shown.
- [ ] End-to-end test for "Start the app" in `e2e/`: it waits for the
      **Splash** to go, then its shell checks pass against the **App
      build**.
- [ ] `npm run verify:full` is green.

## Blocked by

- Blocked by `16-app-version.md`
- Blocked by `17-loading-overlay.md`

## User stories addressed

- User stories 44, 45 (one loader loop)
- User story 64 (after the **Splash**)
- User story 68

## Notes

- No story fails if the splash stays up to about 2.5 s: the stories only
  check it waits at least 1.6 s. And "the shell renders under the splash
  from the start" has no test of its own. For the refactor.
