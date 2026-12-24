---
status: in-progress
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
  three changes, and a guard case that `git commit -F <file>` is allowed on a
  feature branch. Every existing case stays as it is.
- `docs/quality-gates.md`: the rule that refuses import cycles, from 14
  ticket 08, joins the rollout list.
- `docs/ubiquitous-language.md`: the definition of the **Dangerous-git hook**
  names the chained `git commit`.

This ticket approves exactly these files among the gates:
`gates/dangerousGitGuard/dangerousGitGuard.test.ts` and
`docs/quality-gates.md`. It approves nothing under `.claude/`: the human changes
the hook.

## Acceptance criteria

- [ ] A RED commit adds the cases; each one except the guard case fails against
      the old hook.
- [ ] With the new hook every case passes, and the test file is the one of the
      RED commit.
- [ ] The Notes give the time of the two hook test files, each alone and in a
      full `npm test`, before and after, on the same machine.
- [ ] `docs/quality-gates.md` names the rule against import cycles.
- [ ] `npm run verify` is green.

## Blocked by

None — can start immediately.

## Notes

### RED

Against the old hook 8 of the 50 cases fail: four chained commits and `:/` twice
exit 0 instead of 2, the two files whose name starts with a dot exit 2 instead
of 0. The guard case, `git commit -F message.txt`, passes, as do all 41 cases
that were there before.

### Times

Vitest's time per file in seconds, with the 50 cases of the RED commit and the
91 of the folder guard, measured on 2026-12-24:

| | before |
| --- | --- |
| Git guard alone | 251.0 |
| Folder guard alone (whole run) | 86.9 |
| Git guard in a full run | 269.5 and 262.0 |
| Folder guard in a full run | 120.9 |
| Full `npm test`, wall clock | 275 and 267 |

The slowest git guard case in a full run took 14.4 s, against the limit of 15 s.
The machine was slower than on the day of 14 ticket 04, where 41 cases took
109.5 s alone.
