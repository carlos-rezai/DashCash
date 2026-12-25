---
status: in-progress
---
# Rule counts

## Parent PRD

`prd.md`

## What to build

CategoryList's *Rules* column shows the real number (plan Phase 16; PRD
Implementation Decisions "Main process"; design log Q20).

`apps/desktop/src/main/db/listCategories/listCategories.ts`: `ruleCount` is the
number of stored rules that name the **Category**, the **Built-in rule**
included. `transactionCount` stays 0. The order and every other value stay.

**Read**: `listCategories.ts` and `listCategories.test.ts`, which this ticket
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

- [ ] A RED commit adds the unit tests and fails on them; the RED checks pass.
- [ ] `listCategories`: a category with several rules, one with one and one with
      none; the **Built-in rule** counted; the counts right again after a stored
      rule was moved to another category; the order and every other value
      unchanged.
- [ ] The existing tests of `listCategories` are unchanged and green.
- [ ] `npm run verify:full` is green.

## Blocked by

- Blocked by `07-rules-table.md`

## User stories addressed

- User stories 42, 46 (main), 69, 70
