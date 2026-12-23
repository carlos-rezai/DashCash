---
status: open
---
# The formatting tree test goes, its checks stay

## What to build

`gates/formatting/formattingTree.test.ts` went over its 60 s limit twice on the
human's machine, never in CI. Measured on 2026-12-23:

- Alone on an idle machine it takes about 3.6 s. In two full runs of `npm test`
  it took 27 s once and under 11 s once.
- It waits for a turn beside tests that start many processes (ticket 04). It
  also took 54 s twice alone and 3.6 s minutes later; that was not explained,
  and the timeout itself was not reproduced.
- What it runs, `format:check` on the repository, is already the first step of
  **Verify**. The work is done twice, so a longer limit is not the fix.

Before anything is deleted:

- List in the Notes every assertion the file makes, those it makes by the way it
  runs included (which script, from which folder, with which configuration and
  ignore file, which exit code), and beside each the place that covers it:
  `format:check` in `verify`, or a named test in a gate test file. Show each by
  a temporary break: break what the assertion guards, and see the named place
  fail.
- Anything not covered moves into an existing gate test,
  `gates/formatting/formatting.test.ts` or
  `gates/verifyScripts/verifyScripts.test.ts`, with the proof that it fails
  without what it covers.

Then:

- Delete `gates/formatting/formattingTree.test.ts`.
- `vitest.stryker.config.ts` excludes the two whole-repository test files left,
  by name; its comment and the pin in
  `gates/mutationTesting/mutationTesting.test.ts` follow exactly.

This ticket approves exactly these gate files:
`gates/formatting/formattingTree.test.ts` (deleted),
`gates/formatting/formatting.test.ts`, `gates/verifyScripts/verifyScripts.test.ts`
(both only to take over an uncovered assertion), `vitest.stryker.config.ts` and
`gates/mutationTesting/mutationTesting.test.ts`. The lint tree test stays as it
is.

## Acceptance criteria

- [ ] The Notes hold the list: assertion, where it is covered, temporary break,
      result. It is complete before the file is deleted.
- [ ] Every assertion that was not covered has moved, and fails without what it
      covers.
- [ ] A RED commit changes the pin in `mutationTesting.test.ts` to the two
      files left, and it fails.
- [ ] With an unformatted file in the tree, `npm run verify` fails at its first
      step; the file is removed afterwards. The Notes record the output.
- [ ] The reviewer has checked the list against the deleted file line by line
      and repeated at least one break.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `04-hook-tests-in-one-process.md` (the load it names)
