---
status: in-progress
---
# The advisory-fix logic is a mutated module

## What to build

`gates/advisoryFixes/advisoryFixes.test.ts` holds its own logic: comparing
versions, walking `node_modules` paths, finding offenders. It is only ever run on
the committed lockfile, so nothing shows that it would find one, and Stryker does
not mutate test files.

- `gates/advisoryFixes/advisoryFixes.ts`: the logic as a **Problem finder**, a
  function that takes the lockfile's packages and the list of **Fixed versions**
  and returns the offenders. No file access. `FixedVersion` is its type.
- "Floor" is called **Fixed version**, in names, comments and the offenders'
  field.
- `scripts/readLockfilePackages/readLockfilePackages.ts`, with its test: the
  packages object of a parsed lockfile, `undefined` when the lockfile or its
  packages is not a plain object. `scripts/checkLicenses/checkLicenses.ts` and
  the advisory gate both use it; neither keeps its own. The messages of
  checkLicenses stay.
- `gates/advisoryFixes/advisoryFixes.test.ts` keeps its check of the committed
  lockfile, its list of **Fixed versions** unchanged, and gains cases on invented
  packages.

This ticket approves exactly these gate files:
`gates/advisoryFixes/advisoryFixes.ts` (new) and
`gates/advisoryFixes/advisoryFixes.test.ts`.

## Acceptance criteria

- [x] A RED commit adds the tests; they fail because the modules do not exist.
- [x] Cases: below, at and above the **Fixed version** by major, minor and
      patch, compared as numbers (10 above 9); a version that is not plain x.y.z
      is an offender; "every entry" finds a nested one; a named dependent is
      judged at the copy Node would load, its own before an enclosing one before
      the root; a named package not found is an offender; a dependent that does
      not name the package, or is not in the lockfile, is none; a package whose
      name only ends like the wanted one is none.
- [x] A mutation run narrowed to the two new modules leaves no **Surviving
      mutant** that a test could kill; the Notes give the score and name any
      equivalent one. Do not change `stryker.config.js`; narrow it on the command
      line.
- [x] `npm run verify` is green.

## Blocked by

None — can start immediately.

## Notes

Mutation run, `stryker.config.js` unchanged:

```bash
npm run test:mutation -- --mutate "gates/advisoryFixes/advisoryFixes.ts,scripts/readLockfilePackages/readLockfilePackages.ts" --reporters clear-text
```

Score 100.00: 111 mutants, 107 killed, 4 timed out (which count as detected),
0 survived. No equivalent mutant is left.

The first run, on the logic moved as it was, scored 98.26 (115 mutants) with
two survivors. No test could kill either, so the code changed shape:

- `difference > 0` to `>= 0` in the version comparison: the line was only
  reached when the difference was not 0. The comparison now takes the first
  part that differs, or 0, and asks `>= 0`.
- `path === undefined ? '' : versionOf(packages[path])` with the condition
  `false`: reading the entry at an undefined path gives the empty version
  anyway. The "not found" path is now filled in first and read like any other.
