---
status: in-progress
---
# AccountFormModal, edit form

## Parent PRD

`prd.md`

## What to build

AccountFormModal for an existing account, the filled form and its states
(plan Phase 18, the form half; PRD "AccountFormModal: edit",
Implementation Decisions "AccountFormModal"; design log Q23, Q24, Q26,
I1). Saving follows in `20-edit-save.md`.

- With an `accountId` (`''` is absent) the Modal is titled "Edit account"
  and filled with the account's name, type, `formatCentsForInput` of its
  **Balance today** and **Goal**, and its **Settlement account** (the first
  income or spending account when it is missing or no longer among them,
  Q26). An `accountId` naming no account fills the create defaults, as
  store.js does.
- The subtitle reads "<label> · <projection rule>" of the type chosen in
  the form and follows it live.
- The balance hint reads "A change adds a correction dated 26 Oct 2026;
  older months stay as they are." with `formatDay(useToday())`.
- The primary reads *Save changes*, disabled by the same rule as *Create
  account*.
- Opening, or a change of `accountId`, resets the form.
- Until `20-edit-save.md`, pressing *Save changes* sends nothing; it never
  calls `createAccount`.
- Every value a **Theme** token, existing ones reused first.

The **Stories** extend `AccountFormModal.stories.tsx` as before (P3).

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them.
- [ ] **Stories**: the filled form for a positive account (`1.529,60`), a
      credit card (`-86,40`, its **Settlement account**) and a goal of 0
      (`0,00`); the live subtitle after a type change; the correction hint
      with **Today**; *Save changes* as the primary label.
- [ ] **Stories**: an unknown `accountId` showing the create defaults;
      switching `accountId` refilling the form; pressing *Save changes*
      recording no `accounts:create`.
- [ ] The **Accessibility check** passes.
- [ ] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `15-create-save.md` (the modal)
- Blocked by `17-format-cents-for-input.md`

## User stories addressed

- User stories 18, 53, 54, 55, 65, 67
