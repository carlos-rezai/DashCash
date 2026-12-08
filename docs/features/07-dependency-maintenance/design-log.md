# 07 dependency-maintenance: design log

## Grill-me, 2026-12-08

### Background

Features 01 to 06 are merged and refactored. On `main`, `npm run check:audit`
fails, so **Verify** and the **Daily run** are red without any change. The
human's description gathers the fix into this feature, inserted as row 07
before app-shell, in two tickets: resolve the open **Advisories**, and run
Renovate without a schedule.

This feature has no prototype part: it is dependency and gate maintenance.
Its source text is the human's description and the new row 07 of
`docs/feature-checklist.md`; the specification is `CLAUDE.md`,
`docs/conventions.md`, `docs/quality-gates.md` and the 02 and 05 design
logs.

State on 2026-12-08 (checked with `npm run check:audit`, `npm audit --json`,
`npm ls` and `npm view`):

- `check:audit` reports, without an **Audit exception**:
  - cross-spawn 7.0.6: GHSA-ghv9-86vm-4v8m (critical, fixed in 7.1.0),
    GHSA-m6qr-m48x-3xhh (high, fixed in 7.1.0), GHSA-w3gc-668g-rf8f (high,
    fixed in 7.1.1). Reached through `eslint` and through Stryker's `execa`,
    both `cross-spawn@^7.0.6`.
  - minimatch 10.2.6: GHSA-c859-jr93-m5j4 (moderate, `>=7.4.0 <=11.0.7`,
    fixed in 11.0.8).
  - glob 13.0.7: GHSA-qxr8-q827-836c (moderate, `>=13.0.5 <=14.0.5`) and
    GHSA-c6wh-w8c3-cv3g (moderate, `<=14.0.5`).
  - and a **Stale audit exception**: GHSA-3g3m-2fjr-6pw4 (glob), which
    `npm audit` no longer reports.
- Excepted and still reported: GHSA-g3hv-75wg-m249 (minimatch `<11.0.1`,
  added 2026-11-02, expires 2027-01-31; its reason names "the lint tooling
  and Stryker") and four qs advisories through Stryker's `typed-rest-client`
  (expire 2027-02-05).
- **Dependency paths** to minimatch 10.2.6: `eslint@10.14.0` (`^10.2.6`),
  `eslint` → `@eslint/config-array@0.23.5` (`^10.2.4`), `typescript-eslint@8.72.1`
  → `@typescript-eslint/typescript-estree@8.72.1` (`^10.2.2`),
  `@stryker-mutator/core@10.1.1` (`~10.2.4`), and `@storybook/react-vite@10.6.5`
  → `@joshwooding/vite-plugin-react-docgen-typescript@0.7.0` (`glob@^13`)
  → `glob@13.0.7` (`^10.2.2`). glob is reached only on the last path.
- Releases (npm registry): eslint 10.15.0 on 2026-11-13, 10.16.0 on
  2026-11-27; both depend on `minimatch@^11.0.5` and
  `@eslint/config-array@^0.23.6`/`^0.23.7`, which depend on
  `minimatch@^11.0.5`. typescript-eslint 8.73.0 on 2026-11-16, 8.74.0 on
  2026-11-23, 8.75.0 on 2026-12-07; from 8.73.0 its `typescript-estree`
  depends on `minimatch@^11.0.1`; all declare the peers
  `eslint ^8.57.0 || ^9.0.0 || ^10.0.0` and `typescript >=4.8.4 <6.1.0`
  (`typescript` is 6.0.3). minimatch 11.0.8 to 11.0.11 exist (11.0.11 on
  2026-12-07); cross-spawn 7.1.0 to 7.1.2 (7.1.2 on 2026-11-29).
- No upgrade reaches the rest: `@stryker-mutator/core` 10.1.1 is the newest
  and pins `minimatch@~10.2.4`; every `@storybook/react-vite` 10.6.x up to
  10.6.10 depends on the docgen plugin `^0.7.0`, and glob 13.0.7 is the
  newest 13.x. Storybook 11 is a major.
- `renovate.json`: `"schedule": ["on monday"]` at the root and in
  `lockFileMaintenance`, `"timezone": "Europe/Berlin"`,
  `"minimumReleaseAge": "14 days"`; `gates/renovate/` checks all three (05,
  Implementation Results, D1, widened the schedule to all of Monday). The
  human: the hosted Renovate app's runs are too rare for a fixed day; there
  was no Monday run in two weeks.
- `.npmrc` sets `save-exact=true`; `package.json` pins `eslint` 10.14.0,
  `typescript-eslint` 8.72.1, `@eslint/js` 10.0.1. No `overrides`.

### Problem

Make the **Audit** green again without npm `overrides`: upgrade what an
upgrade can fix, accept with a reason and an **Expiry date** what no upgrade
reaches, drop the **Stale audit exception**; and let Renovate open its
**Renovate PRs** on any run, the **Release age** alone throttling them.

### Questions and Answers

**Scope and naming**

1. *Feature name and number?* `dependency-maintenance`, row 07 of
   `docs/feature-checklist.md`, inserted before app-shell, status
   `in-progress`; folder `docs/features/07-dependency-maintenance/`, branch
   `feat/07-dependency-maintenance` (human's description). The planned rows
   07 to 23 become 08 to 24, and "Release 1.0" reads "through 24".
2. *Which other docs carry feature numbers?* The Feature column of the
   gates table in `README.md` (08 → 09, 21 → 22 three times) and the Rollout
   list in `docs/quality-gates.md` (08 → 09, 21 → 22), as the description
   says. **Assumption:** the glossary's feature numbers in its Flagged
   ambiguities (import wizard 11 → 12, data settings 23 → 24, installer and
   release 21 → 22) and its "feature numbers" note are updated too, and the
   Rollout list gains no line for 07. Reason: 05 did the same (05 design
   log, Q2): the glossary is read by every later planner, and the Rollout
   list names the features that bring a gate, which this one does not. The
   design logs, PRDs, plans and tickets of 01 to 06 keep their numbers.
3. *What is in, what is out?* In: exactly the two tickets of the
   description. Out: npm `overrides` (description: "No overrides");
   Storybook 11, a major of the design-system's framework (the description
   accepts the docgen path by exception); the qs exceptions, still reported
   and valid until 2027-02-05; `@eslint/js` and the other lint plugins,
   which the description does not name.
4. *How many tickets, in which order?* Two, as the description gives them.
   Ticket 1 (advisories) comes first and ticket 2 (Renovate) is blocked by
   it: `check:audit` runs in **Verify**, so no ticket can end green before
   the **Audit** is (checked: it fails on `main` today).
5. *Test layers?* Vitest gate tests only: no **End-to-end test**, no
   **Story**, no domain code. The issue-loop's agents write both the tests
   and the changes; the PRD says so (`CLAUDE.md`, Tests).

**1. Resolve the open advisories**

6. *How does cross-spawn reach 7.1.x?* **Assumption:** a whole
   **Lockfile refresh**, `npm update` without package names after the two
   upgrades of Q8: every transitive dependency moves to the newest version
   its range allows, the exact pins in `package.json` stay, nothing is added
   to `overrides`. cross-spawn must end at 7.1.1 or later (GHSA-w3gc's fix);
   today the refresh resolves 7.1.2. Reason: the description says "refresh
   the lockfile", the words of Renovate's lockfile maintenance title
   (`chore: [supply-chain] refresh the lockfile`), whose scheduled run never
   came (Background); both dependents allow `^7.0.6`. A refresh limited to
   cross-spawn was the alternative; it would leave the other transitive
   versions as stale as the missed runs left them.
7. *Does the Release age apply to the refreshed transitive versions?*
   **Assumption:** no. cross-spawn 7.1.2 and minimatch 11.0.11 are younger
   than 14 days today and come in. Reason: the description puts the 14-day
   condition on eslint and typescript-eslint only; Renovate's
   `minimumReleaseAge` gates the updates it proposes, not each version a
   lockfile maintenance resolves; and a critical fix held for 14 days would
   leave **Verify** red that long.
8. *Which eslint and typescript-eslint, and what if they are not 14 days
   old?* **Assumption:** each one independently: the version the description
   names (eslint 10.16.0, typescript-eslint 8.75.0) when it is at least 14
   days old on the day of building, otherwise the newest release of that
   package that is; never newer than the named one. On 2026-12-08 that is
   eslint 10.15.0 and typescript-eslint 8.74.0 (10.16.0 turns 14 days old on
   2026-12-11, 8.75.0 on 2026-12-21). Both are pinned exactly
   (`save-exact`); the ticket's Notes record the versions taken. Reason:
   the 14-day rule is how every pin in this repository is chosen ("the
   newest release at least 14 days old on the day of building", 03 ticket
   03, 04 ticket 01); a ticket that waits two weeks is not AFK; every
   eslint from 10.15.0 and every typescript-eslint from 8.73.0 already puts
   the three lint paths on `minimatch@^11` (Background), so the fix holds
   with the fallback. The two are not coupled: all of them accept eslint
   `^10.0.0`. Once Renovate runs without a schedule (ticket 2), its npm
   group brings the named versions when they are 14 days old.
9. *Which three minimatch paths reach 11.0.8 or later?* `eslint` →
   `minimatch`, `eslint` → `@eslint/config-array` → `minimatch`, and
   `typescript-eslint` → `@typescript-eslint/typescript-estree` →
   `minimatch`. The refresh resolves them to the newest 11.x (11.0.11
   today).
10. *What stays open after the upgrades, and why?* Reached through
    Stryker (`minimatch@~10.2.4`, newest release) and through Storybook's
    docgen plugin (`glob@^13`, whose newest 13.0.7 needs
    `minimatch@^10.2.2`): minimatch GHSA-c859-jr93-m5j4 and
    GHSA-g3hv-75wg-m249; glob GHSA-qxr8-q827-836c and GHSA-c6wh-w8c3-cv3g,
    on the docgen path only; and the four qs advisories. No fix exists
    inside those ranges (Background).
11. *What do the new Audit exceptions say?* One entry per **Advisory** (the
    **Audit** fails on duplicates), `added` the day of building, `expires`
    90 days later, the limit (2027-03-08 when built on 2026-12-08), in the
    form of the existing reasons:
    - GHSA-c859-jr93-m5j4: "minimatch is reached only through Stryker,
      which matches the repository's own mutate patterns with it and pins
      minimatch ~10.2.4, and through the glob ^13 of Storybook's react-vite
      docgen plugin, which matches the repository's own file patterns in
      development and requires minimatch ^10.2.2, so no fix exists inside
      their ranges";
    - GHSA-qxr8-q827-836c and GHSA-c6wh-w8c3-cv3g, each: "glob is reached
      only through Storybook's react-vite framework, whose docgen plugin
      matches the repository's own file patterns in development and pins
      glob ^13, so no fix exists inside its range" (the reason of the
      removed GHSA-3g3m-2fjr-6pw4).
    The builder adjusts a reason only where `npm ls` on the day of building
    shows another path.
12. *What happens to GHSA-g3hv-75wg-m249's exception?* **Assumption:** it
    stays, with its `added` and `expires` unchanged, and its reason is
    rewritten to the paths that still reach it: "minimatch is reached only
    through Stryker, which matches the repository's own mutate patterns
    with it and pins minimatch ~10.2.4, and through the glob ^13 of
    Storybook's react-vite docgen plugin, which matches the repository's
    own file patterns in development and requires minimatch ^10.2.2, so no
    fix exists inside their ranges". Reason: after the upgrade the lint
    tooling no longer reaches it, so the old reason would be false, and an
    exception's reason is what the human reviews; the dates record when it
    was accepted, which has not changed.
13. *And GHSA-3g3m-2fjr-6pw4?* Removed: `npm audit` no longer reports it,
    and the **Audit** fails on it today (description; Background).
14. *What if `npm audit` shows an Advisory on the day of building that this
    log does not name?* **Assumption:** the builder fixes it by the same
    means (the refresh, the two upgrades) if they reach it; otherwise it
    stops and reports, and adds no exception of its own. Reason: each
    exception's reason is a judgement the human made in the description;
    "no overrides" rules out the other way. 02 ticket 05 let the builder add
    "one exception of the same kind"; here the kinds are named one by one.
15. *How is ticket 1 RED?* **Assumption:** a new gate test,
    `gates/advisoryFixes/advisoryFixes.test.ts`, reads the committed
    `package-lock.json` and checks the **Fixed versions**:
    - every `cross-spawn` entry is 7.1.1 or later
      (GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f);
    - the `minimatch` that every copy of `eslint`, `@eslint/config-array`
      and `@typescript-eslint/typescript-estree` resolves, by Node's lookup
      from its own folder upwards, is 11.0.8 or later
      (GHSA-c859-jr93-m5j4); a copy whose `dependencies` do not name
      minimatch is skipped.
    It fails today at its assertions (7.0.6, 10.2.6). The lookup and a
    numeric version compare live in the test file; no module. Reason: the
    issue-loop needs a failing test, and the **Audit** itself needs the
    network, which tests never use; the floors keep the fixes from being
    lost to a later lockfile change; a test with no **Shipping code** leaves
    the **Mutation score** as it is. It reads a tracked file, as the
    Renovate gate test reads `renovate.json`, so it runs in the **Mutation
    run** too and joins no exclude list.
16. *What else must ticket 1 show?* `npm run check:audit` green on the day
    of building, the builder's run, no test (as 02 ticket 05); and
    **Verify** green, `check:licenses` included. A licence outside the
    **License allowlist** or a lint finding that needs a change to
    `eslint.config.*` stops the builder: neither file is approved by the
    ticket (`CLAUDE.md`, Ask first). minimatch 11 is BlueOak-1.0.0 and
    cross-spawn MIT, both on the allowlist.

**2. Renovate without a schedule**

17. *What is dropped?* The root `schedule` key, so the groups (npm
    dependencies, github actions, node) and vulnerability alerts run at any
    time; no package rule sets a schedule. **Assumption:**
    `lockFileMaintenance` sets `"schedule": ["at any time"]` instead of
    losing the key. Reason: without the key Renovate falls back to lockfile
    maintenance's own default, before 4am on Monday (05 design log,
    Implementation Results, D1), which would keep the very schedule the
    description drops; `at any time` is Renovate's written value for no
    schedule.
18. *What stays?* `minimumReleaseAge: "14 days"` (description: it stays and
    throttles updates), lockfile maintenance enabled, the presets, the
    **Commit-message parts** and the **Hold rules**. **Assumption:**
    `timezone: "Europe/Berlin"` stays and is still checked. Reason: the
    description names only the schedules; the key changes nothing without a
    schedule and is what a schedule added later would need.
19. *How does the gate check it?* `gates/renovate/` fails a root
    `schedule` of any value, a `schedule` in any package rule or in
    `vulnerabilityAlerts`, and a lockfile maintenance schedule other than
    exactly `["at any time"]`, missing included; the committed-config test
    expects the same. The Monday constant and the "all of Monday" checks
    go; the module's and the test's header comments follow. RED: the
    committed `renovate.json` still holds `on monday`.
20. *Does this supersede an earlier decision?* Yes: 05's D1 (Renovate runs
    all of Monday) and the weekly schedule of 02, Q37. Both logs stay as
    written.
21. *Is `renovate.json` a gate file?* No (02, Q49); its gate test is, and
    the ticket names it.

**Gates touched**

22. *Which gate files do the tickets name?* Ticket 1:
    `quality/audit-exceptions.json` and the new
    `gates/advisoryFixes/advisoryFixes.test.ts`. Ticket 2:
    `gates/renovate/renovate.ts` and `gates/renovate/renovate.test.ts`. Not
    gate files: the dependency pins in `package.json` (only its `verify*`
    and `test*` scripts are), `package-lock.json`, `renovate.json`. So
    `/feature-pipeline` pauses for the human's `go`.
23. *Manual steps?* After the merge the human checks that the next hosted
    Renovate run opens its PRs on a day other than Monday, the lockfile
    maintenance PR included (02, A12: no Renovate validator). The new
    exceptions expire about 2027-03-08, GHSA-g3hv-75wg-m249 on 2027-01-31
    and the qs ones on 2027-02-05; whichever is still reported then needs a
    new decision.

### Design

```mermaid
flowchart LR
  pins["package.json: eslint, typescript-eslint pins"] --> refresh["npm update: Lockfile refresh"]
  refresh --> lock["package-lock.json"]
  lock --> floors["gates/advisoryFixes: Fixed versions"]
  lock --> audit["check:audit (Verify, Daily run)"]
  exc["quality/audit-exceptions.json"] --> audit
  ren["renovate.json: no schedule, 14-day Release age"] --> gate["gates/renovate"]
```

| Path | Change |
| --- | --- |
| `package.json` | `eslint` 10.16.0, `typescript-eslint` 8.75.0, or each the newest release 14 days old (Q8) ✅ |
| `package-lock.json` | upgrades, then a whole **Lockfile refresh**: cross-spawn ≥ 7.1.1, lint minimatch ≥ 11.0.8 ✅ |
| `quality/audit-exceptions.json` | + GHSA-c859-jr93-m5j4, GHSA-qxr8-q827-836c, GHSA-c6wh-w8c3-cv3g; GHSA-g3hv-75wg-m249 reason; − GHSA-3g3m-2fjr-6pw4 ✅ |
| `gates/advisoryFixes/advisoryFixes.test.ts` | the **Fixed versions** in the committed lockfile ✅ |
| `renovate.json` | no root `schedule`; `lockFileMaintenance.schedule` `["at any time"]` ✅ |
| `gates/renovate/renovate.ts`, `renovate.test.ts` | no schedule checks instead of Monday ✅ |

Exceptions after ticket 1 (built on 2026-12-08; reasons in Q11 and Q12):

```json
[
  { "advisory": "GHSA-g3hv-75wg-m249", "reason": "…Stryker…docgen plugin…", "added": "2026-11-02", "expires": "2027-01-31" },
  { "advisory": "GHSA-q8mj-m7cp-5q26", "…": "unchanged" },
  { "advisory": "GHSA-x5fp-wj9c-mxmx", "…": "unchanged" },
  { "advisory": "GHSA-4mjr-xmp4-gh2g", "…": "unchanged" },
  { "advisory": "GHSA-6pq8-jhm2-2vcw", "…": "unchanged" },
  { "advisory": "GHSA-c859-jr93-m5j4", "reason": "…", "added": "2026-12-08", "expires": "2027-03-08" },
  { "advisory": "GHSA-qxr8-q827-836c", "reason": "…", "added": "2026-12-08", "expires": "2027-03-08" },
  { "advisory": "GHSA-c6wh-w8c3-cv3g", "reason": "…", "added": "2026-12-08", "expires": "2027-03-08" }
]
```

Renovate after ticket 2, the changed keys only:

```json
{
  "minimumReleaseAge": "14 days",
  "timezone": "Europe/Berlin",
  "lockFileMaintenance": { "enabled": true, "schedule": ["at any time"], "…": "…" }
}
```

The gate test's fixes, for the PRD to refine:

```ts
const FIXES = [
  { package: 'cross-spawn', fixedIn: '7.1.1', from: 'every entry' },
  { package: 'minimatch', fixedIn: '11.0.8',
    from: ['eslint', '@eslint/config-array', '@typescript-eslint/typescript-estree'] },
];
```

Alternatives:

- ✅ Upgrades and a **Lockfile refresh**, exceptions for the rest. ❌ npm
  `overrides`: the description rules them out; they force versions the
  dependents never declared.
- ✅ The newest release 14 days old when a named one is younger. ❌ Waiting
  for 2026-12-21: not AFK, and **Verify** stays red until then.
- ✅ A whole refresh. ❌ `npm update cross-spawn` alone: leaves every other
  transitive version as the missed runs left it.
- ✅ A gate test on the committed lockfile. ❌ An `npm audit` in a test:
  network. ❌ A ticket without a RED test: the issue-loop stops.
- ✅ `["at any time"]` for lockfile maintenance. ❌ Removing the key:
  Renovate's default brings Monday back.

### Implementation Plan

1. **Advisories.** RED: the **Fixed versions** gate test on the committed
   lockfile. GREEN: the two upgrades, the **Lockfile refresh**, the three
   exceptions, the g3hv reason, the stale exception removed;
   `npm run check:audit` and **Verify** green. Thinnest slice: the Audit
   passes on `main`'s dependency tree.
2. **Renovate.** RED: the Renovate gate test expects no schedule and
   lockfile maintenance at any time. GREEN: `renovate.json` and the gate
   module.

### Trade-offs

- Easier: **Verify** and the **Daily run** go green again, and Renovate's
  PRs come whenever a hosted run finds an update past its **Release age**,
  so fixes no longer wait for a Monday run that may not come.
- Harder: more frequent **Renovate PRs**, each running the **Required
  check** and its **Mutation run**; the 14-day release age is the only
  throttle. Four more exceptions now expire within three months and need a
  new decision if the docgen plugin and Stryker have not moved by then.
- The **Fixed versions** test pins two floors by hand; a later advisory
  needs its own line there only if a ticket adds it.
- Ruled out: npm `overrides`, the Storybook 11 major, a Stryker fork or
  patch, and any change to the qs exceptions.

### Assumptions from write-a-prd

- **A1. A package the lockfile no longer holds is fixed.** **Assumption:**
  the **Fixed versions** test checks only the entries the lockfile holds; a
  cross-spawn, or a lint dependent, that a later change removes is no
  offender, and the test does not require each package to be present.
  Reason: without the package there is no **Dependency path** and so no
  **Advisory**; a presence check would pass before and after the change and
  so be dropped (`CLAUDE.md`, Tests); the RED run at 7.0.6 and 10.2.6 shows
  the lookup finds the entries.
- **A2. The Fixed versions test fails closed.** **Assumption:** versions
  compare by major, minor and patch as numbers; a version that is not plain
  `x.y.z`, or a minimatch a dependent names that the lookup cannot find,
  counts as below its floor. The test compares the list of offenders, each
  with its lockfile path, version and floor, with an empty list. Reason: the
  licence check fails closed on a malformed lockfile (row 03); a version
  the test cannot read is one it cannot vouch for; one list names every
  offender in a single failure.
- **A3. No schedule anywhere but lockfile maintenance.** **Assumption:** the
  Renovate gate fails a `schedule` key in any object of the config, at any
  depth (the walk it already uses for `commitBody` and `automerge`), except
  the root's `lockFileMaintenance`, whose `schedule` must be exactly
  `["at any time"]`. A root `["at any time"]` fails too. Messages:
  `no schedule is allowed; Renovate runs at any time` and
  `lockFileMaintenance schedule must be ["at any time"]`. Reason: the
  description drops the schedule "for all groups"; Q19 names the root, the
  package rules and the vulnerability alerts, and Renovate also reads a
  schedule from other nested objects; one rule over every object covers
  them all, and one written value for "no schedule" keeps the check exact.
- **A4. A refresh that breaks Verify stops the ticket.** **Assumption:** if,
  after the upgrades and the **Lockfile refresh**, **Verify** fails at a
  place outside the files ticket 1 names (a test, a story, the coverage or
  the lint config), the builder stops and reports; it neither narrows the
  refresh nor changes code to fit the new versions. Reason: a failing check
  is fixed at its cause, and the cause would be an unplanned change of
  behaviour that needs a decision (`CLAUDE.md`, Definition of done, Ask
  first); a narrower refresh is the alternative Q6 rejected.

### Assumptions from prd-to-plan

- **P1. The advisories ticket also runs the end-to-end tests.**
  **Assumption:** phase 1 ends with `npm run verify:full` green, not only
  `npm run verify`; phase 2 needs only `npm run verify`. Reason: the
  **Lockfile refresh** moves every transitive dependency, those the app,
  the build and Playwright run on included, so a break there shows only in
  `build` and `test:e2e`; 05's plan ran `verify:full` in every phase that
  touched the app or the end-to-end harness, and the feature PR runs it in
  CI anyway, so finding a break in the ticket keeps A4's stop where the
  change is. Phase 2 changes only `renovate.json` and its gate, which no
  build or flow reads.

## Implementation Results

Deviations the human set before the build, 2026-12-08. They supersede the
answers named; those answers stay as they were written.

- **D1. A targeted lockfile update, not a whole refresh** (supersedes Q6,
  Q7, the "whole refresh" alternative and the `package-lock.json` row of
  the Design, and the words "neither narrows the refresh" in A4; A4's stop
  stands). No `npm update` without package names. After the two upgrades
  of Q8, only the packages that carry the **Advisories** move:
  `cross-spawn`, `minimatch` and `@eslint/config-array`, by name, plus
  whatever the `eslint` and `typescript-eslint` upgrades themselves
  require. The builder then checks with `git diff package-lock.json` that
  no other entry changed; any other entry that moves is reverted, and if it
  cannot be, the builder stops and reports. The exception to the 14-day
  **Release age** of Q7 applies only to the versions of these packages,
  never to the rest of the tree, which keeps its committed versions. Q14's
  "the refresh" reads as this targeted update. Ticket 01 follows.
- **D2. The electron-vite build key follows the lint upgrade** (amends
  Q16 and A4 for this one change; set 2026-12-08 after ticket 01's build
  stopped at lint). With typescript-eslint 8.74.0, `no-deprecated` flags
  `rollupOptions` in `apps/desktop/electron.vite.config.ts`, lines 8, 16
  and 26: "rollupOptions is deprecated. Use rolldownOptions instead".
  Ticket 01 may rename exactly these three keys to `rolldownOptions`,
  their values unchanged, and nothing else in that file. The lint rule and
  `eslint.config.*` stay as they are. `npm run verify` and
  `npm run verify:full` must pass with the new key, the electron-vite
  build and the end-to-end test included. Any other finding still stops
  the builder.
- **D3. PRD user story 5 and the glossary follow D1** (set 2026-12-08 after
  ticket 01's review). `prd.md` user story 5 and the `plan.md` lines that
  ask for a whole **Lockfile refresh** stay as written; D1 supersedes them,
  and ticket 01 marks story 5 as superseded. What was built is a
  **Targeted update**, the term added to `docs/ubiquitous-language.md`,
  whose Advisory rule and example dialogue now teach that procedure and
  leave the whole **Lockfile refresh** to Renovate's lockfile maintenance.
  `docs/feature-checklist.md` row 07 names the versions taken, eslint
  10.15.0 and typescript-eslint 8.74.0, and says Renovate brings 10.16.0
  and 8.75.0 later.
