---
status: in-progress
---
# The provider reads the rules

## Parent PRD

`prd.md`

## What to build

`CategoriesProvider` asks for the rules beside the categories (plan Phase 10,
the read; PRD Implementation Decisions "Renderer data"; design log Q32, A2, I1).
`11-use-rules-hook.md` hands them out; until then nothing reads the answer.

In `apps/desktop/src/renderer/features/categories/`:

- `api/listRules/listRules.ts`, with its unit test against a stubbed **Bridge**
  (`stubBridge`): calls `window.dashcash.invoke('rules:list', undefined)` and
  returns its promise.
- `CategoriesProvider` reads the rules through a second `useStoredList`. At mount
  it asks for `categories:list`, then for `rules:list`, without waiting for the
  first answer. `useCategories()` keeps its state, and every write re-reads the
  categories alone, as today.

The **Stories** that pin the provider's exact requests get
`{ channel: 'rules:list', request: undefined }` right after the first
`categories:list`, and change in nothing else. The RED step updates them:

- `useCategories.stories.tsx`: `OneReadAtMount`, `CreateReReads`,
  `CreateWaitsForTheReRead`, `RejectedCreateDoesNotReRead`,
  `FailedReReadSetsFailed`, `UpdateReReads`, `UpdateWaitsForTheReRead`,
  `RejectedUpdateDoesNotReRead`, `FailedReReadAfterUpdateSetsFailed`,
  `MergeReReads`, `MergeWaitsForTheReRead`, `RejectedMergeDoesNotReRead` and
  `FailedReReadAfterMergeSetsFailed`; its `installWithReRead` also answers
  `rules:list`, with none;
- `CategoryFormModal.stories.tsx`: `expectClosedOnce` and `RenameSave`;
- `CategoryMergeModal.stories.tsx`: `expectClosedOnce` and `Merge`.

**Read**: `useCategories.tsx`; the parts just named, found by grep
(`bridge.requests`, `channelsAsked`), not the three files whole; follow
`listCategories.test.ts` in `api/`.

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

- [ ] A RED commit adds the `api/listRules` unit test, one **Story** and the
      changed requests above, and fails on them; the RED checks pass.
- [ ] `listRules` sends one request on `rules:list` and returns the **Bridge**'s
      promise itself.
- [ ] A **Story** of `useCategories`: while `categories:list` is still pending,
      `rules:list` has been asked for, once and after it.
- [ ] Every other **Story** of the three files is unchanged and green.
- [ ] `npm run verify:full` is green.

## Blocked by

- Blocked by `02-categories-provider-on-the-hook.md`
- Blocked by `09-fake-rules.md`

## User stories addressed

- User stories 14 (the read), 69, 70
