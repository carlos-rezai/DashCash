---
status: done
---
# An import saves its bank profile

## Parent PRD

`prd.md`

## What to build

The next file of that bank is recognised (plan Phase 48; PRD Implementation Decisions
"Main process"; design log Q28).

`apps/desktop/src/main/db/commitImport/commitImport.ts`, in the same database
transaction as the rows:

- A **New bank format** becomes a **Bank profile**: a random id, the target account's
  name as its name, the file's **Header row** and the request's mapping, both as JSON.
- For a known bank with another mapping than the saved one, the profile gets the new
  mapping; its id, name and **Header row** stay.
- For a known bank with the saved mapping nothing changes.

**Read**: `commitImport.ts` and `commitImport.test.ts`, which this ticket extends and
follows; `ImportPlan` in `planImport.ts`; `importRows.ts` in
`apps/desktop/src/main/db/test-support/`; design log Q28.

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

An assertion that already passes on the old code, such as "no profile after a
refusal", is seen failing by a temporary change instead and named in the report.

## Acceptance criteria

- [x] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [x] Tests, a new bank: the profile as stored, with name, **Header row** and mapping;
      `previewImport` of that bank's next file gives its name and its mapping.
- [x] Tests, a known bank: the same bank into another account keeps the name and adds
      no profile; a changed mapping is stored and used for the next file; an unchanged
      one leaves the row as it was; another bank's profile stays.
- [x] Test: no profile after a refusal.
- [x] Ticket 64's tests change only where they compare every table.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `64-commit-stores-the-rows.md`

## User stories addressed

- User stories 39, 40, 70, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- The saved and the requested mapping are compared field by field, not as JSON text:
  the same mapping with its fields in another order leaves the row as it is. A stored
  mapping is what `JSON.stringify` gives, in the request's field order.
- The new profile's name is copied from the account's row inside the `INSERT`, so no
  read of the account is added.
- Four tests already passed on the old code. The RED step saw each fail through
  temporary changes: three when the profile was saved outside the database transaction
  (no profile after an **Unreadable row**; none when the last **Transaction** cannot be
  written; the saved mapping kept when that write fails), and the field-order test when
  the mapping was always rewritten.
- No mutation run: `stryker.config.js` covers no file under `apps/desktop/`.
