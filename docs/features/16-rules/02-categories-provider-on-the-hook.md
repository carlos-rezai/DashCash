---
status: done
---
# The categories provider on the stored list hook

## Parent PRD

`prd.md`

## What to build

`CategoriesProvider` in
`apps/desktop/src/renderer/features/categories/useCategories/useCategories.tsx`
reads its list through `useStoredList(listCategories)` and holds no read state
of its own (plan Phase 2; PRD Implementation Decisions "Shared helpers and base
styles"; design log Q33, P3). `useCategories()` keeps its state (`status`,
`categories`), its three write functions and the way they settle.

**There is no RED commit.** Nothing the user or a **Story** sees changes, so no
test can fail first (design log P3). The driver skips the RED step and its
check for a `, RED` commit; the ticket is one commit,
`feat: [rules] 02 <description>`. The unchanged **Stories** and the two
temporary breaks below prove the change.

No existing test or **Story** changes. If one has to, stop and report.

**Read**: `useCategories.tsx`; of `useCategories.stories.tsx` only
`OneReadAtMount`, `CreateWaitsForTheReRead`, `FailedReReadSetsFailed` and
`FunctionsKeptWhenTheListChanges`.

Touches no gate file and nothing under `.claude/`; a step that seems to need
one stops and reports it.

**Checks before the single commit.** With `<files>` the files changed, all four
are clean, with no finding allowed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`

## Acceptance criteria

- [x] The provider has no `loading`, `ready` or `failed` state and no read
      callback of its own.
- [x] The **Stories** of `useCategories`, CategoryList, CategoryFormModal,
      CategoryMergeModal, CategoriesPage and the App are unchanged and green.
- [x] Two temporary breaks in the provider, one at a time and each undone, fail
      a **Story** of `useCategories`: no re-read after a write; a `reRead` that
      changes its identity with the list. The Notes record which **Story**
      failed and how. If none fails, stop and report.
- [x] The four checks above are clean before the commit.
- [x] `npm run verify:full` is green.

## Blocked by

- Blocked by `01-stored-list-hook.md`

## User stories addressed

- User stories 64, 69, 70

## Notes

Two temporary breaks in `CategoriesProvider`, one at a time, each undone by
editing the file back. Both ran against the 21 **Stories** of `useCategories`.

- No re-read after a write (`await reRead()` removed): 11 failed.
  - `CreateReReads`, `UpdateReReads`, `MergeReReads`: an assertion failed
    (expected and received differ).
  - `CreateWaitsForTheReRead`, `UpdateWaitsForTheReRead`,
    `MergeWaitsForTheReRead`, `FailedReReadSetsFailed`,
    `FailedReReadAfterUpdateSetsFailed`, `FailedReReadAfterMergeSetsFailed`,
    `FunctionsKeptAfterAFailedReRead`: an awaited text was never found.
  - `FunctionsKeptWhenTheListChanges`: an assertion failed.
- A `reRead` that changes its identity with the list (the hook's `reRead`
  wrapped in a `useMemo` that depends on `items`): 2 failed,
  `FunctionsKeptWhenTheListChanges` and `FunctionsKeptAfterAFailedReRead`.
  Each expected the three write functions to be "the same" and got "another".
