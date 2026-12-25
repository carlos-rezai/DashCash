---
status: in-progress
---
# The rules table

## Parent PRD

`prd.md`

## What to build

A new **Database** and an existing one both hold an empty rules table (plan
Phase 7; PRD Implementation Decisions "Schema"; design log Q14).

- `apps/desktop/src/main/db/migrations/migrations.ts` gains version 4, `create
  the rules table`. Versions 1 to 3 are not edited:

  ```sql
  CREATE TABLE rules (
    id TEXT PRIMARY KEY,
    match_type TEXT NOT NULL,
    pattern TEXT NOT NULL,
    field TEXT NOT NULL,
    category_id TEXT NOT NULL REFERENCES categories(id),
    built_in INTEGER NOT NULL
  );
  ```

  No row, no unique constraint, no `ON DELETE`: the **Database** itself then
  refuses a rule on an unknown **Category** and the delete of a **Category**
  that still has rules.
- `main/db/test-support/ruleRows/ruleRows.ts`, the row helper for this and the
  next db tests: literal invented rows, one of them built in, on the categories
  of `categoryRows.ts`; functions that store one row and all of them, without a
  check of their values; one that reads every row as stored, in creation order.
  The RED step writes it with the tests.

**Read**: `migrations.test.ts`, which this ticket extends: its `expectVersion3`
and the version numbers become version 4, and the list of versions gains the
fourth. The row helper follows `categoryRows.ts`.

Touches no gate file and nothing under `.claude/`; a step that seems to need
one stops and reports it. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

**RED checks.** Before the RED commit, the RED step runs these four on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: the import or part typecheck cannot
find, the untyped values ESLint reports because of it, and
`not-to-unresolvable`. Every other finding is fixed before the commit, and the
RED report lists the ones left.

## Acceptance criteria

- [ ] A RED commit adds the **Migration** tests and the row helper, and fails on
      the tests; the RED checks pass.
- [ ] Tests: the list of versions and names; a new **Database** at version 4 with
      the table, its columns and its foreign key, and no row; a version-0, a
      version-1, a version-2 and a version-3 **Database** each migrating to 4,
      the last keeping its accounts, corrections, categories and settings.
- [ ] With foreign keys on, a row with an unknown `category_id`, and the delete
      of a category a row references, each fail.
- [ ] `npm run verify:full` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 11 (no invented rule), 61, 62 (the **Database**), 69, 70
