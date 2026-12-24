---
status: done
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

- [x] The Notes hold the list: assertion, where it is covered, temporary break,
      result. It is complete before the file is deleted.
- [x] Every assertion that was not covered has moved, and fails without what it
      covers.
- [x] A RED commit changes the pin in `mutationTesting.test.ts` to the two
      files left, and it fails.
- [x] With an unformatted file in the tree, `npm run verify` fails at its first
      step; the file is removed afterwards. The Notes record the output.
- [x] The reviewer has checked the list against the deleted file line by line
      and repeated at least one break.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `04-hook-tests-in-one-process.md` (the load it names)

## Notes

### Correction

What to build says the timeout itself was not reproduced. It was, later on
2026-12-23: during ticket 01's build (`verify:full`, 65.9 s against the 60 s
limit) and again in a reviewer's `verify` run of ticket 02.

### What the file asserts, and what covers it

Read from `formattingTree.test.ts`, `runNpmScript.ts` (`prependRootBin`
included) and `buildCleanEnv` in `sampleRepository.ts`. Every break was run on
2026-12-23 and undone at once. "Verify" is `npm run verify` stopping at its
first step, `format:check`; a quoted name is a test in the file named. The tree
test itself was run beside every break except those of row 7.

| # | Assertion | Covered by | Temporary break | Result |
| --- | --- | --- | --- | --- |
| 1 | The working tree is formatted, files git does not track yet included (line 22, `toBe(0)`) | Verify | An unformatted file in the root, `.github/`, `packages/domain/src/money/` and `docs/` | Verify failed, exit 1, and named all four. Tree test failed too |
| 2 | Exit code 0 and nothing else: not 1 (unformatted), not 2 (Prettier could not read a file) | Verify; `&&` pinned by `verifyScripts.test.ts` "runs the gates of verify in order, failing fast" | a) Row 1. b) A root file with a syntax error. c) `\|\|` for the `&&` after `format:check` | a) Exit 1. b) Exit 2. c) The named test failed, with three more in that file. Tree test failed in a and b |
| 3 | The script `format:check` exists; the helper throws without it | Verify; `verifyScripts.test.ts` "runs each gate once with its tool" | Script deleted from `package.json` | Verify: `Missing script: "format:check"`, exit 1. The named test failed. Tree test failed too |
| 4 | It runs the command `package.json` holds, `prettier --check .`, not a copy of it | Verify runs the same script; its text is pinned by "runs each gate once with its tool" and `formatting.test.ts` "format:check fails on any file Prettier would change" | Script changed to `prettier --check packages`, an unformatted file in the root | Both named tests failed. The tree test **passed**: it never pinned the text |
| 5 | It runs in the repository root, so `.` is the whole repository | Verify: npm runs a script in the folder of its `package.json` | Files of row 1, `npm run format:check` started in `docs/` | Exit 1, all four named, the one in the root included |
| 6 | It runs the repository's own Prettier: installed, and first on the PATH (`rootBin`) | Verify: `npm run` puts the root `node_modules/.bin` first; `formatting.test.ts` "format:check passes on a formatted tree" | a) Prettier's three files taken out of `node_modules/.bin`. b) Another `prettier` that always exits 0 put first on the PATH, with the files of row 1 | a) Verify failed, exit 1, command not found; the named test failed; tree test too. b) Verify still ran the repository's Prettier, exit 1; tree test failed too |
| 7 | The clean environment: no `GIT_*`, no `PR_TITLE`, empty `GITHUB_HEAD_REF` and `GITHUB_REF_NAME` do not change the result | Verify: Prettier does not read them | `GIT_DIR`, `GIT_WORK_TREE`, `PR_TITLE` and both `GITHUB_*` set, with the files of row 1 | Verify failed as in row 1, same four files, exit 1 |
| 8 | It uses the root `.prettierrc.json` | Verify; `formatting.test.ts` "resolves to Prettier defaults with single quotes" | `singleQuote: false` | Verify failed, 449 files. The named test failed. Tree test failed too |
| 9 | No nested config makes a folder differ | Verify | `packages/domain/.prettierrc.json` with `singleQuote: false` | Verify failed, 19 files. Tree test failed too; no other test in `gates/formatting/` did |
| 10 | It uses the root `.prettierignore` | Verify; `formatting.test.ts` "ignores README.md" and "format:check never checks the ignored files" | `*.md` deleted from it | Verify failed, 251 files. The named tests failed. Tree test failed too |
| 11 | It also uses `.gitignore`, as Prettier does by default | Verify | An unformatted `results.sarif`, then its line deleted from `.gitignore` | With the line `format:check` passed; without it Verify failed on that file. Tree test failed too |
| 12 | A failure prints Prettier's output (`result.output`) | Verify prints it | Row 1 | The file names are in the output below |
| 13 | It runs in every Verify and in CI, being part of `npm test` | `verifyScripts.test.ts` "runs the gates of verify in order, failing fast" and "runs exactly verify, the App build, then the end-to-end tests from verify:full, failing fast"; `pushWorkflow.test.ts` "runs exactly npm ci, then npm run verify in the verify job"; `pullRequestWorkflow.test.ts` pins `npm run verify:full` (named in the review, by reading) | a) `format:check` taken out of `verify`. b) Also out of `VERIFY_GATES`. c) `npm run verify` taken out of `verify:full`, and replaced by `npm run test` in `ci.yml` | a) The first named test failed. b) That test passes, but "runs the quarantine check as the last of the fifteen gates of verify" failed. c) The other two named tests failed. An unformatted root file was there each time, so the tree test failed too |
| 14 | `format:check` ends within the time limit, 60 s | For the command itself: `formatting.test.ts`, limit 30 s | 61 s of waiting put before `prettier --check .` | "format:check passes on a formatted tree" and the three other `format:check` tests timed out; the tree test too |

Not an assertion of the file: that the ignore files do not ignore too much, or
that Stryker leaves the file out (the pin in `mutationTesting.test.ts`).

### What goes with the file

Two side effects of running the same check a second time, inside `npm test`.
Neither is moved: only a second run over the repository could keep them, which
is what this ticket removes.

- **A limit on the time for the whole repository.** Row 14 covers a slow
  command, not a repository that takes over 60 s. That limit is the timeout
  this ticket is about. Verify has no limit of its own; it waits for the exit
  code.
- **A look at the tree later in the same run.** With `lint` changed to leave an
  unformatted file behind, `format:check` had already passed and the tree test
  failed; the next Verify failed at its first step. After the deletion only the
  next Verify reports such a file. `npm test` alone no longer reports
  formatting either. Committed files are not affected: CI checks them in the
  first step of Verify (rows 1 and 13).

Nothing else was uncovered, so nothing moved into `formatting.test.ts` or
`verifyScripts.test.ts`.

A limit of row 13: `format:check` replaced by another gate in both `verify` and
`VERIFY_GATES` would keep the count at fifteen. That is rewriting the pin
itself, in a gate file; it was not run.

### Verify with an unformatted file

The four files of row 1 in the tree; they are removed. The chain npm prints
first is shortened, colours are left out.

```
> verify
> npm run format:check && npm run lint && npm run typecheck && ...

> format:check
> prettier --check .

Checking formatting...
[warn] .github/sample.yml
[warn] docs/features/14-maintenance-2/docsSample.ts
[warn] packages/domain/src/money/moneySample.ts
[warn] rootSample.ts
[warn] Code style issues found in 4 files. Run Prettier with --write to fix.
```

Exit code 1; `lint` did not start.

### RED

The pin names the two files left. Two tests of `mutationTesting.test.ts` fail,
both because `vitest.stryker.config.ts` still lists `formattingTree.test.ts`:
"excludes exactly the two whole-repository test files, by name" and "keeps
every other setting of the root config, its exclude included".
