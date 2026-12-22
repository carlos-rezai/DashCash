---
status: in-progress
---
# Update in main

## Parent PRD

`prd.md`

## What to build

A stored **Category** can be renamed and recoloured over IPC (plan Phase 17;
PRD Implementation Decisions "Contract", "Main process" and "Renderer data";
design log Q12, Q14, Q16, Q31).

- `packages/contract/src/channels/`, with its test: `CategoryUpdate = { id:
  string; name: string; colour: CategoryColour }` and
  `isCategoryUpdate(value)`: an id that is a string, and a name and a colour
  that pass the same checks as in `isCategoryDraft`. `ChannelMap` and the
  runtime **Channel** list gain `'categories:update': { request:
  CategoryUpdate; response: undefined }`.
- `apps/desktop/src/main/db/updateCategory/updateCategory.ts`, with its test
  against in-memory `node:sqlite`: `updateCategory(db, request: unknown)`
  throws, writing nothing, unless the request passes `isCategoryUpdate`;
  otherwise it stores the name and the colour, never the kind. The
  **Built-in category** may be updated. An unknown id changes nothing and
  succeeds.
- `main/startApp/`: registers the `categories:update` handler.
- `renderer/test-support/fakeCategories/`: answers `categories:update` by
  replacing the name and the colour of that category in its place; an unknown
  id changes nothing.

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
- [ ] Guard tests: a valid update passes; an empty or untrimmed name, a
      colour outside 1 to 40, a missing or non-string id and a non-object
      each fail. The **Channel** list holds `categories:update`.
- [ ] `updateCategory`: the name and colour stored; the kind, `built_in`, the
      other rows and the order kept, also when the request carries a kind;
      Cash renamed and recoloured, still built in; an unknown id changing
      nothing; a refused request writing nothing.
- [ ] `startApp` answers `categories:update` on the opened **Database**.
- [ ] The helper's **Story** shows an update, in its place, in the next
      `categories:list`.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `13-create-in-main.md`

## User stories addressed

- User stories 14, 42, 43, 65
