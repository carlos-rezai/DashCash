---
status: done
---
# Delete a rule in main

## Parent PRD

`prd.md`

## What to build

A stored rule can be deleted over IPC (plan Phase 25; PRD Implementation
Decisions "Contract" and "Main process"; design log Q16, Q18).

- `packages/contract/src/channels/channels.ts`: `RuleDelete = { id: string }`,
  `isRuleDelete(value)` (an object with exactly one own key, an id that is a
  string, as `isAccountDelete`), and `'rules:delete': { request: RuleDelete;
  response: undefined }` in `ChannelMap` and the runtime **Channel** list, after
  `rules:update`.
- `apps/desktop/src/main/db/deleteRule/deleteRule.ts`, with its test against
  in-memory `node:sqlite`: `deleteRule(db, request: unknown)` throws, writing
  nothing, unless the request passes `isRuleDelete`, and when the id names the
  **Built-in rule**. An unknown id changes nothing and succeeds.
- `main/startApp/startApp.ts` registers the `rules:delete` handler.

Existing tests pin what this ticket extends; the RED step updates them, since
the builder never edits a test: the **Channel** list test of `channels.test.ts`,
the test of the registered handlers in order in `startApp.test.ts`, and
`OTHER_HANDLERS` of `registerIpcHandlers.test.ts` (one handler per **Channel**).

**Read**: `deleteAccount.ts` and `deleteAccount.test.ts`, the one to follow; the
refusal of the **Built-in category** in `mergeCategory.ts`; `ruleRows.ts`. Named
parts only, found by grep, since both files are over 1.000 lines long: in
`channels.test.ts` `describe('CHANNELS')` and `describe('isAccountDelete')`; in
`startApp.test.ts` "registers one IPC handler per Channel" and
`describe('accounts:delete')`.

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

- [x] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [x] Guard tests: exactly one string id passes; a missing id, a non-string id, an
      extra key and a value that is no object each fail. The **Channel** list
      holds `rules:delete`.
- [x] `deleteRule`: the rule gone, the others kept in order; the **Built-in rule**
      refused and kept; an unknown id succeeding without a change; a refused
      request writing nothing.
- [x] `startApp` answers `rules:delete` on the **Database** it opened, and a
      refused one rejects.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `23-update-a-rule-in-main.md`

## User stories addressed

- User stories 41, 60 (deleting), 69, 70

## Notes

The builder wrote the code and the issue-loop's RED step its tests, both
agents.

Wrong versions, each tried once and put back, with the tests that fail
("guard" is `channels.test.ts`, "db" is `deleteRule.test.ts`, "app" is
`startApp.test.ts` under `rules:delete`):

- `isRuleDelete` without its string check: guard "refuses an undefined id", "a
  null id", "a numeric id", "a String object as id" and "an array holding an
  id"; db "refuses a null id" and "a numeric id".
- `isRuleDelete` without its one-key check (the length): guard "refuses an id
  with a pattern beside it", "with an undefined key beside it" and "with every
  field of an update beside it"; db "refuses an id with a key beside it" and "a
  Rule update"; app "rejects the page's promise for a refused request".
- `isRuleDelete` letting an array through: guard and db "refuses an array
  carrying the id".
- The guard not called in `deleteRule`: db "refuses a null id", "a numeric id",
  "an id with a key beside it", "a Rule update" and "an array carrying the id";
  app "rejects the page's promise".
- The Built-in rule not refused: db "refuses the Built-in rule" and "a Built-in
  rule with the values of an ordinary rule"; app "rejects the page's promise".
- The Built-in rule recognised by its pattern: db "refuses a Built-in rule with
  the values of an ordinary rule" and "deletes a rule with the values of the
  Built-in rule that is not built in".
- The Built-in rule kept silently: db "refuses the Built-in rule" and "a
  Built-in rule with the values of an ordinary rule"; app "rejects the page's
  promise".
- A delete by category: db "deletes a rule between others", "deletes the newest
  rule", "lets listRules return the others" and "deletes a rule with the values
  of the Built-in rule"; app "deletes the rule in the Database it opened".
- An unknown id throwing: the four db "changes nothing and succeeds" cases; app
  "rejects the page's promise".
- The handler doing nothing: app "deletes the rule in the Database it opened"
  and "rejects the page's promise".
- The handler swallowing a refusal: app "rejects the page's promise".

The fake bridge's handlers are optional per **Channel**, so it typechecks
without `rules:delete` (ticket 31).
