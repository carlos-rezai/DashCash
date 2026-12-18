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

- [ ] A RED commit inverts the third merge case in
      `scripts/checkTickets/checkTickets.test.ts`, and it fails on
      commitlint 21.2.x.
- [ ] `apps/desktop/package.json` pins `vite` and `package.json` pins
      `dependency-cruiser`, `@commitlint/is-ignored`, `@commitlint/lint`
      and `@commitlint/load` exactly at the versions the 14-day rule picks;
      no other pin changes, no `overrides`.
- [ ] `git diff package-lock.json` changes only those packages, semver,
      and what the upgrades require; the Notes list the entries that
      changed.
- [ ] `quality/audit-exceptions.json` is unchanged and `npm run check:audit`
      is green.
- [ ] `npm run verify` and `npm run verify:full` are green.

## Blocked by

None — can start immediately.

## Notes
