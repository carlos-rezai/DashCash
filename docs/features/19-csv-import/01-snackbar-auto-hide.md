---
status: done
---
# Snackbars that hide themselves

## Parent PRD

`prd.md`

## What to build

`notify` of `useSnackbars` takes an optional `autoHide` in milliseconds, after
which that snackbar goes by itself (plan Phase 1; PRD Implementation Decisions
"Shared helpers and base styles"; design log Q35). Nothing in the app passes it
yet: `73-wizard-success-snackbar.md` does. The delay is injectable, by correction C8
(design log, "Corrections by the human", and E11), which wins over the PRD and the
plan.

In `apps/desktop/src/renderer/hooks/useSnackbars/useSnackbars.tsx`:

- The store's `SnackbarItem` gains `autoHide?: number`, with a comment like its
  neighbours.
- `SnackbarsProvider` gains the optional prop `startTimer: (run: () => void, delay:
  number) => () => void`: it runs `run` once after the delay and returns a function
  that stops it. The default uses the browser's `setTimeout` and `clearTimeout`; the
  App passes nothing.
- After its delay the snackbar with that id, and only that one, is dismissed, as
  store.js's `notify` does it. One that replaced it under the same key has its own
  timer, or none.
- Without `autoHide` nothing changes and no timer starts. A timer of a snackbar that
  is gone, and one left when the provider goes, is stopped.

`apps/desktop/src/renderer/test-support/holdTimers/holdTimers.ts`, with its
**Stories**, in the manner of `holdAnswer`: `holdTimers()` returns a `startTimer` that
waits for nothing and the list of what it was given, each with its `delay`, a `run`
the **Story** calls and whether it was stopped.

No **Story** waits for a time to pass, but for one of the default timer, with an
`autoHide` of a few milliseconds.

**Read**: `notify` in `docs/design/prototype/lib/store.js` (grep `notify(t)`);
`holdAnswer.ts` and its **Stories** in
`apps/desktop/src/renderer/test-support/holdAnswer/`; `useSnackbars.stories.tsx` beside
the hook, which this ticket extends; follow its `SameKeyReplaces` and `DismissRemoves`.

Touches no gate file and nothing under `.claude/`. The issue-loop's agents write
both the code and its tests (`CLAUDE.md`, Tests). **Stop and report**, without a
workaround, when a step seems to need a gate file or a change under `.claude/`,
when a failing test looks wrong, or when **Verify** fails outside this ticket's
files.

**RED checks.** Before the RED commit, the RED step runs these five on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`
- `npm run test:stories`, the full story suite

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: what typecheck cannot find, the
untyped values ESLint reports because of it, `not-to-unresolvable`, and in the
story suite this ticket's own new **Stories** and files that cannot load because
of such an import. Every other finding is fixed before the commit, and the RED
report lists the ones left.

## Acceptance criteria

- [x] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [x] **Stories**, with held timers: the timer gets exactly the `autoHide` given; the
      snackbar shows until it runs and is gone after it; only the timed one goes while
      others stay; one without `autoHide` starts no timer.
- [x] **Stories**, replaced by key: the old one's timer is stopped, and the new one
      goes only with its own; a new one without `autoHide` stays.
- [x] **Stories**: a snackbar dismissed by hand, and the provider gone, each stop the
      timer.
- [x] **Story**: with the default timer and a few milliseconds the snackbar goes.
- [x] The existing **Stories** of `useSnackbars` and `useSettleWrite` are unchanged
      and green.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify:full` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 53, 77, 78

## Notes

- Each timer is held by a component inside the hook's module that renders nothing
  and is mounted while its snackbar is shown: every way a snackbar goes, and the
  provider's end, stop the timer without a list of timers to keep.
- An `autoHide` of 0 starts no timer, as `notify` in store.js tests the value for
  truth. No **Story** covers 0: nothing passes it.
- The RED **Stories** could not load without `holdTimers.ts`, so the build saw the
  assertions fail by breaking the code on purpose, one change at a time, and
  restoring it.
