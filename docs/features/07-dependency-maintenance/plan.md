# Plan: 07 dependency-maintenance

> Source PRD: `prd.md`. Decisions: `design-log.md` (Q1–Q23, A1–A4, P1).
> Terms in bold are defined in `docs/ubiquitous-language.md`.

## Architectural decisions

Durable decisions that apply across all phases:

- **Routes**: none. No screen, no component, no **Story**, no domain code
  (Q5).
- **IPC channels**: none added or changed.
- **Schema**: none. The **Database** is untouched.
- **Dependencies**: no npm `overrides`. Direct dependencies stay pinned
  exactly (`.npmrc` `save-exact=true`); only `eslint` and
  `typescript-eslint` change, each to the version Q8 picks on the day of
  building. Everything else moves through one whole **Lockfile refresh**
  (`npm update` without package names), which leaves every pin in
  `package.json` as it is (Q6–Q8).
- **Fixed versions**: one table in the new gate test
  `gates/advisoryFixes/advisoryFixes.test.ts`, one row per package:
  the package, its **Fixed version**, the **Advisories** it fixes, and the
  dependents whose **Dependency path** is checked (or every entry):
  - cross-spawn, 7.1.1, GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh,
    GHSA-w3gc-668g-rf8f, every entry;
  - minimatch, 11.0.8, GHSA-c859-jr93-m5j4, from `eslint`,
    `@eslint/config-array` and `@typescript-eslint/typescript-estree`,
    resolved the way Node does (the entry's own `node_modules`, then each
    enclosing `node_modules` up to the root).
  The test reads the committed `package-lock.json` (its `packages`
  object), needs no network, fails closed on a version it cannot read or a
  named minimatch it cannot find (A2), skips a package the lockfile no
  longer holds (A1), and compares the list of offenders (lockfile path,
  version, floor) with an empty list. No module beside it: nothing new for
  **Mutation testing**, no **Shipping code**, no Stryker exclude list
  change (Q15).
- **Audit exceptions**: `quality/audit-exceptions.json` keeps one entry per
  **Advisory**; new entries are `added` the day of building and `expire` 90
  days later; the **Audit**'s rules and messages do not change (Q11–Q14).
- **Renovate**: no `schedule` key in any object of `renovate.json` except
  the root's `lockFileMaintenance`, whose `schedule` is exactly
  `["at any time"]`; `minimumReleaseAge: "14 days"`,
  `timezone: "Europe/Berlin"`, the presets, the **Commit-message parts** and
  the **Hold rules** stay (Q17–Q18, A3).
  `findRenovateViolations(config, commitConfig, nodeVersion)` keeps its
  signature; its two new messages are
  `no schedule is allowed; Renovate runs at any time` and
  `lockFileMaintenance schedule must be ["at any time"]`.
- **Test layers**: Vitest gate tests only; no **End-to-end test** added or
  changed (Q5). `npm run check:audit` is the builder's run, not a test: the
  **Audit** needs the network (Q16).
- **Gate files the phases name** (Q22): `quality/audit-exceptions.json` and
  the new `gates/advisoryFixes/advisoryFixes.test.ts` (phase 1);
  `gates/renovate/renovate.ts` and `gates/renovate/renovate.test.ts`
  (phase 2). The pins in `package.json`, `package-lock.json` and
  `renovate.json` are not gate files. So `/feature-pipeline` pauses for the
  human's `go` after planning.
- **Stop and report** (Q14, Q16, A4): an **Advisory** the design log does
  not name that the upgrades and the refresh do not reach, a licence
  outside the **License allowlist**, a lint finding that needs a change to
  `eslint.config.*`, or a **Verify** failure outside the phase's files. The
  builder adds no exception, override or code change of its own.
- The same agents write the changes and their tests through the
  issue-loop's RED and GREEN steps (`CLAUDE.md`, Tests).

---

## Phase 1: The Audit is green again

**User stories**: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16,
17, 18, 19, 20, 21, 22, 23, 24, 25, 34, 35

### What to build

The whole path from the committed dependency tree to a green **Audit**,
failing test first. The **Fixed versions** gate test reads the committed
lockfile and lists every cross-spawn entry below 7.1.1 and every lint
dependent whose minimatch, resolved from its own folder upwards, is below
11.0.8; today it fails at cross-spawn 7.0.6 and minimatch 10.2.6 on all
three lint dependents.

Then `eslint` and `typescript-eslint` move to their new exact pins:
10.16.0 and 8.75.0 when each is at least 14 days old on the day of
building, otherwise the newest release of that package that is, never one
newer than the named, each chosen independently (on 2026-12-08: 10.15.0
and 8.74.0). A whole **Lockfile refresh** follows, which brings cross-spawn
to 7.1.1 or later and the three lint **Dependency paths** to minimatch
11.0.8 or later; the **Release age** does not apply to the versions it
resolves (Q7).

What no upgrade reaches is accepted on purpose: one **Audit exception**
each for minimatch GHSA-c859-jr93-m5j4 and glob GHSA-qxr8-q827-836c and
GHSA-c6wh-w8c3-cv3g, with the reasons of Q11, `added` the day of building
and expiring 90 days later; GHSA-g3hv-75wg-m249's reason is rewritten to
the Stryker and docgen-plugin paths (Q12) with its dates unchanged; the
**Stale audit exception** GHSA-3g3m-2fjr-6pw4 goes; the four qs entries
stay. A reason changes from the design log's text only where `npm ls` on
the day of building shows another path.

The phase ends with `npm run check:audit`, **Verify** and the end-to-end
run green on the refreshed tree. The ticket's Notes record the versions
taken, the `check:audit` result and the expiry date of the new exceptions.

### Acceptance criteria

- [ ] The **Fixed versions** gate test fails on the committed lockfile
      before the upgrades, naming every cross-spawn 7.0.6 entry and the
      minimatch 10.2.6 of `eslint`, `@eslint/config-array` and
      `@typescript-eslint/typescript-estree`, each with its lockfile path,
      version and floor, in one failure.
- [ ] Every new assertion of that test is shown failing without its
      change: a cross-spawn entry below 7.1.1, a lint dependent resolving a
      minimatch below 11.0.8 (also when a higher minimatch sits elsewhere
      in the lockfile, so the Node lookup counts), a version that is not
      plain `x.y.z`, and a named minimatch the lookup cannot find each make
      it fail; a dependent whose `dependencies` do not name minimatch, and a
      package the lockfile does not hold, do not.
- [ ] The test reads only the tracked lockfile: no network, no clock, no
      module of its own; it runs in **Verify** and in the **Mutation run**
      without joining a Stryker exclude list.
- [ ] `package.json` pins `eslint` and `typescript-eslint` exactly at the
      versions Q8 picks on the day of building; no other pin changes and
      `package.json` has no `overrides`.
- [ ] After the **Lockfile refresh**, the **Fixed versions** gate test
      passes: cross-spawn 7.1.1 or later everywhere, the three lint
      minimatch paths at 11.0.8 or later.
- [ ] `quality/audit-exceptions.json` holds GHSA-g3hv-75wg-m249 (new
      reason, dates unchanged), the four qs entries unchanged, and
      GHSA-c859-jr93-m5j4, GHSA-qxr8-q827-836c and GHSA-c6wh-w8c3-cv3g with
      the reasons of Q11, `added` the day of building and `expires` 90 days
      later; GHSA-3g3m-2fjr-6pw4 is gone.
- [ ] `npm run check:audit` is green on the day of building, and no
      **Advisory** outside those the design log names is excepted.
- [ ] The ticket's Notes record the eslint and typescript-eslint versions
      taken, the `check:audit` result and the new exceptions' expiry date.
- [ ] `npm run verify` is green, `check:licenses` included, with no change
      to the lint config or the **License allowlist**.
- [ ] `npm run verify:full` is green (P1).

---

## Phase 2: Renovate runs without a schedule

**User stories**: 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36

### What to build

Blocked by phase 1, so it can end with **Verify** green. The Renovate gate
test first: its sample config loses the root `schedule` and gets lockfile
maintenance `["at any time"]` and passes; a `schedule` anywhere else and
any other lockfile maintenance schedule fail with the new messages; the
committed-config test expects no root `schedule` and lockfile maintenance
at any time. Today it fails on the committed `renovate.json`, which still
holds `on monday` twice.

Then `renovate.json` drops its root `schedule` and sets
`lockFileMaintenance.schedule` to `["at any time"]`, and the gate module
replaces its Monday constant and the two "all of Monday" checks with the
two new ones: a `schedule` key on any object of the config, at any depth,
except the root's `lockFileMaintenance`, and a `lockFileMaintenance`
`schedule` that is not exactly `["at any time"]`, missing included. The
**Release age** and timezone checks stay as they are. The module's and the
test's header comments say "no schedule, lockfile maintenance at any
time". This supersedes 05's D1 and 02's Q37; both logs stay as written.

The ticket's Notes list the manual check after the merge: the next hosted
Renovate run opens its PRs on a day other than Monday, the lockfile
maintenance PR included.

### Acceptance criteria

- [ ] The committed-config test fails before the change on the root
      `schedule` and on lockfile maintenance's `["on monday"]`, and passes
      after it.
- [ ] The sample config without a root `schedule` and with lockfile
      maintenance `["at any time"]` has no violations.
- [ ] A root `schedule` of `["on monday"]`, `["at any time"]` or `[]`, a
      `schedule` in a package rule and one in `vulnerabilityAlerts` each
      fail with `no schedule is allowed; Renovate runs at any time`.
- [ ] A lockfile maintenance `schedule` of `["on monday"]`,
      `["before 4am on monday"]`, `["at any time", "on monday"]`, `[]` and
      a missing one each fail with
      `lockFileMaintenance schedule must be ["at any time"]`.
- [ ] The old Monday cases and the Monday constant are gone; the
      `minimumReleaseAge` and `timezone` checks and their cases are
      unchanged.
- [ ] `renovate.json` has no root `schedule` and lockfile maintenance
      `["at any time"]`; `minimumReleaseAge`, `timezone`, the presets,
      `lockFileMaintenance.enabled`, every **Commit-message part** and
      every **Hold rule** are unchanged.
- [ ] `findRenovateViolations` keeps its signature, and every new
      assertion is shown failing without its change.
- [ ] The ticket's Notes list the manual check after the merge and the
      expiries to watch (GHSA-g3hv-75wg-m249 on 2027-01-31, the qs entries
      on 2027-02-05, the three new ones 90 days after phase 1's day of
      building).
- [ ] `npm run verify` is green.
