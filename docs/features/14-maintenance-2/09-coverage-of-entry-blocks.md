---
status: open
---
# The coverage gate leaves out thin entry blocks

## What to build

The body of a script's `if (import.meta.main)` runs only in a process of its
own, so no coverage report ever counts it. A changed line there is always
"not covered", although the script's tests run it.

`scripts/checkCoverage/checkCoverage.ts` leaves out the **Changed lines** of a
thin entry block:

- only in a file under `scripts/`;
- the block starts at a line that is exactly `if (import.meta.main) {` and ends
  at the next line that is exactly `}`, both without indentation;
- its body has at most three lines, blank and comment lines counted. A longer
  block counts in full, as today: logic belongs in a tested function;
- the lines left out are the first line, the body and the closing line, nothing
  else in the file. A file whose only **Changed lines** are left out is no
  violation, but a file no report lists still is.

Everything else about the gate stays, the **Coverage threshold** included. The
glossary's **Changed-lines coverage** names the exception.

This is an exemption in a gate, chosen by the human over measuring child
processes. This ticket approves `gates/coverage/coverage.test.ts`, only if it has
to pin something new.

## Acceptance criteria

- [ ] A RED commit adds the tests, through the public functions of the module.
- [ ] Tests: a body of three lines is left out; one of four counts; the same
      block outside `scripts/` counts; an uncovered line right before or after
      the block counts; a line that only contains the text (indented, in a
      comment, with another condition) starts no block; a block without its
      closing line counts.
- [ ] In a sample repository, a changed thin block passes the check and a
      changed long one fails it.
- [ ] `npm run verify` is green.

## Blocked by

None — can start immediately.
