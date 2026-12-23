---
status: open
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

- [ ] The Notes hold the runs: how many, alone and under load, the failures and
      the slowest times.
- [ ] With a cause: it is named, shown, and gone after the fix in the same
      number of runs. Without one: the gate file is unchanged.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `04-hook-tests-in-one-process.md` (it changes the load)
