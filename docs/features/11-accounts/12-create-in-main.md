---
status: in-progress
---
# Create in main

## Parent PRD

`prd.md`

## What to build

A new account can be stored over IPC (plan Phase 13; PRD "Accounts in the
Main process", Implementation Decisions "Contract", "Main process" and
"Fake accounts"; design log Q11, Q27, Q28, Q34, A4, A5).

- `packages/contract/src/channels/` (with its test): `AccountDraft = {
  name: string; type: AccountType; balanceToday: Cents; goal: Cents;
  settledFrom: string | null; today: string }`; `isIsoDay(value)`
  (exactly `YYYY-MM-DD` for a real calendar day); `isAccountDraft(value)`:
  a name that is empty or not equal to its trim, a type outside the five,
  a balance or goal that is no safe integer, a `settledFrom` that is
  neither a string nor `null` or is not `null` on a type other than `card`,
  or a `today` that fails `isIsoDay` fails. `ChannelMap` and the runtime
  **Channel** list gain `'accounts:create': { request: AccountDraft;
  response: undefined }`.
- `main/db/createAccount/createAccount.ts` (with its test against
  in-memory `node:sqlite`): `createAccount(db, request)` narrows the
  unchecked request with `isAccountDraft`, throwing and writing nothing
  when it fails (as `writeUserSettings` does), and stores a new account
  with an id from `crypto.randomUUID()`, its **Anchor** (`balanceToday`),
  its **Anchor day** (`today`), its **Goal** and its **Settlement
  account**. A `settledFrom` naming no account is refused by the foreign
  key, so the request rejects and nothing is written (A5).
- `main/startApp/`: registers the `accounts:create` handler.
- `renderer/test-support/fakeAccounts/`: answers `accounts:create` by
  appending the account (its `balanceToday` as given) with the ids `a101`,
  `a102` … (store.js `uid`), so the next `accounts:list` returns it; the
  helper's **Story** shows it.

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [ ] A RED commit adds the unit tests and the helper's **Story** change,
      and fails on them.
- [ ] Guard tests: a valid draft passes; an empty or untrimmed name, a type
      outside the five, a balance or goal that is no safe integer, a
      `settledFrom` on a type other than `card`, a `today` that is no
      calendar day (`2026-02-30`, `2026-1-5`) each fail. The **Channel**
      list holds `accounts:create`.
- [ ] `createAccount` against in-memory `node:sqlite`: the anchor and the
      day stored, `listAccounts` returns it last; every refused request and
      an unknown `settledFrom` write nothing.
- [ ] `startApp` with the fake Electron registers the `accounts:create`
      handler.
- [ ] The helper's **Story** shows a create appended with `a101`, then
      `a102`, and answered by the next `accounts:list`.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `04-accounts-list-in-main.md`
- Blocked by `05-fake-accounts.md`

## User stories addressed

- User stories 10, 21, 25, 27, 65, 67
