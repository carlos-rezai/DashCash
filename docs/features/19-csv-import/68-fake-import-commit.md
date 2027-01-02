---
status: done
---
# The fake answers a commit

## Parent PRD

`prd.md`

## What to build

**Stories** can store an **Import** without a real **Bridge** (plan Phase 50; PRD
Testing Decisions; design log Q35, P5).

`answerImport` in
`apps/desktop/src/renderer/test-support/fakeImport/fakeImport.ts` also answers
`import:commit`: it resolves with nothing and keeps nothing. Its signature stays, so
the **Stories** that use it do not change. The fake counts no **Transactions** in the
accounts it lists; a **Story** that needs a changed account gives its own answer.

**Read**: `fakeImport.ts` and `fakeImport.stories.tsx`, which this ticket extends and
follows.

Touches no gate file and nothing under `.claude/`. The issue-loop's agents write
both the code and its tests (`CLAUDE.md`, Tests). **Stop and report**, without a
workaround, when a step seems to need a gate file or a change under `.claude/`,
when a failing test looks wrong, or when **Verify** fails outside this ticket's
files.

**RED checks.** Before the RED commit, the RED step runs these five on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`
- `npm run test:stories`, the full story suite

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: what typecheck cannot find, the
untyped values ESLint reports because of it, `not-to-unresolvable`, and in the
story suite this ticket's own new **Stories** and files that cannot load because
of such an import. Every other finding is fixed before the commit, and the RED
report lists the ones left.

## Acceptance criteria

- [x] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [x] **Story**: a commit through `installFakeAccounts` resolves with nothing and is
      recorded with its account, bytes, mapping, kept **Duplicates** and day.
- [x] **Stories**: `pending` and `failing` work on `import:commit`, while
      `import:preview` still answers.
- [x] Ticket 29's **Stories** are unchanged and green.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `29-fake-import.md`
- Blocked by `65-commit-channel.md`

## User stories addressed

- User stories 76, 77, 78

## Notes

- The assertions the RED state does not show failing were seen failing through
  temporary changes, restored before the RED commit:
  - the commit handler sorts the request's kept places: the recorded request;
  - the `import:preview` handler throws: the preview answering, in the pending
    and the failing **Story**;
  - `installFakeBridge` ignores `pending`: the commit has not settled;
  - `installFakeBridge` ignores `failing`: the commit rejects.
- No **Story** checks "keeps nothing" and "counts no **Transactions**": both
  stand only in What to build, not in the acceptance criteria.
- A commit after `answerImport(null)` resolves with nothing as well, as What to
  build says, while main refuses such a file.
