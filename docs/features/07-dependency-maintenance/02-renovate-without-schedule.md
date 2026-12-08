---
status: done
---
# Renovate without a schedule

## Parent PRD

`prd.md`

## What to build

Renovate opens its **Renovate PRs** on any hosted run, throttled only by
the 14-day **Release age** (plan Phase 2; PRD "Renovate"; design log
Q17–Q21, A3). This supersedes 05's D1 and 02's Q37; both logs stay as
written.

- `gates/renovate/renovate.test.ts`, RED first:
  - the sample config loses its root `schedule` and gets lockfile
    maintenance `["at any time"]`, and has no violations;
  - a root `schedule` of `["on monday"]`, `["at any time"]` or `[]`, a
    `schedule` in a package rule and one in `vulnerabilityAlerts` each fail
    with `no schedule is allowed; Renovate runs at any time`;
  - a lockfile maintenance `schedule` of `["on monday"]`,
    `["before 4am on monday"]`, `["at any time", "on monday"]`, `[]` and a
    missing one each fail with
    `lockFileMaintenance schedule must be ["at any time"]`;
  - the committed-config test expects no root `schedule` and lockfile
    maintenance `["at any time"]`, replacing "runs on all of Monday";
  - the old Monday cases and the test's `SCHEDULE` constant go; the
    `minimumReleaseAge` and `timezone` cases stay unchanged.

  RED: the committed `renovate.json` still holds `["on monday"]` at the
  root and in `lockFileMaintenance`.
- `renovate.json`: the root `schedule` goes; `lockFileMaintenance.schedule`
  becomes `["at any time"]`. `minimumReleaseAge: "14 days"`,
  `timezone: "Europe/Berlin"`, the presets, `lockFileMaintenance.enabled`,
  every **Commit-message part** and every **Hold rule** stay as they are.
- `gates/renovate/renovate.ts`: `findRenovateViolations(config,
  commitConfig, nodeVersion)` keeps its signature. The `SCHEDULE` constant
  and the two "all of Monday" checks go. Two new checks:
  - every object of the config, at any depth, except the root's
    `lockFileMaintenance` object, that has a `schedule` key fails with
    `no schedule is allowed; Renovate runs at any time` (A3; the walk the
    module already uses for `commitBody` and `automerge`);
  - a `lockFileMaintenance` object whose `schedule` is not exactly
    `["at any time"]`, missing included, fails with
    `lockFileMaintenance schedule must be ["at any time"]`.

  The `minimumReleaseAge` and `timezone` checks stay as they are.
- The module's and the test's header comments say "no schedule, lockfile
  maintenance at any time" instead of "all of Monday".

This ticket is the approval to change exactly `gates/renovate/renovate.ts`
and `gates/renovate/renovate.test.ts`. `renovate.json` is not a gate file
(02, Q49).

## Acceptance criteria

- [x] A RED commit changes the Renovate gate test, and the committed-config
      test fails on the root `schedule` and on lockfile maintenance's
      `["on monday"]`; it passes after the change.
- [x] The sample config without a root `schedule` and with lockfile
      maintenance `["at any time"]` has no violations.
- [x] A root `schedule` of `["on monday"]`, `["at any time"]` or `[]`, a
      `schedule` in a package rule and one in `vulnerabilityAlerts` each
      fail with `no schedule is allowed; Renovate runs at any time`.
- [x] A lockfile maintenance `schedule` of `["on monday"]`,
      `["before 4am on monday"]`, `["at any time", "on monday"]`, `[]` and
      a missing one each fail with
      `lockFileMaintenance schedule must be ["at any time"]`.
- [x] The old Monday cases and the Monday constant are gone; the
      `minimumReleaseAge` and `timezone` checks and their cases are
      unchanged.
- [x] `renovate.json` has no root `schedule` and lockfile maintenance
      `["at any time"]`; `minimumReleaseAge`, `timezone`, the presets,
      `lockFileMaintenance.enabled`, every **Commit-message part** and
      every **Hold rule** are unchanged.
- [x] `findRenovateViolations` keeps its signature, and every new
      assertion is shown failing without its change.
- [x] The ticket's Notes list the manual check after the merge (the next
      hosted Renovate run opens its PRs on a day other than Monday, the
      lockfile maintenance PR included) and the expiries to watch
      (GHSA-g3hv-75wg-m249 on 2027-01-31, the qs entries on 2027-02-05,
      the three new ones on the date ticket 01's Notes record).
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `01-resolve-open-advisories.md` (`check:audit` runs in
  **Verify**, so no ticket ends green before the **Audit** does)

## User stories addressed

- User stories 26, 27, 28, 29 (`renovate.json` without a schedule)
- User stories 30, 31, 32 (the Renovate gate)
- User story 33 (built after the advisories ticket)
- User stories 34, 35 (gate files named; same agents write changes and
  tests)
- User story 36 (manual check after the merge)

## Notes

- Manual check after the merge: the next hosted Renovate run opens its PRs
  on a day other than Monday, the lockfile maintenance PR included.
- Expiries to watch: GHSA-g3hv-75wg-m249 on 2027-01-31, the qs entries on
  2027-02-05, the three new ones from ticket 01 on 2027-03-08.
