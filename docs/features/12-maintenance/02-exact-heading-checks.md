---
status: open
---
# Exact heading checks in the Import and Dashboard end-to-end tests

## What to build

`getByRole('heading', { name })` matches a heading that only contains the
name. 11-accounts' refactor step 22 made the Accounts check exact; these four
follow, each with `exact: true`:

- `e2e/reopen-last-page.spec.ts`: "the Import Page before the relaunch" and
  "the Import heading after the relaunch".
- `e2e/start-app.spec.ts`: the Dashboard heading's visibility check, and the
  same heading's locator whose computed style is read.

Only these two specs change. The app is right today, so there is no RED
commit: the tests are proven by a temporary break instead (`CLAUDE.md`,
Tests). Each of the four is shown to fail by itself, so a check that stops
the test before a later one is bypassed for the later one's proof:

1. Before the change, temporarily title the ImportPage "Import overview" and
   the DashboardPage "Dashboard overview", run `npm run build`, and show that
   the unchanged heading checks pass.
2. After the change, the same break makes each of the four fail.
3. Restore everything, rebuild, and the end-to-end tests pass.

No gate file changes.

## Acceptance criteria

- [ ] All four heading locators have `exact: true`; nothing else in the two
      specs changes.
- [ ] The Notes record, per check, the temporary break and the result before
      and after the change.
- [ ] The reviewer has repeated at least one temporary break, and restored it
      with `git status --porcelain` empty.
- [ ] `npm run verify:full` is green.

## Blocked by

None — can start immediately.
