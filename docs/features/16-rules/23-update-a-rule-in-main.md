---
status: done
---
# Update a rule in main

## Parent PRD

`prd.md`

## What to build

A stored rule can be edited over IPC (plan Phase 19; PRD Implementation
Decisions "Contract" and "Main process"; design log Q16, Q18).

- `packages/contract/src/channels/channels.ts`: `RuleUpdate = RuleDraft & { id:
  string }`, `isRuleUpdate(value)` (a rule draft with a string id), and
  `'rules:update': { request: RuleUpdate; response: undefined }` in `ChannelMap`
  and the runtime **Channel** list, after `rules:create`.
- `apps/desktop/src/main/db/updateRule/updateRule.ts`, with its test against
  in-memory `node:sqlite`: `updateRule(db, request: unknown)` throws, writing
  nothing, unless the request passes `isRuleUpdate`; otherwise it stores the
  match, the pattern, the field and the category, of the **Built-in rule** too,
  never whether it is built in. An id that names no rule, and a category that
  does not exist, each throw and store nothing. Two equal rules are allowed.
- `main/startApp/startApp.ts` registers the `rules:update` handler.

Existing tests pin what this ticket extends; the RED step updates them, since
the builder never edits a test: the **Channel** list test of `channels.test.ts`,
the test of the registered handlers in order in `startApp.test.ts`, and
`OTHER_HANDLERS` of `registerIpcHandlers.test.ts` (one handler per **Channel**).

**Read**: `updateCategory.ts` and `updateCategory.test.ts`, the one to follow;
`ruleRows.ts`. Named parts only, found by grep, since both files are over 1.000
lines long: in `channels.test.ts` `describe('CHANNELS')`, ticket 18's valid draft
and list of failures, and `describe('isCategoryUpdate')`; in `startApp.test.ts`
"registers one IPC handler per Channel" and `describe('categories:update')`.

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
- [x] Guard tests: a valid update passes; a missing and a non-string id fail; so
      does each failure of the draft, from ticket 18's list. The **Channel** list
      holds `rules:update`.
- [x] `updateRule`: the four values stored, the id, `built_in`, the order and the
      other rows kept, also when the request carries a `builtIn`; the **Built-in
      rule** edited and still built in; an update that makes two rules equal
      stored.
- [x] An unknown id, an unknown category and a refused request each throw and
      write nothing.
- [x] `startApp` answers `rules:update` on the **Database** it opened, and a
      refused one rejects.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `19-create-a-rule-in-main.md`

## User stories addressed

- User stories 25, 40 (main), 60 (editing), 62, 69, 70

## Notes

Each part broken once during GREEN, then restored, with the tests of
`updateRule.test.ts` (U), `channels.test.ts` (C, `isRuleUpdate`) and
`startApp.test.ts` (S, `rules:update`) that failed:

- The guard in `updateRule` removed: U "refuses an unknown match", "an empty
  pattern", "an untrimmed pattern", "an unknown field"; S "rejects the page's
  promise for a refused request".
- The id check in `isRuleUpdate` removed: C "refuses an undefined id", "a null
  id", "a numeric id", "a String object as id", "an array holding an id", "an
  update with no id". No U test fails: without the check, a missing or numeric
  id is still refused further down.
- The draft check in `isRuleUpdate` removed: 19 C refusals; the U and S tests of
  the removed guard.
- The unknown id's refusal removed: U "refuses an unknown id", "an empty id",
  "an id in other case".
- Match, pattern or field not stored (each alone): U "stores the match, the
  pattern with its capitals, ...", "keeps built_in also when the request carries
  another", "lets listRules return the new values", both "edits the Built-in
  rule", "stores an update that makes two rules equal"; both S tests.
- Category not stored: the same, and both U "refuses an unknown category".
- `built_in` written from a request that carries `builtIn`: U "keeps built_in
  also when the request carries another", "edits the Built-in rule ... with
  builtIn false".
- Every row updated instead of one: U "stores the match, ...", "keeps built_in
  also ...", both "edits the Built-in rule", "stores an update that makes two
  rules equal", "refuses an unknown id", "an empty id", "an id in other case".

The same agent loop wrote the code and its tests.
