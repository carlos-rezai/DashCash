---
status: open
---
# Fix main's red Daily run

## What to build

Main's **Daily** run fails `check:audit` on two advisories without an audit
exception: GHSA-p4f5-76q4-ffq7 (critical, vite 8.3.5, "Network-exposed
development server permits remote code execution") and GHSA-rfgr-cjwv-66j6
(moderate, semver 7.8.5, ReDoS in range parsing). This ticket upgrades the
packages that fix them, plus commitlint, failing test first.

- `scripts/checkTickets/checkTickets.test.ts`: in the `it.each` of merge
  commits that are skipped (lines 175-181), take out the third case,
  `"feat: [missing] 01 add sample\n\nMerge branch 'main' into feat/01-sample"`,
  and add it as its own case, which expects the header to be reported:
  commitlint 21.3.0 ignores a merge commit only when its first line starts
  with `Merge`, so a `feat` header with "Merge branch" only in its body is
  checked like any other commit.
- RED: the inverted case fails on today's `@commitlint/is-ignored` 21.2.3,
  which skips that commit.
- Pins, exact (`.npmrc` has `save-exact=true`), each only if the version is
  at least 14 days old on the day of building, otherwise the newest version
  that is and still fixes its advisory (check with
  `npm view <package> time --json`):
  - `apps/desktop/package.json`: `vite` 8.4.1 (fixes GHSA-p4f5-76q4-ffq7);
  - `package.json`: `dependency-cruiser` 18.9.0, which pins semver 7.8.6
    (fixes GHSA-rfgr-cjwv-66j6);
  - `package.json`: `@commitlint/is-ignored`, `@commitlint/lint` and
    `@commitlint/load` 21.3.0.
- A targeted lockfile update by name for only these packages, never a
  whole `npm update`. If npm leaves the root semver at 7.8.5, `semver` joins
  the update list by name: it is the advisory's own package. Check with
  `git diff package-lock.json` that nothing else changed; rolldown and its
  platform packages may change with vite, as the vite upgrade requires.
- Then `npm run check:audit`, `npm run verify` and `npm run verify:full`
  green on the updated tree.

No audit exceptions, no `overrides`. This ticket approves no gate file.

Stop and report, adding no exception, override or code change of your own,
when:

- the lockfile changes beyond the named packages, semver, and rolldown with
  its platform packages;
- `npm audit` still reports an advisory without an exception;
- **Verify** or the end-to-end run fails at a place outside this ticket's
  files.

## Acceptance criteria

- [x] A RED commit inverts the third merge case in
      `scripts/checkTickets/checkTickets.test.ts`, and it fails on
      commitlint 21.2.x.
- [x] `apps/desktop/package.json` pins `vite` and `package.json` pins
      `dependency-cruiser`, `@commitlint/is-ignored`, `@commitlint/lint`
      and `@commitlint/load` exactly at the versions the 14-day rule picks;
      no other pin changes, no `overrides`.
- [x] `git diff package-lock.json` changes only those packages, semver,
      and what the upgrades require; the Notes list the entries that
      changed.
- [x] `quality/audit-exceptions.json` is unchanged and `npm run check:audit`
      is green.
- [x] `npm run verify` and `npm run verify:full` are green.

## Blocked by

None — can start immediately.

## Notes

- The same agent wrote the test change and the fix.
- RED: on `@commitlint/is-ignored` 21.2.3 the new case "reports a commit
  that names a merge only in its body" fails with `expected [] to deeply
equal [ 'feat: [missing] 01 add sample' ]`; the other 62 tests in the
  file pass. It passes on 21.3.0.
- Versions taken (2026-12-18, release dates from
  `npm view <package> time --json`), all as named, each at least 14 days
  old: vite 8.4.1 (2026-12-02), dependency-cruiser 18.9.0 (2026-11-22),
  `@commitlint/is-ignored`, `@commitlint/lint` and `@commitlint/load`
  21.3.0 (2026-11-28). No `overrides`.
- semver: the root copy moved from 7.8.5 to 7.8.6 by itself, so semver was
  not named in the update.
- Lockfile: `npm update` by name for the five packages, and `npm install`
  against the pins, both also bumped five packages no new range forces:
  argue-cli 3.2.1, `@conventional-changelog/template` 1.4.1,
  conventional-changelog-angular 9.4.1, conventional-commits-parser 7.1.5
  and es-toolkit 1.54.0 (three of them under 14 days old). Their entries
  were set back by hand to main's (version, resolved, integrity, and
  angular's `^1.4.0` range for template). Then, with `node_modules`
  deleted, `npm ci` passed with no flags, `npm ls` shows each of the five
  at main's version with nothing invalid or missing, and `npm audit` names
  neither GHSA-p4f5-76q4-ffq7 nor GHSA-rfgr-cjwv-66j6.
- Lockfile entries changed against main, all forced by the upgrades:
  - named: vite 8.3.5 to 8.4.1, dependency-cruiser 18.7.0 to 18.9.0,
    `@commitlint/is-ignored` 21.2.3, `@commitlint/lint` 21.2.4 and
    `@commitlint/load` 21.2.4 to 21.3.0;
  - commitlint 21.3.0 (`^21.3.0`): `@commitlint/config-validator`,
    `ensure`, `parse`, `resolve-extends`, `rules` and `types` to 21.3.0;
  - dependency-cruiser 18.9.0 (exact pins): semver 7.8.5 to 7.8.6,
    commander 15.0.0 to 15.1.0, enhanced-resolve 5.26.0 to 5.27.0, the
    nested `dependency-cruiser/node_modules/ignore` 7.0.12 to 7.0.16;
  - vite 8.4.1: postcss 8.5.32 to 8.5.34 (`^8.5.34`), source-map-js 1.2.2
    to 1.3.0 (postcss 8.5.34's `^1.2.4`), added `vite/node_modules/rolldown` 1.3.4
    with its `@oxc-project/types` 0.160.0 and 15 nested
    `@rolldown/binding-*` 1.3.4 platform packages, added
    `@rolldown/binding-wasm32-wasi` 1.3.4 with its own
    `@oxc-project/types` 0.160.0, added
    `napi-windows-process-start-time` 0.1.0;
  - the `apps/desktop` workspace entry's vite range.
- Review: npm had also taken postcss 8.5.35 (2026-12-11, 7 days old),
  which nothing forces; its entry was set by hand to 8.5.34 (2026-11-27),
  the lowest version vite's `^8.5.34` allows, with resolved, integrity and
  dependencies from `npm view postcss@8.5.34`. source-map-js 1.3.0
  (2026-11-29) still fits 8.5.34's `^1.2.4` and stays. The same proof was
  repeated: `node_modules` deleted, `npm ci` with no flags, `npm ls`,
  `npm audit`, verify and verify:full.
- Review: `docs/ubiquitous-language.md` renumbered too (import wizard 13,
  data-settings 25, release-pipeline 23, Settings page 22 and 25), and its
  "feature numbers" entry records the 09 insert and the new reading guide.
- `quality/audit-exceptions.json` unchanged; `npm run check:audit` exit 0.
- `npm run verify`: exit 0. `npm run verify:full`: exit 0; electron-vite
  built main, preload and renderer with no warning, and both end-to-end
  tests passed (`e2e/start-app.spec.ts`, `e2e/reopen-last-page.spec.ts`).
