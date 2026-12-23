---
status: in-progress
---
# The flaky end-to-end gate test

## What to build

`docs/feature-checklist.md` listed "the flaky end-to-end gate test from 05
ticket 11" for later. That ticket has no note of how it failed. The file is
`gates/endToEnd/endToEnd.test.ts`; its slow cases start Node processes in a
sample tree, with a limit of 60 s, and the whole file took 26 s in a full run of
`npm test` on 2026-12-23.

First find out:

- Read the git history and the CI runs of feature 05 for a failure of this file.
- Run the file at least 20 times alone and at least 10 times under load beside
  the other gate tests; note every failure with its message, and the slowest
  time of each case.

Then, by what was found:

- **A cause:** fix it where it is, not with a retry, a skip or a longer limit.
  Write the test or the temporary break that shows the cause first. A longer
  limit is allowed only if the Notes show that the time is needed.
- **No failure:** change nothing in the gate file. The Notes record the runs, and
  the ticket is done.

This ticket approves exactly one gate file, `gates/endToEnd/endToEnd.test.ts`.
No assertion becomes weaker.

## Acceptance criteria

- [x] The Notes hold the runs: how many, alone and under load, the failures and
      the slowest times.
- [x] With a cause: it is named, shown, and gone after the fix in the same
      number of runs. Without one: the gate file is unchanged.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `04-hook-tests-in-one-process.md` (it changes the load)

## Notes

No failure was seen, so `gates/endToEnd/endToEnd.test.ts` is unchanged and no
cause is named. How the file once failed stays unknown.

### History

- The file has four commits (features 04, 05 and 06), none of which says it
  fixes a failure. Its 60 s limits were there when 05 ticket 11 was committed.
- 05 ticket 11 has no Notes and no word of a failure, and its commits left the
  file alone. The row in `docs/feature-checklist.md` came a day later
  (commit 44d6ff5) and gives no message either.
- CI, feature 05: the 21 runs listed for `feat/05-gate-maintenance` and the 10
  for `refactor/05-gate-maintenance` all succeeded at the first attempt.
- CI, all 690 runs listed on 2026-12-23: the logs of the failed steps of all 53
  unsuccessful runs were still there, and of the one failed earlier attempt
  of a rerun. None shows this file failing; every one that reports the file
  shows its 35 tests passing. The logs of successful runs were not read.
- A failure in a local run would not show in any of this.

### Runs

Windows, 16 logical processors, Node 24.24.0, coverage on as in `npm test`,
with the user's dev app and Storybook running beside them.

| Series | Command | Runs | Failures | File time |
| --- | --- | --- | --- | --- |
| alone | `vitest run gates/endToEnd/endToEnd.test.ts` | 20 | 0 | 10.6 to 11.1 s |
| under load | `vitest run gates` | 10 | 0 | 10.0 to 14.7 s |

No other gate test failed in the ten runs under load. The load is the gate
tests only, lighter than `npm test`.

### Slowest time of each case

| Case | Alone | Under load | CI, failed runs | Limit |
| --- | --- | --- | --- | --- |
| lints `e2e/start-app.spec.ts` with type information | 8715 ms | 11048 ms | 27630 ms | 60 s |
| lists neither quarantined test in a subfolder | 496 ms | 1025 ms | not compared | 60 s |
| sets grepInvert to the patterns of the Quarantine | 334 ms | 838 ms | not compared | 60 s |
| sets grepInvert to an empty list | 325 ms | 663 ms | not compared | 60 s |
| throws when the Quarantine is missing | 317 ms | 625 ms | not compared | 60 s |
| throws when the Quarantine is not JSON | 324 ms | 523 ms | not compared | 60 s |
| throws when the Quarantine is not an array | 321 ms | 499 ms | not compared | 60 s |
| throws when an entry is malformed | 324 ms | 451 ms | not compared | 60 s |
| lints `playwright.config.ts` with type information | 155 ms | 119 ms | not compared | 60 s |
| typechecks the config and `e2e/` in the root project | 19 ms | 28 ms | not compared | 60 s |
| downloads no browser, the two `package.json` cases | 1 ms | 1 ms | not compared | 60 s |
| allows the script, three cases | under 1 ms | under 1 ms | not compared | 60 s |
| rejects the script, eleven cases | under 1 ms | under 1 ms | not compared | 60 s |
| the seven config cases and two Quarantine cases | 3 ms | 3 ms | not compared | 5 s |

The slowest case is not one that starts a Node process but the first typed
lint. No limit is close in any run seen.
