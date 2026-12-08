# 07 dependency-maintenance: refactor plan

## Problem Statement

The dependency-maintenance feature is merged: the **Audit** is green again
without npm `overrides`, through two upgraded lint pins (eslint 10.15.0,
typescript-eslint 8.74.0) and a **Targeted update** of the packages that
carry the **Advisories**; what no upgrade reaches has an **Audit exception**
with a reason that names its **Dependency paths**; the **Stale audit
exception** is gone; a gate test holds the **Fixed versions** in the
committed lockfile; and Renovate runs without a schedule, its lockfile
maintenance at any time, throttled only by the 14-day **Release age**.

Almost everything the feature built is a gate file (`CLAUDE.md`, "Ask
first"): `gates/advisoryFixes/advisoryFixes.test.ts`,
`gates/renovate/renovate.ts`, `gates/renovate/renovate.test.ts` and
`quality/audit-exceptions.json`. No **Refactor step** may change those. What
is left is the feature's code outside them, read against `CLAUDE.md`,
`docs/conventions.md` and `docs/ubiquitous-language.md`:

- **Problems flagged in the tickets' Notes and the Implementation Results.**
  None. Ticket 01's Notes record how each case of the **Fixed versions** test
  was shown failing, the versions taken, the lockfile entries that changed,
  the `check:audit` result and the expiry date; ticket 02's Notes record the
  manual check after the merge and the expiries to watch. D1 to D3 are
  decisions already built, not findings.
- **`renovate.json`.** One key removed and one value changed; the file keeps
  the shape and order the 02 and 05 gates pin. Nothing to move.
- **`package.json` and `package-lock.json`.** Two exact pins and the entries
  the **Targeted update** changed (ticket 01, Notes). Data, not code: a
  refactor has nothing to move there, and any change to the lockfile is a
  dependency change, not a behaviour-preserving one.
- **`apps/desktop/electron.vite.config.ts`.** Exactly the three keys D2
  renamed from `rollupOptions` to `rolldownOptions`, values unchanged.
  Nothing else in the file is this feature's code.
- **Docs.** The glossary's new terms (**Release age**, **Lockfile refresh**,
  **Targeted update**, **Dependency path**, **Fixed version**, **Stale audit
  exception**), its two relationships and the example dialogue match what was
  built, D1's **Targeted update** included. No other doc in the repository
  still describes Renovate on Mondays, a weekly schedule or a whole refresh
  done by hand (`README.md`, `docs/quality-gates.md`, `docs/concept.md`,
  `docs/conventions.md` and `CLAUDE.md` checked). The renumbered feature rows
  in `docs/feature-checklist.md`, `README.md`, `docs/quality-gates.md` and
  the glossary agree with each other.
- **Design.** The feature has no prototype part (design log, Background), so
  there is nothing to hold 1:1 against `docs/design/`.

Every finding in the feature's code sits in a gate file; they are listed
under Further Notes for the human.

## Solution

No **Refactor step**. The code a refactor may change is either data (pins,
lockfile, exceptions) or a three-key rename with nothing left to move, and
the docs agree with what was built. The findings that are worth a change all
touch gate files, so this plan records them for the human instead of
planning them (Further Notes). Per the refactor loop, a plan with no steps
ends it: no refactor pull request is opened.

## Commits

None. No commit after this plan's own.

## Decision Document

- **Scope.** The feature's own code outside the gate files:
  `renovate.json`, the two pins in `package.json`, `package-lock.json`, the
  three keys in `apps/desktop/electron.vite.config.ts`, and the glossary
  entries the feature added. Nothing in them needs a behaviour-preserving
  change.
- **Gate files stay as merged.** `gates/advisoryFixes/`, `gates/renovate/`
  and `quality/audit-exceptions.json` are gate files under `CLAUDE.md`'s "Ask
  first", and a refactor plan is never the approval for one. Each finding
  there is a Further Note.
- **Dependencies stay as merged.** No pin, lockfile entry or exception moves
  in a refactor: each is a decision of the design log (Q8, D1, Q11, Q12), and
  changing one changes what is installed. eslint 10.16.0 and
  typescript-eslint 8.75.0 come through Renovate's npm group once past their
  **Release age** (design log Q8).
- **Behaviour kept.** `npm run check:audit` passes; the **Fixed versions**
  test finds no offender; `findRenovateViolations` keeps its signature and
  messages; the **App build** keeps its three inputs and the preload's CJS
  output.

## Testing Decisions

- A good test asserts what a gate sees, not how it is built: the offending
  lockfile entries, the violations `findRenovateViolations` returns for a
  sample config, the committed `renovate.json`'s keys.
- No step, so no test is added. The coverage the feature left is the
  committed-lockfile test of `gates/advisoryFixes/` and the sample and
  committed-config tests of `gates/renovate/`; `findRenovateViolations` is
  mutated by **Mutation testing**.
- One gap: the **Fixed versions** test's lookup and version compare have no
  committed tests of their own. Ticket 01 showed each case failing with a
  throwaway script that rewrote the lockfile and restored it, and the code
  lives in the test file, so **Mutation testing** does not reach it either.
  Closing the gap means a module and tests under `gates/advisoryFixes/`, a
  gate file (Further Notes).
- Prior art, if the human approves the Further Notes: the **Problem finder**
  beside its gate test, as in `gates/renovate/` and the gate folders 05 split
  out; `scripts/checkLicenses/` for reading the lockfile's `packages` object.

## Out of Scope

- Every gate file: `gates/advisoryFixes/advisoryFixes.test.ts`,
  `gates/renovate/renovate.ts`, `gates/renovate/renovate.test.ts`,
  `quality/audit-exceptions.json` (`CLAUDE.md`, "Ask first").
- Any dependency change: the eslint and typescript-eslint pins, the lockfile,
  npm `overrides`, Storybook 11, a Stryker fork or patch (design log Q3,
  Trade-offs).
- The **Audit exceptions**' reasons and dates and the qs entries (design log
  Q11 to Q13).
- `apps/desktop/electron.vite.config.ts` beyond the three keys D2 renamed:
  the rest of the file is 04's.
- The design log, PRD, plan and tickets of 07, which stay as written; D3
  already marks PRD user story 5 and the plan's whole-refresh lines as
  superseded.
- Bugs against `docs/design/`: none, the feature has no prototype part.

## Further Notes

For the human. None of these is a step, because each touches a gate file.

- **The Fixed versions finder is not a mutated module.** `findOffenders`,
  `resolveFrom`, `meetsFloor` and `endsInPackage` live in
  `gates/advisoryFixes/advisoryFixes.test.ts`, which the design log chose on
  purpose (Q15: no module, the **Mutation score** unchanged). Every other
  gate folder keeps its **Problem finder** as the module beside its test
  (glossary: "Each part of the **Gate wiring** has one gate folder; its
  **Problem finder**, if it has one, is the module beside the test"), and
  the cases ticket 01 proved by hand (numeric compare, Node's lookup order,
  not plain `x.y.z`, a named minimatch not found, a dependent that does not
  name minimatch, a package the lockfile does not hold) are not committed.
  Moving the finder into `gates/advisoryFixes/advisoryFixes.ts`, taking the
  `packages` object and the table as parameters, with sample-lockfile tests
  for each of those cases, would let **Mutation testing** guard it. Gate
  file; the **Break threshold** may need a fresh measurement after it.
- **The lockfile is read twice.** The **Fixed versions** test's
  `readPackages` repeats what `scripts/checkLicenses/` does with the
  lockfile's `packages` object (parse, `isRecord` on the root and on
  `packages`), with a thrown error where the licence check returns a
  violation. A shared reader in `scripts/` would serve both, once the finder
  above is a module. Gate file.
- **A comment line past the width.** In `gates/renovate/renovate.ts`, the
  comment above `findRenovateViolations` has one line that runs to about
  100 columns: "base settings hold, no schedule, lockfile maintenance at any
  time" was inserted without rewrapping the paragraph, as 05's refactor plan
  found in the protocol module. Rewrapping it changes no behaviour. Gate
  file.
- **"floor" next to Fixed version.** The **Fixed versions** test names a
  package's **Fixed version** `fixedVersion` in its table and `floor` in each
  offender. The glossary has no "floor"; naming the offender's field
  `fixedVersion` too would keep one term. Gate file.
- **The lockfile maintenance check matches by set.** `renovate.ts` compares
  `lockFileMaintenance.schedule` with `["at any time"]` through
  `hasSameItems`, which sorts both sides; with one item the result is the
  same as an exact compare, so no behaviour hangs on it. Noted only so a
  later second item does not turn the check order-blind unnoticed. Gate
  file.
- **Manual check and expiries, from ticket 02's Notes.** The next hosted
  Renovate run should open its PRs on a day other than Monday, the lockfile
  maintenance PR included. Expiries to watch: GHSA-g3hv-75wg-m249 on
  2027-01-31, the qs entries on 2027-02-05, GHSA-c859-jr93-m5j4,
  GHSA-qxr8-q827-836c and GHSA-c6wh-w8c3-cv3g on 2027-03-08.
- **The feature's status.** With no step and no refactor pull request,
  row 07 of `docs/feature-checklist.md` stays `done`; whether it becomes
  `refactored` without a refactor pull request is the human's call.
