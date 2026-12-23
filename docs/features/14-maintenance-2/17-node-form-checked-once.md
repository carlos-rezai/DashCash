---
status: open
---
# The form of the Node version is checked once

## What to build

The last test of `gates/verifyScripts/verifyScripts.test.ts`, "holds one exact
Node version in .nvmrc and a range up to a major in engines.node", checks two
forms that `findNodeRangeProblems` already checks, more strictly, on the same
committed files (`gates/verifyScripts/nodeRange/nodeRange.test.ts`).

- Remove that test with its comment, and what only it used (the `engines` field
  of the type, the file reader if nothing else needs it).

This ticket approves exactly one gate file,
`gates/verifyScripts/verifyScripts.test.ts`. There is no RED commit.

## Acceptance criteria

- [ ] Before the removal, for each of the two forms, a temporary break of the
      committed file (`.nvmrc` as `24`, `engines.node` as `24.x`) fails the test
      in `nodeRange.test.ts` too. The Notes record both; the files are restored.
- [ ] `nodeRange.ts` and its test are unchanged.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `16-verb-first-workflow-readers.md` (the same file)
