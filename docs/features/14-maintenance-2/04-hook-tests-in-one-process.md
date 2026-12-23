---
status: done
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

## Notes

**Tried, not kept.** The files did not get faster, so the third criterion does
not hold. The human decided on 2026-12-23 to drop the change: both test files
are as they were, the helper is deleted, and the criteria stay unticked. The
notes below describe the version that was tried; `npm run verify` was green
with it.

The time can only be won in the Dangerous-git hook itself, with bash's own
`[[ =~ ]]` in place of the pipes into `grep`. That is under `.claude/`, so the
human builds it: see the gate-maintenance-2 row of `docs/feature-checklist.md`.
Until then a case of the hook's tests can still go over its 15 s limit on a
loaded machine.

### Test names

41 (Dangerous-git hook) and 91 (Claude folder guard), before and after:
the same names in the same order.

### Times

Vitest's time per file in seconds, the two versions measured back to back:

| | before | after |
| --- | --- | --- |
| Folder guard alone | 39.5 | 38.1 |
| Git guard alone | 109.5 | 110.7 |
| Folder guard in a full run | 65.3 | 65.0 |
| Git guard in a full run | 134.2 | 135.7 |
| Full `npm test`, wall clock | 137 | 138 |

Earlier runs the same day, further apart, gave before 33.8 and 105.9 alone,
95.1 and 182.1 in a full run of 187; after 45.6 and 122.9 alone, 64.3 and
133.8 in a full run of 137. The load on the machine moves the times more
than the change does.

### Why

The time goes into the processes each hook starts itself, not into starting
`bash`. The git guard starts `cat`, `node` and a pipe into `grep` for every
pattern, about 3 s a case; the folder guard starts `cat` and `node`, about
0.4 s. In Git Bash a subshell is a fork, which costs about as much as a new
`bash`: for 24 cases in turn, one shell took 10.5 s against 9.5 s (folder
guard) and 86.4 s against 80.7 s (git guard).

Running cases beside each other (`describe.concurrent`) was tried and not
kept:

- 5 at a time: folder guard 31.4 s against 33.8 s; git guard 94.7 s, with 3
  of 41 cases over the 15 s limit (median 12.8 s a case).
- 3 at a time: 32.1 s and 102.6 s, a git guard case taking 8 to 10 s with the
  file running alone.

### Proofs

On the version that was tried; everything restored afterwards.

- One expected exit code turned round per file (`allows a commit on a feat/*
  branch`, `unparseable input blocks`): only that case failed.
- The hook replaced by a copy outside the repository that always allows: all
  31 blocking cases of the git guard and all 66 of the folder guard failed;
  the 10 and 25 that passed allow, or read `settings.json`.
- A copy of each hook in which single cases misbehave: the hanging case
  timed out at 15 s; the case that kills the shell running the cases got no
  exit code, although its hook went on to block; the case that kills its own
  shell got 137. These three failed in each file, all others passed,
  including one that prints false results on both streams.
- The helper driven directly: inputs with quotes, newlines and non-ASCII
  characters come back as their own case's standard error, also when all are
  asked for at once.

A hung case's processes are not killed when the file ends; they live until
they end by themselves.
