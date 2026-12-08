---
status: done
---
# Resolve the open advisories

## Parent PRD

`prd.md`

## What to build

The whole path from the committed dependency tree to a green **Audit**,
failing test first (plan Phase 1; PRD "Upgrades and the refresh", "Audit
exceptions", "Fixed versions gate test"; design log Q6–Q16, A1, A2, A4,
P1, D1, D2).

- `gates/advisoryFixes/advisoryFixes.test.ts`, a new gate folder holding
  only this test, no module beside it. It reads the committed
  `package-lock.json` (its `packages` object, as
  `scripts/checkLicenses/` does) and checks the **Fixed versions** from one
  table in the test, one row per package: the package, its **Fixed
  version**, the **Advisories** it fixes, and the dependents whose
  **Dependency path** is checked (or every entry):
  - cross-spawn, 7.1.1, GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh,
    GHSA-w3gc-668g-rf8f: every entry whose path ends in
    `node_modules/cross-spawn`;
  - minimatch, 11.0.8, GHSA-c859-jr93-m5j4: for every entry whose path ends
    in `node_modules/eslint`, `node_modules/@eslint/config-array` or
    `node_modules/@typescript-eslint/typescript-estree` and whose
    `dependencies` name `minimatch`, the minimatch Node would load: the
    entry's own `node_modules/minimatch`, then the one in each enclosing
    `node_modules` folder up to the root.

  Versions compare by major, minor and patch as numbers. A version that is
  not plain `x.y.z`, or a named minimatch the lookup cannot find, counts as
  below its floor (A2). A package or dependent the lockfile does not hold
  is no offender (A1). The one assertion compares the list of offenders,
  each with its lockfile path, version and floor, with an empty list, so a
  failure names every offender at once. No network, no clock. It reads a
  tracked file, as `gates/renovate/renovate.test.ts` reads `renovate.json`,
  so it runs in **Verify** and in the **Mutation run** and joins no Stryker
  exclude list.
- RED: the test fails on today's committed lockfile at cross-spawn 7.0.6
  and at minimatch 10.2.6 for `eslint`, `@eslint/config-array` and
  `@typescript-eslint/typescript-estree`.
- `package.json`: `eslint` and `typescript-eslint` pinned exactly
  (`.npmrc` has `save-exact=true`), each chosen independently on the day of
  building (Q8): 10.16.0 and 8.75.0 when each is at least 14 days old,
  otherwise the newest release of that package that is, never one newer
  than the named. On 2026-12-08 that is 10.15.0 and 8.74.0; 10.16.0 turns
  14 days old on 2026-12-11, 8.75.0 on 2026-12-21. Check the release dates
  with `npm view <package> time --json`. `@eslint/js` and the other lint
  plugins stay; no other pin changes; no `overrides`.
- Then a targeted lockfile update, never a whole `npm update` (design log
  D1, superseding Q6 and Q7): update by name only the packages that carry
  the **Advisories**, `cross-spawn`, `minimatch` and
  `@eslint/config-array`, plus whatever the `eslint` and
  `typescript-eslint` upgrades require. The **Release age** does not apply
  to the versions of these packages, and only to them. Expected:
  cross-spawn 7.1.1 or later everywhere (7.1.2 today), the three lint
  minimatch paths 11.0.8 or later (11.0.11 today). Check with
  `git diff package-lock.json` that no other entry changed, and that
  `package.json` changed only in the two pins.
- `quality/audit-exceptions.json`, one entry per **Advisory**:
  - GHSA-g3hv-75wg-m249: `reason` rewritten to Q12's text, `added`
    2026-11-02 and `expires` 2027-01-31 unchanged;
  - the four qs entries unchanged;
  - GHSA-3g3m-2fjr-6pw4, the **Stale audit exception**, removed;
  - appended, in this order: GHSA-c859-jr93-m5j4 with Q11's minimatch
    reason, GHSA-qxr8-q827-836c and GHSA-c6wh-w8c3-cv3g each with Q11's
    glob reason; `added` the day of building and `expires` 90 days later
    (2027-03-08 when built on 2026-12-08).

  A reason changes from the design log's text only where `npm ls minimatch`
  or `npm ls glob` on the day of building shows another path. The
  **Audit**'s rules and messages do not change.
- `apps/desktop/electron.vite.config.ts` (design log D2): rename exactly
  the three `rollupOptions` keys, lines 8, 16 and 26, to
  `rolldownOptions`, with the Edit tool, their values unchanged, because
  typescript-eslint 8.74.0's `no-deprecated` flags the old key. Nothing
  else in that file changes.
- Finally `npm run check:audit`, `npm run verify` and `npm run verify:full`
  green on the updated tree.

This ticket is the approval to create exactly
`gates/advisoryFixes/advisoryFixes.test.ts` and to change exactly
`quality/audit-exceptions.json`. The dependency pins in `package.json`
(not its `verify*` or `test*` scripts) and `package-lock.json` are not gate
files. It approves no change to `eslint.config.*`, the **License
allowlist**, `vitest*.config.*` or `stryker.config.*`.

Stop and report, adding no exception, override or code change of your own
(Q14, Q16, A4), when:

- `npm audit` reports an **Advisory** the design log does not name that the
  two upgrades and the refresh do not reach;
- `check:licenses` finds a licence outside the **License allowlist**;
- a lint finding needs a change to `eslint.config.*`;
- **Verify** or the end-to-end run fails at a place outside this ticket's
  files (a test, a story, coverage, the build).

## Acceptance criteria

- [x] A RED commit adds `gates/advisoryFixes/advisoryFixes.test.ts`, and it
      fails on the committed lockfile in one failure naming every
      cross-spawn 7.0.6 entry and the minimatch 10.2.6 of `eslint`,
      `@eslint/config-array` and `@typescript-eslint/typescript-estree`,
      each with its lockfile path, version and floor.
- [x] Every assertion is shown failing without its change: a cross-spawn
      entry below 7.1.1, a lint dependent resolving a minimatch below
      11.0.8 (also when a higher minimatch sits elsewhere in the lockfile,
      so the Node lookup counts), a version that is not plain `x.y.z`, and
      a named minimatch the lookup cannot find each make it fail; a
      dependent whose `dependencies` do not name minimatch, and a package
      the lockfile does not hold, do not. The ticket's Notes record how
      each was shown.
- [x] The test reads only the tracked lockfile: no network, no clock, no
      module of its own; it runs in **Verify** and in the **Mutation run**
      without joining a Stryker exclude list.
- [x] `package.json` pins `eslint` and `typescript-eslint` exactly at the
      versions Q8 picks on the day of building; no other pin changes and
      `package.json` has no `overrides`.
- [x] After the targeted lockfile update the **Fixed versions** gate test
      passes: cross-spawn 7.1.1 or later everywhere, the three lint
      minimatch paths at 11.0.8 or later.
- [x] `git diff package-lock.json` changes only `cross-spawn`, `minimatch`,
      `@eslint/config-array` and the entries the `eslint` and
      `typescript-eslint` upgrades require; no whole `npm update` was run
      (D1). The ticket's Notes list the entries that changed.
- [x] `quality/audit-exceptions.json` holds GHSA-g3hv-75wg-m249 (Q12's
      reason, dates unchanged), the four qs entries unchanged, and
      GHSA-c859-jr93-m5j4, GHSA-qxr8-q827-836c and GHSA-c6wh-w8c3-cv3g with
      Q11's reasons, `added` the day of building and `expires` 90 days
      later; GHSA-3g3m-2fjr-6pw4 is gone.
- [x] `npm run check:audit` is green on the day of building, and no
      **Advisory** outside those the design log names is excepted.
- [x] The ticket's Notes record the eslint and typescript-eslint versions
      taken, the `check:audit` result and the new exceptions' expiry date.
- [x] `apps/desktop/electron.vite.config.ts` differs only in the three
      keys renamed from `rollupOptions` to `rolldownOptions` (D2), and
      lint reports no `no-deprecated` finding there.
- [x] `npm run verify` is green, `check:licenses` included, with no change
      to the lint config or the **License allowlist**.
- [x] `npm run verify:full` is green (P1).

## Blocked by

None — can start immediately.

## User stories addressed

- User stories 1, 2, 3 (Audit green, no overrides)
- User stories 4, 5, 6 (cross-spawn through the **Targeted update**; story 5,
  the whole **Lockfile refresh**, is superseded by D1)
- User stories 7, 8, 9, 10, 11 (eslint, typescript-eslint and the lint
  minimatch paths)
- User stories 12, 13, 14, 15, 16, 17, 18 (**Audit exceptions**)
- User stories 19, 20, 21, 22, 23 (**Fixed versions** gate test)
- User stories 24, 25 (**Verify** stays whole)
- User stories 34, 35 (gate files named; same agents write changes and
  tests)

## Notes

- RED (tdd step): on the committed lockfile the gate test fails in one
  failure with four offenders: `node_modules/cross-spawn` 7.0.6 (floor
  7.1.1), and `node_modules/minimatch` 10.2.6 (floor 11.0.8) for each of
  `node_modules/eslint`, `node_modules/@eslint/config-array` and
  `node_modules/@typescript-eslint/typescript-estree`.
- How each case was shown (tdd step): a throwaway script rewrote the
  `packages` object of `package-lock.json` per case, ran the test and
  restored the file byte for byte (`git status` clean afterwards). From a
  base with cross-spawn 7.1.1 and minimatch 11.0.8, which passes:
  - minimatch 11.0.10 passes (numeric, not text, comparison);
  - cross-spawn 7.1.0 fails, naming `node_modules/cross-spawn`;
  - root minimatch 11.0.7 with a `node_modules/glob/node_modules/minimatch`
    11.0.11 added fails for all three dependents (the Node lookup counts);
  - a `node_modules/eslint/node_modules/minimatch` 10.2.6 beside the root
    11.0.8 fails for `eslint` only (own `node_modules` first);
  - minimatch `11.0.8-beta.1` and cross-spawn `v7.1.1` each fail (not
    plain `x.y.z`);
  - root minimatch renamed away fails for all three dependents with path
    `minimatch not found`;
  - `@eslint/config-array` without `minimatch` in its `dependencies`, with
    its own nested minimatch 10.2.6, passes;
  - `node_modules/cross-spawn` removed passes; the three dependents removed
    with minimatch at 10.2.6 passes.
- Versions taken (build step, 2026-12-08, release dates checked with
  `npm view <package> time --json`): `eslint` 10.15.0 and
  `typescript-eslint` 8.74.0, pinned exactly; 10.16.0 and 8.75.0 are under
  14 days old. `package.json` changed only in those two pins; no
  `overrides`.
- Lockfile: a targeted `npm update` by name (cross-spawn, minimatch,
  `@eslint/config-array`, eslint, typescript-eslint), no whole update.
  Changed entries: cross-spawn 7.0.6 to 7.1.2; `@eslint/config-array`
  0.23.5 to 0.23.7; eslint 10.14.0 to 10.15.0; typescript-eslint and ten
  `@typescript-eslint/*` packages (eslint-plugin, parser, project-service,
  scope-manager, tsconfig-utils, type-utils, types, typescript-estree, utils
  and visitor-keys) 8.72.1 to 8.74.0; three nested minimatch
  11.0.11 entries added under `node_modules/eslint`,
  `node_modules/@eslint/config-array` and
  `node_modules/@typescript-eslint/typescript-estree`;
  `@isaacs/nonrecursive-glob-match` 1.1.0 added. Nothing else changed.
- `npm ls minimatch` shows the remaining minimatch 10.2.6 only under
  `@stryker-mutator/core` and Storybook's glob 13.0.7, as Q11's reasons say,
  so no reason text differs from the design log.
- `quality/audit-exceptions.json`: GHSA-g3hv-75wg-m249 reason rewritten
  (Q12), dates unchanged; the four qs entries unchanged; GHSA-3g3m-2fjr-6pw4
  removed; GHSA-c859-jr93-m5j4, GHSA-qxr8-q827-836c and GHSA-c6wh-w8c3-cv3g
  appended with `added` 2026-12-08 and `expires` 2027-03-08.
- `npm run check:audit`: exit 0 on 2026-12-08 (green). The new exceptions
  expire 2027-03-08.
- `apps/desktop/electron.vite.config.ts` (D2): the three `rollupOptions`
  keys renamed to `rolldownOptions`, values unchanged; lint reports no
  `no-deprecated` finding there.
- `npm run verify`: exit 0, `check:licenses` and `check:audit` included.
  `npm run verify:full`: exit 0; `electron-vite build` built main, preload
  and renderer with no warning, and the end-to-end test
  `e2e/start-app.spec.ts` Start the app passed (1 passed).
