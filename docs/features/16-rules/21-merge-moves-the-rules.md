---
status: done
---
# A merge moves the rules

## Parent PRD

`prd.md`

## What to build

The rules of a **Category** that goes keep working (plan Phase 17; PRD
Implementation Decisions "Main process"; design log Q20).

`apps/desktop/src/main/db/mergeCategory/mergeCategory.ts` gives the category's
rules, a **Built-in rule** included, to the **Replacement category** before it
deletes the category, in the same transaction. Its refusals, and that an unknown
id on either side changes nothing and succeeds, stay as they are.

**Read**: `mergeCategory.ts` and `mergeCategory.test.ts`, which this ticket
extends and follows; `ruleRows.ts`.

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
- [x] `mergeCategory`: several rules moved, their ids, values and order kept, the
      category gone; the replacement's own rules and every other category's
      untouched; a **Built-in rule** moved and still built in.
- [x] A merge of the **Built-in category**, one that fails the guard, and one with
      an unknown id on either side each move no rule.
- [x] The existing tests of `mergeCategory` are unchanged and green.
- [x] `npm run verify:full` is green.

## Notes

- No test covers that the rules move "in the same transaction" as the delete.
  The code does both inside the one `runInTransaction` of `mergeCategory`.
- Wrong versions, each tried once, with the tests of `mergeCategory with rules`
  that fail on it:
  - Every rule moved whatever its category: "moves every rule of the category,
    unchanged and in order, and deletes the category", "keeps the replacement's
    own rules and every other category's, between the moved ones" and "moves a
    Built-in rule, which stays built in".
  - The Built-in rule left out: "moves a Built-in rule, which stays built in".
  - The rules deleted instead of moved: the same three as for every rule moved.
  - The move before the id checks: "moves no rule for an unknown id, not even
    one stored on that id" and "moves no rule for an unknown replacement, and
    succeeds".

## Blocked by

- Blocked by `07-rules-table.md`

## User stories addressed

- User stories 43, 62, 69, 70
