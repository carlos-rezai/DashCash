---
status: open
---
# An import stores its rows

## Parent PRD

`prd.md`

## What to build

Main stores an **Import** and its **New rows**, or nothing at all (plan Phase 47,
first half; PRD Implementation Decisions "Main process"; design log Q6, Q8, Q22, I1).
No handler calls it before `57-commit-channel.md`; the **Bank profile** and the
corrections follow in `58-commit-saves-the-bank-profile.md` and
`59-commit-keeps-a-corrected-balance.md`.

`apps/desktop/src/main/db/commitImport/commitImport.ts`, with its test against
in-memory `node:sqlite`: `commitImport(db, request: unknown): void`.

- It throws unless the request passes `isImportCommit`, then plans again with
  `planImport`: rows are never taken from the page.
- In one database transaction it stores the import (a random id, the account, the
  file's name, `today` as `imported_day`) and one **Transaction** per **New row** (a
  random id, the account, the import, day, cents, merchant and purpose as the bank
  wrote them), in file order.
- It throws and stores nothing for an unknown account, content that is no CSV and an
  **Unreadable row**.
- A file with only **Duplicates** stores the import and no **Transaction**.

**Read**: `planImport.ts`, its type and its reads, and one file text of
`planImport.test.ts`; `importRows.ts` in `apps/desktop/src/main/db/test-support/`;
`mergeCategory.ts` for its database transaction; follow `mergeCategory.test.ts`.

Touches no gate file and nothing under `.claude/`. The issue-loop's agents write
both the code and its tests (`CLAUDE.md`, Tests). **Stop and report**, without a
workaround, when a step seems to need a gate file or a change under `.claude/`,
when a failing test looks wrong, or when **Verify** fails outside this ticket's
files.

**RED checks.** Before the RED commit, the RED step runs these five on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`
- `npm run test:stories`, the full story suite

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: what typecheck cannot find, the
untyped values ESLint reports because of it, and `not-to-unresolvable`. This
ticket has no **Story**, so in the story suite nothing may fail. Every other
finding is fixed before the commit, and the RED report lists the ones left.

## Acceptance criteria

- [ ] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [ ] Tests: the import's row and each **Transaction** as stored, in file order, the
      spaces and capitals of merchant and purpose kept; ids that differ.
- [ ] Tests: the same file again adds an import and no **Transaction**; an overlapping
      one only its new rows; the number stored is the `newCount` `previewImport` gave
      right before.
- [ ] Tests, refusals: a request with `null` as its mapping, an unknown account, no
      CSV and an **Unreadable row** each throw and leave every table as it was.
- [ ] Test: a write that fails after the import's row was stored leaves nothing.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `25-preview-in-main.md`
- Blocked by `55-commit-request-guard.md`

## User stories addressed

- User stories 51, 58, 70, 73, 75, 77, 78

## Notes

The build lists here what it left out or decided, and why.
