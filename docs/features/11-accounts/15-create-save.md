---
status: in-progress
---
# AccountFormModal, create save

## Parent PRD

`prd.md`

## What to build

*Create account* stores the account (plan Phase 14, the save half; PRD
"AccountFormModal: create" and "Failures", Implementation Decisions
"Renderer data" and "AccountFormModal"; design log Q24, Q29, Q30, Q34,
A2, A3, I1; Implementation Results D3).

- `renderer/utils/formatIsoDay/formatIsoDay.ts` (with its unit test),
  exported from `utils/index.ts`: `formatIsoDay(day: Date): string`,
  `YYYY-MM-DD` from the local date parts.
- `renderer/features/accounts/api/createAccount/createAccount.ts` (with
  its unit test against a stubbed **Bridge**): calls
  `window.dashcash.invoke('accounts:create', draft)` and returns its
  promise.
- `useAccounts()` gains `createAccount(draft)`: it calls the **Channel**,
  then re-reads `accounts:list`; it resolves once both have settled and
  rejects only when the write rejects; a failed re-read sets `failed` (A2).
- AccountFormModal's save builds the draft: the trimmed name, the type,
  `parseEuros(balance)`, `parseEuros(goal)` or 0 when it does not parse,
  `settledFrom` for a credit card only (the chosen account, `null` when
  there is none), else `null`, and `today` = `formatIsoDay(useToday())`;
  it calls `createAccount` and calls `onClose` on success. A rejected
  write keeps the modal open with the form as entered and calls
  `useSnackbars().notify({ key: 'accounts-create', tone: 'error', title:
  "Couldn't create the account" })`: no message, no action, the close
  button only; it stays until dismissed (D3, which supersedes Q29's "no
  message"; beyond the prototype, with its existing error tone and
  components). A successful create calls `dismissKey('accounts-create')`,
  so its own stale error goes; every other snackbar stays (D4). While the write is pending a second press does nothing,
  and nothing on screen changes (A3).

The **Stories** extend `AccountFormModal.stories.tsx` and
`useAccounts.stories.tsx` as before (P3).

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [ ] A RED commit adds the unit tests (`formatIsoDay`,
      `api/createAccount`) and the **Stories** (modal, provider), and fails
      on them.
- [ ] `formatIsoDay`: zero padding; a local midnight east of Greenwich
      stays the same day.
- [ ] `createAccount` returns the **Bridge**'s promise for
      `accounts:create` with the draft it is given.
- [ ] Modal **Stories**: save recording one `accounts:create` with the
      exact draft (`today` `2026-10-26`) and calling `onClose`; an
      unparseable goal saved as 0; a credit card saved with its
      `settledFrom`, another type with `null`; a rejected save keeping the
      form as entered and showing the error snackbar "Couldn't create the
      account" in the Notifications region (the **Story** renders inside a
      `SnackbarsProvider`); a rejected save, then a successful one,
      removing "Couldn't create the account" while another snackbar
      shown beside it stays (D4); a second press while pending recording no second
      request.
- [ ] Provider **Story**: `createAccount` re-reads the list; a rejected
      write rejects; a failed re-read sets `failed` and still resolves.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `12-create-in-main.md`
- Blocked by `13-create-form.md`
- Blocked by `14-snackbars.md`

## User stories addressed

- User stories 27, 50, 51, 61, 62, 65, 67
