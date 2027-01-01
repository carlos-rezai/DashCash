---
status: done
---
# The last import of an account

## Parent PRD

`prd.md`

## What to build

Every account says when its last file came in (plan Phase 56; PRD Implementation
Decisions "Last import"; design log Q32, A9). The card shows it from
`79-last-import-on-the-card.md` on.

- `packages/contract/src/channels/channels.ts`: `Account` gains `lastImport: string |
  null`, the day ('YYYY-MM-DD') of its newest **Import**, `null` without one.
  `AccountDraft` does not change.
- `apps/desktop/src/main/db/listAccounts/listAccounts.ts` reads it: the latest
  `imported_day` of the account's own imports, one of 0 rows included. A stored day
  that fails `isIsoDay` throws.
- `apps/desktop/src/renderer/test-support/fakeAccounts/fakeAccounts.ts`: the sample
  accounts and a created one have `null`; an update keeps what the account had.

The field is required, so every test and **Story** that holds a whole `Account` gains
it at once; that is why this ticket is not split. The RED step adds `lastImport:
null` to them, since the builder never edits a test, and changes nothing else there.
They are found by the typecheck, or by a grep for `settledFrom`: `listAccounts.test.ts`,
`startApp.test.ts` and `channels.test.ts`; in the renderer `listAccounts.test.ts` in
`features/accounts/api/`, `useAccounts.stories.tsx`, `AccountFormModal.stories.tsx`
and `fakeAccounts.stories.tsx`.

**Read**: `listAccounts.ts` and `listAccounts.test.ts` in
`apps/desktop/src/main/db/listAccounts/`, the one to extend and follow;
`importRows.ts` in `apps/desktop/src/main/db/test-support/`; `fakeAccounts.ts`. Only
the lines the grep finds in `channels.test.ts`, `startApp.test.ts` and
`AccountFormModal.stories.tsx`, since each is over 1.000 lines long.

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
of such an import. A **Story** these criteria change counts as new. Every other
finding is fixed before the commit, and the RED report lists the ones left.

## Acceptance criteria

- [x] A RED commit adds and changes the unit tests and **Stories** and fails on them;
      the RED checks pass.
- [x] `listAccounts`: no import; one; the latest day of several, whatever the order
      they were stored in; only the account's own; an import of 0 rows counted; a
      malformed stored day throwing.
- [x] The fake: `null` for the sample accounts and a created one; an updated account
      keeping its day.
- [x] Every other test and **Story** that holds a whole `Account` changes only by the
      field.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify:full` is green.

## Blocked by

- Blocked by `57-account-list-counts-transactions.md`
- Blocked by `64-commit-stores-the-rows.md`

## User stories addressed

- User stories 69, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- The RED step also added `lastImport: null` to `AccountCard.stories.tsx`,
  `FileStep.stories.tsx` and `TargetAccountCard.stories.tsx`, which What to build
  does not list. `AccountFormModal.stories.tsx`, which it lists, needed no change.
- The RED step missed `apps/desktop/src/main/db/createAccount/createAccount.test.ts`:
  its strict comparison of a whole account had no `lastImport`, so it failed on the
  built state. Fixed in the separate `test:` commit 24a5e67 under the standing
  approval for test fixes: one line, `lastImport: null`, which makes the check
  stricter.
- A day of any Import of the account is checked, not only the newest, so
  `listAccounts` reads every Import and picks the latest itself.
