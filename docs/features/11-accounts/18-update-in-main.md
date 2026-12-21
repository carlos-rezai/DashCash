---
status: in-progress
---
# Update in main

## Parent PRD

`prd.md`

## What to build

An account can be changed over IPC, a changed balance kept as a
**Balance correction** (plan Phase 17; PRD "Balance today and
corrections" and "Accounts in the Main process", Implementation Decisions
"Contract", "Main process" and "Fake accounts"; design log Q11, Q28, A4,
A5).

- `packages/contract/src/channels/` (with its test):
  `isAccountUpdate(value)`: an `isAccountDraft` with an `id` that is a
  string; `ChannelMap` and the runtime **Channel** list gain
  `'accounts:update': { request: AccountDraft & { id: string }; response:
  undefined }`.
- `main/db/updateAccount/updateAccount.ts` (with its test against
  in-memory `node:sqlite`): `updateAccount(db, request)` narrows the
  request with `isAccountUpdate`, throwing and writing nothing when it
  fails; in one transaction it stores the name, type, **Goal** and
  **Settlement account**, and adds a **Balance correction** dated `today`
  of `computeBalanceCorrection(balanceToday, entered)`, none when it is 0;
  the **Anchor** and **Anchor day** stay; an unknown id changes nothing and
  succeeds.
- `main/startApp/`: registers the `accounts:update` handler.
- `renderer/test-support/fakeAccounts/`: answers `accounts:update` by
  replacing the account's fields (its `balanceToday` as entered); the
  helper's **Story** shows it.

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [ ] A RED commit adds the unit tests and the helper's **Story** change,
      and fails on them.
- [ ] Guard tests: a valid update passes; a missing or non-string id and
      each draft failure fail. The **Channel** list holds
      `accounts:update`.
- [ ] `updateAccount`: the fields stored; a changed balance adds one
      correction with its day and `listAccounts` shows the entered balance;
      an unchanged balance adds none; the **Anchor** and **Anchor day**
      stay; an unknown id changes nothing; a refused request writes
      nothing.
- [ ] `startApp` with the fake Electron registers the `accounts:update`
      handler.
- [ ] The helper's **Story** shows an update answered by the next
      `accounts:list`.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `12-create-in-main.md` (`AccountDraft`, `isAccountDraft`)

## User stories addressed

- User stories 11, 12, 25, 26, 27, 65, 67
