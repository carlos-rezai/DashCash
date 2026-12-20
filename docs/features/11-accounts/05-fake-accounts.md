---
status: in-progress
---
# Fake accounts story helper

## Parent PRD

`prd.md`

## What to build

The shared story helper every accounts **Story** installs its data with,
in its own ticket before the first component that needs it (plan Phase 5;
PRD "Fake accounts and the provider", Implementation Decisions "Fake
accounts"; design log Q35, A1, A4).

`apps/desktop/src/renderer/test-support/fakeAccounts/fakeAccounts.ts` with
`fakeAccounts.stories.tsx` (titled `Test support/fakeAccounts`, P2):

- `installFakeAccounts(accounts, options?): FakeBridge` installs the
  **Fake bridge** (`test-support/fakeBridge/`) with an in-memory copy of
  `accounts` that answers `accounts:list` with a copy, in order.
- `options.pending` and `options.failing` name accounts **Channels** that
  stay pending or reject; `options.handlers` answers every other
  **Channel** (the App's `app:info` and settings).
- It returns the **Fake bridge** with its recorded requests.
- `SAMPLE_ACCOUNTS`: store.js's five invented accounts as **Accounts**,
  with store.js's ids: Postbank Giro (income, 3.546,12 €, goal 50,00 €),
  Sparkasse Giro (spending, 1.529,60 €, 50,00 €), Renault Bank Tagesgeld
  (savings, 11.880,00 €, 600,00 €), Visa Card (credit card, −86,40 €,
  150,00 €, settled from Postbank Giro) and Darlehen (mortgage,
  90.000,00 €, 955,00 €). Money through `toCents`, never a cast.
- The write **Channels** join it in `12-create-in-main.md`,
  `18-update-in-main.md` and `22-delete-in-main.md`.

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [ ] A RED commit adds the helper's **Story** and fails on it.
- [ ] The **Story** shows: `accounts:list` answering the accounts in order,
      as a copy (changing the answer leaves the next answer as it was); a
      pending `accounts:list`; a failing one; another **Channel** answered
      from `options.handlers`; the recorded requests.
- [ ] `SAMPLE_ACCOUNTS` holds the five accounts with their names, types,
      balances, goals and the Visa Card settled from Postbank Giro.
- [ ] No **Shipping code** imports the helper (`npm run lint:deps`).
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `04-accounts-list-in-main.md` (`Account`, `accounts:list`)

## User stories addressed

- User stories 28, 29, 65, 67
