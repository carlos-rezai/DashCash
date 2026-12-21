---
status: in-progress
---
# Delete in main

## Parent PRD

`prd.md`

## What to build

An account can be deleted over IPC, with nothing of it left behind (plan
Phase 20; PRD "Accounts in the Main process", Implementation Decisions
"Contract", "Main process" and "Fake accounts"; design log Q27, Q28, A4).

- `packages/contract/src/channels/` (with its test):
  `isAccountDelete(value)`: an object with exactly a string `id`;
  `ChannelMap` and the runtime **Channel** list gain `'accounts:delete': {
  request: { id: string }; response: undefined }`.
- `main/db/deleteAccount/deleteAccount.ts` (with its test against
  in-memory `node:sqlite`): `deleteAccount(db, request)` narrows the
  request with `isAccountDelete`, throwing and writing nothing when it
  fails, and deletes the account; its corrections cascade, and a credit
  card settled from it keeps `settled_from` `NULL`; an unknown id changes
  nothing and succeeds.
- `main/startApp/`: registers the `accounts:delete` handler; the handler
  map names all seven **Channels**.
- `renderer/test-support/fakeAccounts/`: answers `accounts:delete` by
  removing the account and clearing a credit card's `settledFrom` that
  named it; the helper's **Story** shows it.

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [x] A RED commit adds the unit tests and the helper's **Story** change,
      and fails on them.
- [x] Guard tests: `{ id }` passes; a missing or non-string id and extra
      keys fail. The **Channel** list holds `accounts:delete`.
- [x] `deleteAccount`: the account and its corrections gone; a card settled
      from it reads `settledFrom: null`; an unknown id changes nothing; a
      refused request writes nothing.
- [x] `startApp` with the fake Electron registers the `accounts:delete`
      handler, and the handler map names all seven **Channels**.
- [x] The helper's **Story** shows a delete removing the account and
      clearing the Visa Card's `settledFrom`.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `18-update-in-main.md` (the fake helper's write **Channels**
  and the corrections to cascade)

## User stories addressed

- User stories 23, 25, 26, 65, 67
