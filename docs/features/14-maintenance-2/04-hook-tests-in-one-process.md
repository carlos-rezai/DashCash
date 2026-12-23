---
status: open
---
# The hook tests check many cases in one process

## What to build

The tests of the **Dangerous-git hook** and the **Claude folder guard** start a
new shell for every case. In two full runs of `npm test` on 2026-12-23 they were
the slowest files, 156 to 256 s and about 80 s, and they slow down every test
that runs beside them.

- Each test file runs its cases through few shell processes: one `bash` runs the
  hook for many inputs, each in a subshell with its own input, and reports exit
  code and standard error per case. Every case still runs the real hook file
  from start to end; nothing of the hook is copied or stubbed.
- The names, the inputs and the assertions of the cases stay exactly as they
  are: the same number of tests, each reported on its own. A case that fails
  names itself, as today.
- A case that hangs or kills the shell fails its test; it must never leave a
  later case without a result that looks like a pass.
- One shared helper if both files need the same thing, in
  `gates/test-support/`; otherwise none.

This ticket approves exactly these gate files:
`gates/dangerousGitGuard/dangerousGitGuard.test.ts`,
`gates/claudeFolderGuard/claudeFolderGuard.test.ts` and one new helper in
`gates/test-support/`. Nothing under `.claude/` changes: the hooks are only run.
If the hooks themselves would have to change, stop and report.

It changes how existing tests run, so there is no RED commit.

## Acceptance criteria

- [ ] The list of test names of both files is the same before and after; the
      Notes give the two counts.
- [ ] Proof per file, in the Notes: with one expected exit code temporarily
      turned round, exactly that case fails; with the hook replaced for the run
      by a copy outside the repository that always allows, every blocking case
      fails.
- [ ] The Notes give the time of each file alone and in a full `npm test`,
      before and after, measured on the same machine. Both files are clearly
      faster.
- [ ] `npm run verify` is green.

## Blocked by

None — can start immediately.
