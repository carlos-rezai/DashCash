---
status: in-progress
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

- [x] A RED commit adds the tests, through the public functions of the module.
- [x] Tests: a body of three lines is left out; one of four counts; the same
      block outside `scripts/` counts; an uncovered line right before or after
      the block counts; a line that only contains the text (indented, in a
      comment, with another condition) starts no block; a block without its
      closing line counts.
- [x] In a sample repository, a changed thin block passes the check and a
      changed long one fails it.
- [x] `npm run verify` is green.

## Blocked by

None — can start immediately.

## Notes

`findCoverageViolations` gets one new, optional last parameter: the text of the
changed files by path, `ReadonlyMap<string, string>`, empty by default. A file
without a text has no block to leave out, so forgetting it only makes the gate
stricter. `checkCoverage` keeps its signature. Until the parameter exists,
`npm run typecheck` fails on the three calls that pass it.

A checked-out file has LF (`.gitattributes`), but an untracked one can have CRLF,
so the line end is not part of the line; a trailing space is.

The cases that pass from the start were proved with a temporary implementation in
`checkCoverage.ts`, removed afterwards. As the ticket describes it, every new
case passed. Broken in one way at a time, these failed:

| Temporary break | Failing cases |
| --- | --- |
| A block in any folder is left out | the three outside `scripts/` |
| A path that contains `scripts/` is enough | `apps/desktop/scripts/` |
| A body of four lines is left out | both of four lines, the long block in the sample repository |
| Blank and comment lines are not counted | four lines, a comment and a blank one among them |
| Lines are trimmed before the comparison | start and closing line with indentation, with a space behind it, a nested closing brace |
| The start line only has to contain the text | indentation, comment, comment or space behind it |
| The start line only has to name `import.meta.main` | all six start lines, both other conditions among them |
| The closing line only has to start with `}` | closing brace with a comment or a space behind it |
| A block without its closing line ends with the file | all four unclosed blocks |
| A file whose changed lines are all left out is dropped | the script no report lists |
