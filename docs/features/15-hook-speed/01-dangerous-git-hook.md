---
status: done
---
# A faster and more exact dangerous-git hook

## What to build

The **Dangerous-git hook** pipes the command into `grep` once per pattern, about
3 s a case (measured in 14 ticket 04), so its tests can go over their 15 s limit
on a loaded machine. It also refuses a single file whose name starts with a dot,
lets `:/` through although it means the whole working tree, and allows a chained
`git commit`, which could run on a branch the hook never saw.

- `.claude/hooks/block-dangerous-git.sh`, rewritten by the human, by hand: it
  matches with bash's own `[[ =~ ]]`. It allows `git restore` and
  `git checkout` of a file whose name starts with a dot, blocks both for `:/`,
  and blocks a `git commit` chained with another command.
- `CLAUDE.md`, two lines by the human: `git commit` as its own command, and
  never building a guarded name from pieces.
- `gates/dangerousGitGuard/dangerousGitGuard.test.ts`, first: cases for the
  three changes, and guard cases that pass before and after: `git commit -F
  <file>` is allowed on a feature branch, and `git restore .` and
  `git checkout .` stay blocked when a line break and another command follow.
  Every existing case stays as it is.
- After the review, the same way, cases first and then the hook: `git restore`
  and `git checkout` stay blocked when a quote or a backtick follows the dot and
  for `../..`, and `git -C <dir> push -f` when a line break follows.
- After a second review, again cases first and then the hook: `git restore`
  and `git checkout` stay blocked for `.//`, `./**`, `.$EMPTY` (an unset shell
  variable), a dot followed by a backslash and a line break, and the escaped
  nested `bash -c`. The old hook blocked all of these.
- `docs/quality-gates.md`: the rule that refuses import cycles, from 14
  ticket 08, joins the rollout list.
- `docs/ubiquitous-language.md`: the definition of the **Dangerous-git hook**
  names the chained `git commit`.

This ticket approves exactly these files among the gates:
`gates/dangerousGitGuard/dangerousGitGuard.test.ts` and
`docs/quality-gates.md`. It approves nothing under `.claude/`: the human changes
the hook.

## Acceptance criteria

- [x] A RED commit adds the cases; each one except the guard cases fails against
      the old hook.
- [x] With the new hook every case passes, and the test file is unchanged since
      the last commit before the hook.
- [x] A second RED commit adds the cases from the review; each fails against the
      first new hook, and passes with the corrected one without a test change.
- [x] A third RED commit adds the cases from the second review; each fails
      against the hook as of 87ecd70, and passes with the corrected one without
      a test change.
- [x] The Notes give the time of the two hook test files, each alone and in a
      full `npm test`, before and after, on the same machine.
- [x] `docs/quality-gates.md` names the rule against import cycles.
- [x] `npm run verify` is green.

## Blocked by

None — can start immediately.

## Notes

### RED

Against the old hook 8 of the 50 cases fail: four chained commits and `:/` twice
exit 0 instead of 2, the two files whose name starts with a dot exit 2 instead
of 0. The guard case, `git commit -F message.txt`, passes, as do all 41 cases
that were there before.

Two guard cases came after the RED commit: `git restore .` and `git checkout .`,
each followed by a line break and `git status`. Both pass against the old hook.

The review found commands the old hook blocked and the first new one lets
through. The second RED commit adds 9 cases for them: all 9 exit 0 instead of 2,
and the 52 cases before them pass. With the corrected hook all 61 pass.

The second review found more forms the old hook blocked. The third RED commit
adds 10 cases for them, 5 each for `git restore` and `git checkout`: against the
hook as of 87ecd70 all 10 exit 0 instead of 2, and the 61 cases before them
pass. With the corrected hook (2e38048) all 71 pass.

### Times

Vitest's time per file in seconds, measured on 2026-12-24 with the 91 cases of
the folder guard, and with the 50 cases of the RED commit and then all 52 of the
git guard:

| | before, 50 cases | before, 52 cases | after, 52 cases |
| --- | --- | --- | --- |
| Git guard alone | 251.0 | 218.0 | 40.4 (whole run) |
| Folder guard alone (whole run) | 86.9 | not repeated | 52.1 |
| Git guard in a full run | 269.5 and 262.0 | 226.0 | 65.4 |
| Folder guard in a full run | 120.9 | 84.8 | 83.9 |
| Full `npm test`, wall clock | 275 and 267 | 228 | 84.5 |

The slowest git guard case in a full run took 14.4 s with 50 cases and 8.6 s
with 52, against the limit of 15 s; with the new hook it takes 2.4 s. The folder
guard's hook did not change: the load on the machine moves its times.
The machine was slower than on the day of 14 ticket 04, where 41 cases took
109.5 s alone.
