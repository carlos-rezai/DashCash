---
status: in-progress
---
# Categories list in main

## Parent PRD

`prd.md`

## What to build

The stored **Categories** can be read from the **Database** over IPC, and
every **Database** holds the **Built-in category** (plan Phase 7; PRD
Implementation Decisions "Schema", "Contract" and "Main process"; design log
Q11–Q15, Q31).

- `packages/contract/src/channels/`, with its test: `Category = { id:
  string; name: string; colour: CategoryColour; kind: CategoryKind; builtIn:
  boolean; transactionCount: number; ruleCount: number }`. `ChannelMap` and
  the runtime **Channel** list gain `'categories:list': { request:
  undefined; response: Category[] }`, after the accounts **Channels**.
- `apps/desktop/src/main/db/migrations/`: `MIGRATIONS` gains version 3,
  `create the categories table`, with literal values; it imports nothing
  from the domain. Versions 1 and 2 stay as committed.

```sql
CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  colour INTEGER NOT NULL,
  kind TEXT NOT NULL,
  built_in INTEGER NOT NULL
);
INSERT INTO categories VALUES ('cash', 'Cash', 10, 'variable', 1);
```

- `main/db/listCategories/listCategories.ts`, with its test against in-memory
  `node:sqlite`: `listCategories(db): Category[]`, ordered by `rowid`,
  `builtIn` from `built_in`, both counts 0. It throws on a row whose colour
  fails `isCategoryColour` or whose kind fails `isCategoryKind`, as
  `listAccounts` does on a malformed row.
- `main/db/test-support/categoryRows/categoryRows.ts`, the row helper of the
  db tests, in the manner of `accountRows`: one function that stores a row
  and one that reads every row in creation order, both written around the
  modules under test.
- `main/startApp/`: registers `'categories:list': () =>
  listCategories(database)` after the accounts handlers.

Existing tests pin what this ticket extends; the RED step updates them,
since the builder never edits a test: `migrations.test.ts` (the list of
versions, the newest version and its tables), `startApp.test.ts` (the
registered handlers in order), `channels.test.ts` (the **Channel** list) and
`registerIpcHandlers.test.ts` (one handler per **Channel**).

Touches no gate file and nothing under `.claude/`; a step that seems to
need one stops and reports it. The issue-loop's agents write both the code
and its tests (`CLAUDE.md`, Tests).

**RED checks.** Before the RED commit, the RED step runs these four on the
RED state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`

The only findings allowed are those caused by a module or export this
ticket is still to build, or by a part one is still to gain (a parameter, a
prop, a field, a **Channel**; design log I3): the import or part typecheck
cannot find, the untyped values ESLint reports because of it, and
`not-to-unresolvable`. Every other finding is fixed before the commit, and
the RED report lists the ones left.

## Acceptance criteria

- [ ] A RED commit adds the unit tests and fails on them; the RED checks
      pass.
- [ ] The **Channel** list holds `categories:list`.
- [ ] **Migration** tests: the list of versions and names; a new **Database**
      at version 3 has the table above with Cash alone (`cash`, "Cash", 10,
      `variable`, 1); a version-2 **Database** migrates with its accounts,
      corrections and settings rows kept.
- [ ] `listCategories` against in-memory `node:sqlite`: Cash first, then the
      others in creation order; `builtIn` true for Cash alone; both counts
      0; a colour of 0, 41 or 1.5 and an unknown kind each throw.
- [ ] `startApp` with the fake Electron answers `categories:list` from the
      opened **Database**.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `05-category-kinds.md`
- Blocked by `06-category-colours.md`

## User stories addressed

- User stories 8, 12, 18, 19, 59, 65
