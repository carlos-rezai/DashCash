---
status: done
---
# Accounts list in main

## Parent PRD

`prd.md`

## What to build

The stored accounts can be read from the **Database** over IPC (plan
Phase 4; PRD "Accounts in the Main process", Implementation Decisions
"Domain", "Contract" and "Main process"; design log Q27, Q28, A6).

- `packages/domain/src/money/cents/`: gains `isCents(value: unknown): value
  is Cents`, a safe integer.
- `packages/contract/src/channels/` (with its test): `Account = { id:
  string; name: string; type: AccountType; balanceToday: Cents; goal:
  Cents; settledFrom: string | null }`, importing `AccountType`,
  `isAccountType`, `Cents` and `isCents` from the domain as needed;
  `ChannelMap` and the runtime **Channel** list gain `'accounts:list': {
  request: undefined; response: Account[] }`. The contract's package
  manifest names `@dashcash/domain` as a dependency, and the lockfile
  follows (A6).
- `main/db/migrations/`: `MIGRATIONS` gains version 2, `create the accounts
  tables`, exactly the schema of design log Q27 (`accounts` with
  `settled_from TEXT REFERENCES accounts(id) ON DELETE SET NULL`;
  `balance_corrections` with `account_id TEXT NOT NULL REFERENCES
  accounts(id) ON DELETE CASCADE`). Values are checked in code, never by
  SQLite. Version 1 stays as committed.
- `main/db/listAccounts/listAccounts.ts` (with its test against in-memory
  `node:sqlite`): `listAccounts(db): Account[]`, every account ordered by
  `rowid`, its **Balance today** from `computeBalanceToday` over its
  corrections, its **Goal** and its **Settlement account** (`null` when
  none).
- `main/startApp/`: registers `'accounts:list': () =>
  listAccounts(database)` beside the existing handlers.
- `listAccounts` rejects on a malformed stored row (a type that is not an
  **Account type**, or a cents column that is not a safe integer), which
  leads to D2's error state; that branch has a test.
- `.dependency-cruiser.js` (gate file, approved by the human, design log
  D5): resolves `@dashcash/domain/*` to `packages/domain/src/*`, so the
  layer rules see package-name imports; no rule is widened.
- `gates/layerRules/layerRules.test.ts` (gate file, approved by the human,
  design log D5): no pin of `.dependency-cruiser.js` existed, so none is
  updated (the test only loads the config and copies it into each test
  tree). It gains two package-name samples that fail without the
  resolution: `packages/contract` importing the domain by name passes, and
  `packages/domain` importing itself by name passes. A sample in which
  `packages/domain` imports `@dashcash/contract` by name was dropped by the
  human, because it passes with or without the resolution; the relative-path
  test already covers that rule.

The contract's package manifest and the migrations are not gate files.
The two gate files above are approved by the human for this ticket only
(design log D5); any other gate file stops the builder, who reports it.
If `npm run lint:deps` over the whole repository shows existing imports
as violations once the specifier resolves, the builder stops and reports
them instead of widening any rule. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [x] A RED commit adds the unit tests and fails on them.
- [x] `isCents`: safe integers in; fractions, unsafe integers, `NaN` and
      non-numbers out.
- [x] The **Channel** list holds `accounts:list`.
- [x] **Migration** tests: a new **Database** has both tables at version 2;
      a version-1 **Database** migrates with its settings rows kept.
- [x] `listAccounts` against in-memory `node:sqlite`: an empty table reads
      `[]`; rows come back in creation order; the **Balance today** adds
      the corrections; `settledFrom` is the stored id or `null`.
- [x] `startApp` with the fake Electron registers the `accounts:list`
      handler on the opened **Database**.
- [x] `listAccounts` rejects on a malformed stored row, with a test.
- [x] The contract's package manifest names `@dashcash/domain`; `npm run
      lint:deps` passes over the whole repository with no rule widened.
- [x] Gate tests: `packages/contract` importing the domain by name passes
      `lint:deps`, and so does `packages/domain` importing itself by name;
      each fails without the resolution in `.dependency-cruiser.js`. (No
      pin of that file existed, and the domain -> contract sample was
      dropped by the human, because it passes either way.)
- [x] The hand-edited lockfile holds: a clean `npm ci` succeeds and
      leaves `package-lock.json` unchanged.
- [x] `npm run verify:full` is green.
- [x] The **Mutation score** stays at or above the **Break threshold**.
- [x] `npm run verify` is green.

## Notes

- dependency-cruiser silently skips unresolvable imports: removing
  `conditionNames` breaks 63 imports with no test failing. A
  `not-to-unresolvable` rule would make `lint:deps` fail on any import it
  cannot resolve. For the gate-maintenance-2 list.

## Blocked by

- Blocked by `02-account-types.md` (`AccountType`, `isAccountType`)
- Blocked by `03-balance-today.md` (`computeBalanceToday`)

## User stories addressed

- User stories 21, 22, 24, 65, 67
