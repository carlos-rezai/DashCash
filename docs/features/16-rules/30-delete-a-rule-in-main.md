---
status: in-progress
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

- [ ] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [ ] Guard tests: exactly one string id passes; a missing id, a non-string id, an
      extra key and a value that is no object each fail. The **Channel** list
      holds `rules:delete`.
- [ ] `deleteRule`: the rule gone, the others kept in order; the **Built-in rule**
      refused and kept; an unknown id succeeding without a change; a refused
      request writing nothing.
- [ ] `startApp` answers `rules:delete` on the **Database** it opened, and a
      refused one rejects.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `23-update-a-rule-in-main.md`

## User stories addressed

- User stories 41, 60 (deleting), 69, 70
