---
status: done
---
# engines.node as a range within the major

## What to build

`.npmrc` has `engine-strict=true` and `engines.node` equals `.nvmrc`, so a
Node patch from Renovate locks out a machine one patch behind. `engines.node`
becomes a range; `.nvmrc` stays exact, and CI installs that version.

- `gates/verifyScripts/verifyScripts.test.ts`, first: the test "pins the same
  Node version in .nvmrc and engines.node" is replaced by one that checks
  - `.nvmrc` holds one exact version, `major.minor.patch`;
  - `engines.node` has exactly the form `>=<major.minor.patch> <<major>`;
  - `.nvmrc` satisfies the range: at or above the lower bound, compared
    number by number and not as text, and below the upper one;
  - the range stays within one major: the lower bound's major is `.nvmrc`'s,
    and the upper bound is that major plus one.

  The comparison also gets samples that must fail: `.nvmrc` below the lower
  bound, `.nvmrc` in the next major, an upper bound two majors up, a range
  without an upper bound, and `24.9.0` against `>=24.23.0 <25`, which a text
  comparison would pass. No new dependency.
- `package.json`: `"engines": { "node": ">=24.23.0 <25" }`, and the root entry
  of `package-lock.json` follows, with nothing else in the lockfile changed.
- `README.md`, Getting started: the requirement says the range is in
  `package.json` and the exact version CI uses in `.nvmrc`.

This ticket approves exactly these gate files:
`gates/verifyScripts/verifyScripts.test.ts` and, in `package.json`, the
`engines` field. If the comparison goes into a module of its own, it is
`gates/verifyScripts/` too, and this ticket approves it. `renovate.json` and
its gate stay as they are: the Node rule still covers both files.

## Acceptance criteria

- [x] A RED commit changes the gate test, and it fails on `24.23.0`.
- [x] Every failing sample above is reported.
- [x] `.nvmrc` is unchanged, and `engines.node` is `>=24.23.0 <25`.
- [x] A clean `npm ci` succeeds and leaves `package-lock.json` unchanged.
- [x] `npm run verify` is green, the Renovate gate included.

## Blocked by

- Blocked by `04-install-script-allowlist.md` (both change `package.json`)

## Notes

- The comparison is `findNodeRangeProblems` in
  `gates/verifyScripts/nodeRange/`; it compares versions with `localeCompare`
  and `numeric: true`, so no dependency was added.
- Clean install: in a fresh local clone in a temporary folder outside the
  repository, with the changed `package.json` and `package-lock.json` copied
  in, `npm ci` exited 0 on Node 24.23.0 and `package-lock.json` had the same
  git object hash before and after. The clone was deleted afterwards.
- Mutation run limited to `nodeRange.ts`: score 100.00, 69 mutants, all
  killed, no survivors.
