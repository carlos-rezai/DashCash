---
status: in-progress
---
# Edit an account from the Accounts page

## Parent PRD

`prd.md`

## What to build

The **User flow** "Edit an account" (plan Phase 19; PRD "AccountCard",
"AccountFormModal: edit" and "End-to-end and process", Implementation
Decisions "AccountList and AccountsPage" and "End-to-end"; design log
Q22, Q36).

- A card's *Edit* opens AccountList's AccountFormModal for that account
  (`accountId` the card's id), without opening the account; *Save changes*
  closes it and the card shows the changes at once.
- `e2e/edit-account.spec.ts`, "Edit an account", RED in this ticket:
  create an account, *Edit*, a new name and balance, *Save changes*; the
  card shows both. The test reads no date.

Touches no gate file: `e2e/` is not a gate file; a change that needs
`playwright.config.*` stops the builder, who reports it. Before the RED
commit, `node_modules/.bin/prettier --check <files>`,
`node_modules/.bin/eslint <files>` and `npm run typecheck` run clean on
the files written. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [ ] A RED commit adds the AccountList **Stories** and
      `e2e/edit-account.spec.ts`, and fails on them.
- [ ] AccountList **Stories**: *Edit* on a card opens "Edit account" filled
      with that account and reports no `onOpenAccount`; *Save changes*
      updates the card and closes the modal; closing leaves the grid as it
      was.
- [ ] End-to-end test for editing an account in `e2e/`
      (`e2e/edit-account.spec.ts`); it and the existing flows pass against
      the **App build**.
- [ ] `npm run verify:full` is green.

## Blocked by

- Blocked by `16-create-from-list.md`
- Blocked by `20-edit-save.md`

## User stories addressed

- User stories 38 (*Edit*), 56, 64 (editing), 65, 67
