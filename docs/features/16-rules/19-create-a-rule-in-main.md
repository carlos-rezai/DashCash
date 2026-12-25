---
status: done
---
# Create a rule in main

## Parent PRD

`prd.md`

## What to build

A rule can be stored over IPC (plan Phase 15, main's half; PRD Implementation
Decisions "Contract" and "Main process"; design log Q16–Q18, I1). No renderer
code calls it: 18 and 20 will, and the two **End-to-end tests** of this feature
do.

- `packages/contract/src/channels/channels.ts`: `ChannelMap` and the runtime
  **Channel** list gain `'rules:create': { request: RuleDraft; response:
  undefined }`, after `rules:list`.
- `apps/desktop/src/main/db/createRule/createRule.ts`, with its test against
  in-memory `node:sqlite`: `createRule(db, request: unknown)` throws, writing
  nothing, unless the request passes `isRuleDraft`; otherwise it stores the draft
  under a `crypto.randomUUID()` id, not built in. A category that does not exist
  makes it throw and store nothing: the foreign key refuses it. Two equal rules
  are allowed.
- `main/startApp/startApp.ts` registers the `rules:create` handler.

Existing tests pin what this ticket extends; the RED step updates them, since
the builder never edits a test: the **Channel** list test of `channels.test.ts`,
the test of the registered handlers in order in `startApp.test.ts`, and
`OTHER_HANDLERS` of `registerIpcHandlers.test.ts` (one handler per **Channel**).

**Read**: `createCategory.ts` and `createCategory.test.ts`, the one to follow;
`ruleRows.ts`. Named parts only, found by grep, since both files are over 1.000
lines long: in `channels.test.ts` `describe('CHANNELS')`; in `startApp.test.ts`
"registers one IPC handler per Channel" and `describe('categories:create')`.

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
- [x] The **Channel** list holds `rules:create`, typed as above.
- [x] `createRule`: the row stored as sent under a new id, not built in, capitals
      kept, and `listRules` returning it first; two equal drafts under two ids;
      a refused request and an unknown category each throwing and writing nothing.
- [x] `startApp` answers `rules:create` on the **Database** it opened, so that
      `rules:list` returns the rule, and a refused one rejects.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `18-rule-draft-guard.md`

## User stories addressed

- User stories 34, 60 (storing), 62, 68, 69, 70

## Notes

- The issue-loop's agents wrote both the code and its tests.
- Each part of `createRule` was broken once; the tests that then failed, those
  of `describe('createRule')` unless named otherwise:

  | Part broken | Failing tests |
  | --- | --- |
  | guard removed | refuses an unknown match, an empty pattern, an untrimmed pattern, an unknown field; `startApp.test.ts`: rejects the page's promise for a refused request |
  | new id (a fixed one) | stores the match, the pattern (...) after the stored rules; adds the rule as the newest; stores the same draft twice |
  | not built in (1 stored) | stores the match, the pattern (...) after the stored rules; adds the rule as the newest |
  | match (always `exact`) | stores the match, the pattern (...) after the stored rules; adds the rule as the newest; stores the same draft twice |
  | pattern (lower-cased) | stores the match, the pattern (...) after the stored rules; adds the rule as the newest; stores the same draft twice |
  | field (always `merchant`) | stores the match, the pattern (...) after the stored rules; adds the rule as the newest; stores the same draft twice |
  | category (always `cash`) | stores the match, the pattern (...) after the stored rules; adds the rule as the newest; stores the same draft twice; refuses an unknown category, both cases |
