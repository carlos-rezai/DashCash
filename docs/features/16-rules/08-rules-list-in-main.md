---
status: in-progress
---
# Rules list in main

## Parent PRD

`prd.md`

## What to build

The stored rules can be read over IPC (plan Phase 8; PRD Implementation
Decisions "Contract" and "Main process"; design log Q15, Q16, Q19).

- `packages/contract/src/channels/channels.ts`:

  ```ts
  export type Rule = {
    id: string; match: RuleMatch; pattern: string; field: RuleField;
    categoryId: string; builtIn: boolean; hits: number;
  };
  // 'rules:list': { request: undefined; response: Rule[] }
  ```

  `ChannelMap` and the runtime **Channel** list gain `rules:list`, after
  `categories:merge`.
- `apps/desktop/src/main/db/listRules/listRules.ts`, with its test against
  in-memory `node:sqlite`: `listRules(db): Rule[]` returns every rule, newest
  first (`ORDER BY rowid DESC`), with `hits` 0. It throws on a row whose match
  or field is not one of the domain's, as `listCategories` does on a malformed
  row.
- `main/startApp/startApp.ts` registers the `rules:list` handler on the opened
  **Database**.

Existing tests pin what this ticket extends; the RED step updates them, since
the builder never edits a test: the **Channel** list test of `channels.test.ts`,
the test of the registered handlers in order in `startApp.test.ts`, and
`OTHER_HANDLERS` of `main/ipc/registerIpcHandlers/registerIpcHandlers.test.ts`
(one handler per **Channel**).

**Read**: `listCategories.ts` and `listCategories.test.ts`, the one to follow;
`ruleRows.ts` of ticket 07. Named parts only, found by grep, since both files
are over 1.000 lines long: in `channels.test.ts` `describe('CHANNELS')` and the
type checks of `categories:list`; in `startApp.test.ts` "registers one IPC
handler per Channel" and `describe('categories:list')`.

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

- [ ] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [ ] The **Channel** list holds `rules:list`; `Rule` and the **Channel** are
      typed as above.
- [ ] `listRules`: none for a new **Database**; several, newest first; the match,
      the pattern, the field and the category id as stored; `builtIn` true for
      the built-in row alone; `hits` 0; an unknown match and an unknown field
      each throw.
- [ ] `startApp` answers `rules:list` from the **Database** it opened.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `05-rule-matches.md`
- Blocked by `06-rule-fields.md`
- Blocked by `07-rules-table.md`

## User stories addressed

- User stories 9, 63, 69, 70
