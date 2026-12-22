---
status: in-progress
---
# Create in main

## Parent PRD

`prd.md`

## What to build

A new **Category** can be stored over IPC (plan Phase 13; PRD Implementation
Decisions "Contract", "Main process" and "Renderer data"; design log Q9,
Q10, Q14, Q31).

- `packages/contract/src/channels/`, with its test: `CategoryDraft = { name:
  string; colour: CategoryColour; kind: CategoryKind }` and
  `isCategoryDraft(value)`: a name that is a string, not empty and equal to
  its trim, a colour that passes `isCategoryColour` and a kind that passes
  `isCategoryKind`. `ChannelMap` and the runtime **Channel** list gain
  `'categories:create': { request: CategoryDraft; response: undefined }`.
- `apps/desktop/src/main/db/createCategory/createCategory.ts`, with its test
  against in-memory `node:sqlite`: `createCategory(db, request: unknown)`
  throws, writing nothing, unless the request passes `isCategoryDraft`;
  otherwise it stores the category under a `crypto.randomUUID()` id, not
  built in. A taken name and a taken colour are accepted: the form refuses
  them, not main.
- `main/startApp/`: registers the `categories:create` handler.
- `renderer/test-support/fakeCategories/`: answers `categories:create` by
  appending the category with the ids `c101`, `c102` … (store.js `uid`), not
  built in, both counts 0.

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
- [ ] Guard tests: a valid draft passes; an empty or untrimmed name, a colour
      outside 1 to 40, an unknown kind, a missing field and a non-object each
      fail. The **Channel** list holds `categories:create`.
- [ ] `createCategory` against in-memory `node:sqlite`: the row stored,
      `listCategories` returning it last with `builtIn` false; a taken name
      and a taken colour accepted; two creates with different ids; a refused
      request writing nothing.
- [ ] `startApp` answers `categories:create` on the opened **Database**.
- [ ] The helper's **Story** shows `c101`, then `c102`, in the next
      `categories:list`.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `07-categories-list-in-main.md`
- Blocked by `08-fake-categories.md`

## User stories addressed

- User stories 24, 25, 26, 58, 65
