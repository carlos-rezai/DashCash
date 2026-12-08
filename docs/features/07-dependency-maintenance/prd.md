# PRD: 07 dependency-maintenance

> Source: `design-log.md` (Grill-me, 2026-12-08, Q1–Q23; Assumptions from
> write-a-prd, A1–A4). Terms in bold are defined in
> `docs/ubiquitous-language.md`.

## Problem Statement

Features 01 to 06 are merged and refactored, yet **Verify** and the **Daily
run** are red on `main` without any change: `npm run check:audit` fails.
Since the last green run, `npm audit` reports a critical and two high
**Advisories** on cross-spawn and three moderate ones on minimatch and glob,
none of them excepted, and the **Audit** also fails on a **Stale audit
exception** (glob GHSA-3g3m-2fjr-6pw4) that `npm audit` no longer reports.
Every pull request, the feature branches of every later feature included,
inherits the red **Audit**.

The fixes exist for part of it: cross-spawn 7.1.x is inside its dependents'
range, and newer eslint and typescript-eslint releases move their minimatch
to 11.x. The **Lockfile refresh** that would have brought them never came:
Renovate runs only on Mondays, and the hosted Renovate app's runs are too
rare for a fixed day (no Monday run in two weeks). So updates that are long
past their **Release age** wait for a run that may not come.

## Solution

Dependency maintenance, row 07 of `docs/feature-checklist.md`, in two
tickets. No screen changes, no domain code, no **End-to-end test** or
**Story** is added or changed; no npm `overrides`.

1. **Resolve the open advisories.** The two lint packages move to newer
   exact pins (eslint 10.16.0 and typescript-eslint 8.75.0, each once at
   least 14 days old, otherwise the newest release of that package that is),
   then a whole **Lockfile refresh** brings cross-spawn to 7.1.x and the
   three lint **Dependency paths** to minimatch 11.0.8 or later. What no
   upgrade reaches, minimatch through Stryker and Storybook's docgen plugin
   and glob through that plugin, gets an **Audit exception** for 90 days
   with a reason that names its paths; the stale glob exception goes. A new
   gate test holds the **Fixed versions** in the committed lockfile, so a
   later lockfile change cannot lose them. `npm run check:audit` and
   **Verify** end green.
2. **Renovate without a schedule.** `renovate.json` drops the schedule for
   all groups and vulnerability alerts, and lockfile maintenance runs at any
   time; the 14-day **Release age** alone throttles **Renovate PRs**. The
   Renovate gate refuses any schedule except lockfile maintenance's
   explicit "at any time".

The planning commit already inserted row 07 and moved the planned features
up by one, in the checklist, the README gates table, `docs/quality-gates.md`
and the glossary (design log Q1–Q2).

## User Stories

**Audit green again**

1. As the repository owner, I want `npm run check:audit` green on the
   feature branch, so that **Verify** and the **Daily run** stop failing
   without a change.
2. As a developer on a later feature, I want my branch to inherit a green
   **Audit**, so that my tickets can end green.
3. As the repository owner, I want no npm `overrides`, so that every
   installed version is one its dependents declared.

**cross-spawn**

4. As the user, I want cross-spawn at 7.1.1 or later wherever the lockfile
   holds it, so that GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh and
   GHSA-w3gc-668g-rf8f no longer apply.
5. As the repository owner, I want that reached by a whole **Lockfile
   refresh**, not a single-package update, so that no other transitive
   version stays as stale as the missed Renovate runs left it.
6. As the repository owner, I want the exact pins in `package.json` left
   alone by the refresh, so that only the two named upgrades change a
   direct dependency.

**minimatch on the lint paths**

7. As the repository owner, I want eslint pinned at 10.16.0 and
   typescript-eslint at 8.75.0 once each is at least 14 days old, so that
   the lint tooling no longer reaches a vulnerable minimatch.
8. As the issue-loop, I want a named version younger than 14 days on the
   day of building replaced by the newest release of that package that is
   14 days old, never one newer than the named, so that the ticket stays AFK
   and the **Release age** rule still holds.
9. As the repository owner, I want the two packages chosen independently,
   so that one young release does not hold the other back.
10. As the repository owner, I want the ticket's Notes to record the
    versions taken, so that I know whether Renovate still has the named
    versions to bring.
11. As the repository owner, I want the minimatch of `eslint`,
    `@eslint/config-array` and `@typescript-eslint/typescript-estree` at
    11.0.8 or later, so that GHSA-c859-jr93-m5j4 no longer applies on the
    lint **Dependency paths**.

**Audit exceptions**

12. As the repository owner, I want one **Audit exception** each for
    minimatch GHSA-c859-jr93-m5j4, glob GHSA-qxr8-q827-836c and glob
    GHSA-c6wh-w8c3-cv3g, so that the **Advisories** no upgrade reaches are
    accepted on purpose and not ignored.
13. As the repository owner, I want each reason to name the **Dependency
    paths** that still reach it (Stryker's pinned minimatch, the docgen
    plugin's glob ^13) and why no fix exists inside their ranges, so that I
    can judge the exception again when it expires.
14. As the repository owner, I want each new exception added on the day of
    building and expiring 90 days later, so that it comes back for a new
    decision as soon as the **Audit** allows.
15. As the repository owner, I want the GHSA-g3hv-75wg-m249 exception's
    reason rewritten to the paths that still reach it, its dates unchanged,
    so that no exception claims a path the upgrade closed.
16. As the repository owner, I want the **Stale audit exception**
    GHSA-3g3m-2fjr-6pw4 removed, so that the exceptions file lists only
    **Advisories** `npm audit` still reports.
17. As the repository owner, I want the four qs exceptions left as they
    are, so that this feature changes only what its description names.
18. As the repository owner, I want the builder to stop and report an
    **Advisory** this feature does not name that no upgrade of the ticket
    reaches, rather than add an exception of its own, so that every
    exception's reason stays my judgement.

**Fixed versions held**

19. As the repository owner, I want a gate test that reads the committed
    lockfile and fails when a cross-spawn entry is below 7.1.1 or when one
    of the three lint dependents resolves a minimatch below 11.0.8, so that
    a later lockfile change cannot bring the **Advisories** back unseen.
20. As the repository owner, I want that test to resolve minimatch the way
    Node does, from the dependent's own folder upwards, so that it checks
    the copy that actually runs, not just any copy in the lockfile.
21. As the repository owner, I want that test to need no network, so that
    it runs in **Verify** and in the **Mutation run** like every other test.
22. As the repository owner, I want that test to fail today, at 7.0.6 and
    10.2.6, so that the ticket starts RED.
23. As the repository owner, I want a lockfile version the test cannot read
    counted as below its floor, so that the check fails closed.

**Verify stays whole**

24. As the repository owner, I want **Verify** green after the upgrades,
    the **License allowlist** check included, so that the new versions
    bring no licence, lint or type error.
25. As the repository owner, I want the builder to stop and report when an
    upgrade needs a change to the lint config or the **License allowlist**,
    or the refresh breaks **Verify** elsewhere, so that no unapproved gate
    file or unplanned code changes inside this feature.

**Renovate without a schedule**

26. As the repository owner, I want no `schedule` at the root of
    `renovate.json`, so that the npm, GitHub Actions and Node groups and the
    vulnerability alerts open their **Renovate PRs** on any hosted run.
27. As the repository owner, I want lockfile maintenance to run at any time,
    written as `["at any time"]`, so that Renovate's own default of Monday
    before 4am does not bring the fixed day back.
28. As the repository owner, I want the 14-day **Release age** kept, so
    that it alone throttles **Renovate PRs**.
29. As the repository owner, I want the timezone, the presets, lockfile
    maintenance enabled, the **Commit-message parts** and the **Hold
    rules** unchanged, so that only the schedule moves.
30. As the repository owner, I want the Renovate gate to fail a `schedule`
    of any value anywhere in the config, the root, a package rule and the
    vulnerability alerts included, so that no group gets a fixed day back
    unnoticed.
31. As the repository owner, I want the gate to fail a lockfile maintenance
    schedule other than exactly `["at any time"]`, a missing one included,
    so that removing the key cannot fall back to Monday.
32. As the repository owner, I want the gate test of the committed config
    to expect no schedule and lockfile maintenance at any time, so that the
    committed `renovate.json` is checked, not only samples.
33. As the repository owner, I want the Renovate ticket built after the
    advisories ticket, so that it can end with **Verify** green.

**Planning and process**

34. As the repository owner, I want both tickets to name the gate files they
    change, so that the ticket is the approval for exactly those files and
    `/feature-pipeline` pauses for my `go`.
35. As the repository owner, I want to be told that the same agents write
    the changes and their tests, so that I review the tests with that in
    mind.
36. As the repository owner, I want the manual checks after the merge
    listed, so that I confirm Renovate opens its PRs on a day other than
    Monday.

## Implementation Decisions

Paths and the change per path are in the design log's Design table; this
section names modules, their interfaces and the order of the work.

**Upgrades and the refresh** (Q6–Q9, A4)

- `package.json`: `eslint` and `typescript-eslint` pinned exactly (`.npmrc`
  has `save-exact=true`) at the version Q8 picks on the day of building:
  the named one (10.16.0, 8.75.0) when at least 14 days old, otherwise the
  newest release of that package at least 14 days old; never newer than the
  named one. On 2026-12-08 that is 10.15.0 and 8.74.0; 10.16.0 turns 14
  days old on 2026-12-11, 8.75.0 on 2026-12-21. `@eslint/js` and the other
  lint plugins stay.
- Then a whole **Lockfile refresh** (`npm update` without package names):
  every transitive dependency moves to the newest version its range allows,
  no pin in `package.json` changes, nothing goes into `overrides`. The
  **Release age** does not apply to the versions it resolves (Q7).
- Result: cross-spawn 7.1.1 or later everywhere (7.1.2 today), and the
  minimatch of `eslint`, `@eslint/config-array` and
  `@typescript-eslint/typescript-estree` 11.0.8 or later (11.0.11 today).
- If **Verify** fails after the refresh at a place outside the ticket's
  files, the builder stops and reports (A4).

**Audit exceptions** (Q10–Q14)

- `quality/audit-exceptions.json`, one entry per **Advisory** (the **Audit**
  fails on duplicates):
  - GHSA-g3hv-75wg-m249: reason rewritten to the Stryker and docgen-plugin
    paths (Q12 gives the text), `added` 2026-11-02 and `expires` 2027-01-31
    unchanged.
  - The four qs entries unchanged.
  - GHSA-3g3m-2fjr-6pw4 removed.
  - Appended: GHSA-c859-jr93-m5j4, GHSA-qxr8-q827-836c,
    GHSA-c6wh-w8c3-cv3g, with the reasons of Q11, `added` the day of
    building and `expires` 90 days later.
- A reason is adjusted only where `npm ls` on the day of building shows
  another path. An **Advisory** the design log does not name is fixed by
  the refresh or the two upgrades if they reach it; otherwise the builder
  stops and reports.
- The **Audit**'s rules and messages do not change.

**Fixed versions gate test** (Q15, A1–A2)

- A new gate folder `gates/advisoryFixes/` holding only its test; no module,
  so nothing new for **Mutation testing** and no **Shipping code**.
- It reads the committed `package-lock.json` (its `packages` object) and
  checks two **Fixed versions**:
  - every entry whose path ends in `node_modules/cross-spawn` is 7.1.1 or
    later;
  - for every entry whose path ends in `node_modules/eslint`,
    `node_modules/@eslint/config-array` or
    `node_modules/@typescript-eslint/typescript-estree` and whose
    `dependencies` name `minimatch`, the minimatch Node would load, found by
    looking in the entry's own `node_modules`, then in each enclosing
    `node_modules` folder up to the root, is 11.0.8 or later.
- The floors are one table in the test, as the design log sketches it:
  package, **Fixed version**, the **Advisories** it fixes, and the
  dependents whose path is checked (or every entry).
- A version compares by major, minor and patch as numbers. A version that
  is not plain `x.y.z`, or a named minimatch the lookup cannot find, counts
  as below the floor (A2).
- The assertion compares the list of offending entries, each with its
  lockfile path, version and floor, with an empty list, so a failure names
  every offender at once.
- A package or dependent the lockfile no longer holds is not an offender:
  no path, no **Advisory** (A1).
- It reads a tracked file as the Renovate gate test does, so it also runs in
  the **Mutation run** and joins no Stryker exclude list.

**Renovate** (Q17–Q21, A3)

- `renovate.json`: the root `schedule` goes; `lockFileMaintenance.schedule`
  becomes `["at any time"]`. `minimumReleaseAge: "14 days"`,
  `timezone: "Europe/Berlin"`, the presets, `lockFileMaintenance.enabled`,
  every **Commit-message part** and every **Hold rule** stay.
- `findRenovateViolations(config, commitConfig, nodeVersion)` keeps its
  signature. The `SCHEDULE` constant and the two "all of Monday" checks go.
  New checks:
  - every object in the config, at any depth, except the root's
    `lockFileMaintenance` object, that has a `schedule` key fails with
    `no schedule is allowed; Renovate runs at any time` (A3);
  - a `lockFileMaintenance` object whose `schedule` is not exactly
    `["at any time"]`, missing included, fails with
    `lockFileMaintenance schedule must be ["at any time"]`.
- The `minimumReleaseAge` and `timezone` checks stay as they are.
- The module's and the test's header comments say "no schedule, lockfile
  maintenance at any time" instead of "all of Monday".
- This supersedes 05's D1 and 02's Q37; both logs stay as written.

**Gate files the tickets name** (Q21–Q22)

- Ticket 1: `quality/audit-exceptions.json` and the new
  `gates/advisoryFixes/advisoryFixes.test.ts`.
- Ticket 2: `gates/renovate/renovate.ts` and
  `gates/renovate/renovate.test.ts`.
- Not gate files: the dependency pins in `package.json`,
  `package-lock.json`, `renovate.json`. So `/feature-pipeline` pauses after
  planning for the human's `go`.

**Ticket order** (Q4)

1. Advisories: the **Fixed versions** test RED, then the upgrades, the
   refresh and the exceptions.
2. Renovate without a schedule, blocked by 1: no ticket ends green before
   the **Audit** does.

## Testing Decisions

- A good test asserts what a gate sees, not how it is built: the offending
  lockfile entries for the committed lockfile, the violations
  `findRenovateViolations` returns for a sample config, the committed
  `renovate.json`'s keys. It never asserts on internals.
- No domain code and no component: no domain test, no **Story**, no
  **End-to-end test** (Q5). The feature has no user flow.
- Gate tests (Vitest):
  - `gates/advisoryFixes/`: the committed lockfile has no offender. RED
    today at cross-spawn 7.0.6 and minimatch 10.2.6 on all three lint
    dependents.
  - `gates/renovate/`, against `findRenovateViolations` (mutated by
    **Mutation testing**): the sample config loses its root `schedule` and
    gets lockfile maintenance `["at any time"]` and passes; a root
    `schedule` (`["on monday"]`, `["at any time"]`, `[]`), a `schedule` in
    a package rule and one in `vulnerabilityAlerts` each fail with the new
    message; a lockfile maintenance schedule of `["on monday"]`,
    `["before 4am on monday"]`, `["at any time", "on monday"]`, `[]` and a
    missing one each fail. The old Monday cases go.
  - `gates/renovate/`, committed config: no root `schedule`, lockfile
    maintenance `["at any time"]`, replacing "runs on all of Monday".
- `npm run check:audit` is the builder's run on the day of building, not a
  test: the **Audit** needs the network (Q16). The ticket's Notes record its
  result and the versions taken.
- Every new assertion is shown failing without its change before it is
  kept (`CLAUDE.md`, Tests).
- Deterministic: the lockfile test reads a tracked file; the Renovate tests
  use invented sample configs; no network, no clock.
- The same agents write the changes and their tests through the
  issue-loop's RED and GREEN steps (`CLAUDE.md`, Tests).
- Prior art: `gates/renovate/renovate.test.ts` (reads a tracked config, and
  sample configs against the module); `scripts/checkLicenses/` (reads the
  lockfile's `packages` object); 02 ticket 05 (an audit fix verified by the
  builder's `check:audit` run).

## Out of Scope

- npm `overrides` (description).
- Storybook 11, a major of the design-system's framework; a Stryker fork or
  patch (Q3; Trade-offs).
- The qs exceptions, valid until 2027-02-05 (Q3).
- `@eslint/js` and the other lint plugins (Q3).
- Any change to the **Audit**'s or the **License allowlist** check's rules
  or messages, to the lint config or to the **License allowlist** (Q16).
- The timezone, the **Release age**, the **Commit-message parts** and the
  **Hold rules** in `renovate.json` (Q18).
- A Renovate config validator (02, A12).

## Further Notes

- More frequent **Renovate PRs**, each running the **Required check** and
  its **Mutation run**; the **Release age** is the only throttle
  (Trade-offs).
- Once Renovate runs without a schedule, its npm group brings eslint 10.16.0
  and typescript-eslint 8.75.0 when they are 14 days old, if ticket 1 took
  older ones (Q8).
- Expiries to watch: GHSA-g3hv-75wg-m249 on 2027-01-31, the qs exceptions
  on 2027-02-05, the three new ones 90 days after the day of building
  (2027-03-08 if built on 2026-12-08). Whichever is still reported then
  needs a new decision (Q23).
- Manual check after the merge (Q23): the next hosted Renovate run opens
  its PRs on a day other than Monday, the lockfile maintenance PR included.
- A PR description lists the design log's assumptions under "Assumptions"
  (`docs/conventions.md`).
