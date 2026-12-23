---
status: open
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

- [ ] With the `.npmrc` line temporarily removed from `.github/CODEOWNERS`, the
      new case fails, and only it. The Notes record it; the file is restored.
- [ ] `npm run verify` is green.

## Blocked by

None — can start immediately.
