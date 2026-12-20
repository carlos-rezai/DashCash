---
status: in-progress
---
# Accounts provider

## Parent PRD

`prd.md`

## What to build

One accounts provider every **Page** reads its list from (plan Phase 6;
PRD "Fake accounts and the provider", Implementation Decisions "Renderer
data"; design log Q30, A1).

- `renderer/features/accounts/api/listAccounts/listAccounts.ts` (with its
  unit test against a stubbed **Bridge**): calls
  `window.dashcash.invoke('accounts:list')` and returns its promise, as
  `api/readSettings/` does.
- `renderer/features/accounts/useAccounts/useAccounts.tsx`:
  `AccountsProvider({ children })` and `useAccounts()`, which so far
  returns `{ status: 'loading' | 'ready' | 'failed'; accounts: Account[]
  }`: `loading` until the first read settles, then `ready` with the list
  or `failed`. One read at mount. `useAccounts()` outside its provider
  throws an error naming `AccountsProvider`, as `useToday` does. The write
  functions join it in `15-create-save.md`, `20-edit-save.md` and
  `24-delete-account.md`.
- `renderer/features/accounts/index.ts` exports `AccountsProvider`.
- `useAccounts.stories.tsx` (titled `Features/useAccounts`, P2) renders a
  small consumer inside the provider over `installFakeAccounts` (A1).

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [ ] A RED commit adds the `api/` unit test, the `useAccounts` unit test
      and the provider's **Story**, and fails on them.
- [ ] `listAccounts` returns the **Bridge**'s promise for `accounts:list`.
- [ ] `useAccounts()` outside a provider throws an error naming
      `AccountsProvider`.
- [ ] **Story**: `loading` while `accounts:list` is pending; `ready` with
      the accounts in order; `failed` when it rejects; one read at mount
      (the recorded requests); the **Accessibility check** passes.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `05-fake-accounts.md`

## User stories addressed

- User stories 30, 31, 65, 67
