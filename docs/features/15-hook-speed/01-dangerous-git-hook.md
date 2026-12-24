---
status: open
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
