---
status: in-progress
---
# The code owners test names `.npmrc`

## What to build

Since feature 12, `.npmrc` is a gate file in `CLAUDE.md` and has its line in
`.github/CODEOWNERS`, but the list in `gates/codeOwners/codeOwners.test.ts` lacks
it, so the line could go unnoticed.

- `.npmrc` joins `GATE_FILE_PATTERNS`, at its place in the order of `CLAUDE.md`'s
  list.

This ticket approves exactly one gate file,
`gates/codeOwners/codeOwners.test.ts`. `.github/CODEOWNERS` does not change. The
new case passes from the start, so there is no RED commit.

## Acceptance criteria

- [x] With the `.npmrc` line temporarily removed from `.github/CODEOWNERS`, the
      new case fails, and only it. The Notes record it; the file is restored.
- [x] `npm run verify` is green.

## Blocked by

None — can start immediately.

## Notes

- Break: with the `/.npmrc` line removed from `.github/CODEOWNERS`, 1 of 15
  tests fails, `owns the gate file .npmrc explicitly`, with
  `expected undefined to deeply equal [ '@carlos-rezai' ]`. The file is
  restored, and its blob hash matches the committed one.
- No other gate file of `CLAUDE.md`'s list is missing from
  `GATE_FILE_PATTERNS`.
