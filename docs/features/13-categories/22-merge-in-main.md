---
status: in-progress
---
# Merge in main

## Parent PRD

`prd.md`

## What to build

A stored **Category** can be deleted over IPC, only as a **Category merge**
(plan Phase 20; PRD Implementation Decisions "Contract", "Main process" and
"Renderer data"; design log Q12, Q14, Q16, Q17, Q31, A2).

- `packages/contract/src/channels/`, with its test: `CategoryMerge = { id:
  string; replacementId: string }` and `isCategoryMerge(value)`: exactly
  these two own keys, both strings, different from each other. `ChannelMap`
  and the runtime **Channel** list gain `'categories:merge': { request:
  CategoryMerge; response: undefined }`. There is no delete **Channel**.
- `apps/desktop/src/main/db/mergeCategory/mergeCategory.ts`, with its test
  against in-memory `node:sqlite`: `mergeCategory(db, request: unknown)`, in
  this order:
  1. throws, writing nothing, unless the request passes `isCategoryMerge`;
  2. throws, writing nothing, when `id` names the **Built-in category**,
     whatever the replacement;
  3. changes nothing and succeeds when either id names no category;
  4. otherwise deletes the category.

  Steps 2 to 4 run in one transaction through `runInTransaction`: 14 and 15
  will first move the category's rules and transactions there.
- `main/startApp/`: registers the `categories:merge` handler.
- `renderer/test-support/fakeCategories/`: answers `categories:merge` by
  removing the category and adding its two counts to the **Replacement
  category**; an unknown id on either side changes nothing.

Existing tests pin what this ticket extends; the RED step updates them,
since the builder never edits a test: `startApp.test.ts` (the registered
handlers in order), `channels.test.ts` (the **Channel** list) and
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

- [ ] A RED commit adds the unit tests and the helper's **Story** change, and
      fails on them; the RED checks pass.
- [ ] Guard tests: two different string ids pass; equal ids, a missing or
      non-string id, an extra key and a non-object each fail. The **Channel**
      list holds `categories:merge`.
- [ ] `mergeCategory`: the category gone, the others kept in order; Cash as
      the replacement; the **Built-in category** refused, also with an
      unknown replacement; an unknown id on either side changing nothing; a
      refused request writing nothing.
- [ ] `startApp` answers `categories:merge` on the opened **Database**, and a
      refused merge rejects.
- [ ] The helper's **Story** shows the category gone and its counts added to
      the replacement in the next `categories:list`.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `13-create-in-main.md`

## User stories addressed

- User stories 16, 17, 52, 64, 65
