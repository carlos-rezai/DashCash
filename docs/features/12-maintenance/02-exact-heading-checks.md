---
status: done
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

- [x] All four heading locators have `exact: true`; nothing else in the two
      specs changes.
- [x] The Notes record, per check, the temporary break and the result before
      and after the change.
- [x] The reviewer has repeated at least one temporary break, and restored it
      with `git status --porcelain` empty.
- [x] `npm run verify:full` is green.

## Blocked by

None — can start immediately.

## Notes

The temporary break, the same for all four checks: `title="Import overview"` in
`ImportPage.tsx` and `title="Dashboard overview"` in `DashboardPage.tsx`,
followed by `npm run build`. With the unchanged specs both tests passed against
this build, so none of the four checks noticed the wrong heading.

| Check | Break | Before the change | After the change |
| --- | --- | --- | --- |
| 1. `reopen-last-page`, "the Import Page before the relaunch" | "Import overview" | passes | fails, heading not found |
| 2. `reopen-last-page`, "the Import heading after the relaunch" | "Import overview", with `exact: true` taken off check 1 | passes | fails, heading not found |
| 3. `start-app`, the Dashboard heading's visibility | "Dashboard overview" | passes | fails, heading not found |
| 4. `start-app`, the locator whose computed style is read | "Dashboard overview", with `exact: true` taken off check 3 | passes | fails, test timeout waiting for the heading in `locator.evaluate` |

To reach checks 2 and 4, the `exact: true` of the earlier check in the same test
was temporarily removed. Afterwards both options and both titles were restored,
the app was rebuilt, and all end-to-end tests passed.

The reviewer repeated the breaks of checks 1 and 2 with the same results, and
restored them.
