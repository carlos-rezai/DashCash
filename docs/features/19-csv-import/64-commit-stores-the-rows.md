---
status: done
---
# An import stores its rows

## Parent PRD

`prd.md`

## What to build

Main stores an **Import** and its **New rows**, or nothing at all (plan Phase 47,
first half; PRD Implementation Decisions "Main process"; design log Q6, Q8, Q22, I1).
Corrections C3 and C6 (design log, "Corrections by the human", E5 and E7) win over the
PRD and the plan: a **Kept duplicate** is stored, a **Pending row** never. No handler
calls it before `65-commit-channel.md`; the **Bank profile** and the corrections follow
in `66-commit-saves-the-bank-profile.md` and `67-commit-keeps-a-corrected-balance.md`.

`apps/desktop/src/main/db/commitImport/commitImport.ts`, with its test against
in-memory `node:sqlite`: `commitImport(db, request: unknown): void`.

- It throws unless the request passes `isImportCommit`, then plans again with
  `planImport`: rows are never taken from the page.
- In one database transaction it stores the import (a random id, the account, the
  file's name, `today` as `imported_day`) and one **Transaction** per **New row** (a
  random id, the account, the import, day, cents, merchant and purpose as the bank
  wrote them), in file order.
- It throws and stores nothing for an unknown account, content that is no CSV, an
  **Unreadable row** and a kept place that names no **Duplicate**.
- A file with only **Duplicates**, none kept, stores the import and no **Transaction**.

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

- [x] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [x] Tests: the import's row and each **Transaction** as stored, in file order, the
      spaces and capitals of merchant and purpose kept; ids that differ.
- [x] Tests: the same file again adds an import and no **Transaction**; an overlapping
      one only its new rows; the number stored is the `newCount` `previewImport` gave
      right before.
- [x] Tests, kept: one of two **Duplicates** kept is stored, the other not, and the
      same file imported again then has both as **Duplicates**.
- [x] Test: a row with an empty merchant and one with an empty purpose are stored, and
      the same file planned again has both as **Duplicates** and does not throw.
- [x] Test: a Sparkasse file's **Pending rows** are not stored, nor under another
      mapping.
- [x] Tests, refusals: a request with `null` as its mapping, an unknown account, no
      CSV, an **Unreadable row** and the kept place of a new row each throw and leave
      every table as it was.
- [x] Test: a write that fails after the import's row was stored leaves nothing.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `28-preview-in-main.md`
- Blocked by `63-commit-request-guard.md`

## User stories addressed

- User stories 51, 58, 70, 73, 75, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- The plan is made inside the same database transaction as the writes: the account,
  the stored **Transactions** and so the **New rows** are read in the state they are
  written into, and a refusal inside it rolls back. Planned before it, another write
  could come between, and a row stored meanwhile would be stored twice.
- A request that fails `isImportCommit` throws a `TypeError`, as in `previewImport`;
  no CSV and an **Unreadable row** throw "Refused an Import: …", without anything from
  the file. An unknown account and a kept place that names no **Duplicate** are refused
  by `planImport`, so `commitImport` does not check them again. An error from the
  Database comes through as it is.
- Not built here: the **Channel** (65), the **Bank profile** (66), the corrections (67).
- For the refactor: `readTables` now stands in three test files (`commitImport`,
  `planImport`, `previewImport`). Unchanged here.
- The build wrote the code; the tests are the RED step's, both by the issue-loop's
  agents.
