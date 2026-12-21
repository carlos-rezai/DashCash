---
status: in-progress
---
# Create an account from the Accounts page

## Parent PRD

`prd.md`

## What to build

The **User flow** "Create an account" (plan Phase 15; PRD "AccountFormModal:
create" and "End-to-end and process", Implementation Decisions
"AccountList and AccountsPage" and "End-to-end"; design log Q22, Q36).

- AccountList owns AccountFormModal: state `open` and `accountId` (`''`
  for create); the *New account* tile opens it for a new account,
  `onClose` closes it, and the new card appears in the grid at once. No
  `onDeleted`.
- `e2e/create-account.spec.ts`, "Create an account", RED in this ticket:
  Accounts in the **Sidebar**, *New account*, a name, a type, balance
  `1.529,60`, *Create account*; the card shows the name and `1.529,60 €`
  (no-break space); after `relaunch()` it is still there. The test reads no
  date.

Touches no gate file: `e2e/` is not a gate file; a change that needs
`playwright.config.*` stops the builder, who reports it. Before the RED
commit, `node_modules/.bin/prettier --check <files>`,
`node_modules/.bin/eslint <files>` and `npm run typecheck` run clean on
the files written. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [ ] A RED commit adds the AccountList **Stories** and
      `e2e/create-account.spec.ts`, and fails on them.
- [ ] AccountList **Stories**: the tile opens "New account"; *Create
      account* adds the card at the end of the grid and closes the modal;
      *Cancel* closes it with the grid unchanged.
- [ ] End-to-end test for creating an account in `e2e/`
      (`e2e/create-account.spec.ts`); it and the existing flows pass
      against the **App build**.
- [ ] `npm run verify:full` is green.

## Blocked by

- Blocked by `10-account-list.md`
- Blocked by `15-create-save.md`

## User stories addressed

- User stories 51, 52, 63, 65, 67
