---
status: done
---
# The provider after a merge

## Parent PRD

`prd.md`

## What to build

The moved rules show the replacement's name at once (plan Phase 18; PRD
Implementation Decisions "Renderer data"; design log Q32, A2).

In `apps/desktop/src/renderer/features/categories/useCategories/useCategories.tsx`,
after a **Category merge** the provider re-reads the rules, waits until that
read has settled, then re-reads the categories, so that every rule's category is
in the list at every moment. `mergeCategory` resolves once both have settled.

- A failed re-read of the rules leaves only the rules `failed`; the categories
  are re-read all the same.
- A rejected merge rejects and re-reads neither.
- Creating and updating a category still re-read the categories alone.

The **Stories** that pin a merge's exact requests get `rules:list` between
`categories:merge` and the last `categories:list`, and change in nothing else.
The RED step updates them: `MergeReReads`, `MergeWaitsForTheReRead` and
`FailedReReadAfterMergeSetsFailed` of `useCategories.stories.tsx`, `Merge` of
`CategoryMergeModal.stories.tsx`, and any other that fails for this reason alone.

**Read**: `useCategories.tsx`; the merge **Stories** of
`useCategories.stories.tsx` with `installWithReRead`, `renderWithWriter` and
`MERGE_WRITE`, which this ticket extends and follows; `Merge` of
`CategoryMergeModal.stories.tsx`. Named parts only, not the two files whole.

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

- [x] A RED commit adds and changes the **Stories** and fails on them; the RED
      checks pass.
- [x] **Stories**: after a merge `rules:list`, and `categories:list` only once
      that has settled; the rules naming the replacement; `mergeCategory` pending
      until both have settled; a failed `rules:list` still followed by
      `categories:list`, the rules `failed`, the categories `ready`.
- [x] `RejectedMergeDoesNotReRead` and every **Story** of a create or an update
      are unchanged and green.
- [x] `npm run verify:full` is green.

## Blocked by

- Blocked by `11-use-rules-hook.md`

## User stories addressed

- User stories 44, 69, 70

## Notes

Wrong versions of `mergeCategory`, each tried once against the **Stories** of
`features/categories` and then restored. Names without a file are in
`useCategories.stories.tsx`.

- Both re-reads in parallel: `MergeReReadsTheRulesFirst`.
- The categories first: `MergeReReads`, `MergeReReadsTheRulesFirst`,
  `MergeWaitsForTheReRead`, `MergeWaitsForBothReReads`,
  `FailedReReadAfterMergeSetsFailed`, `FailedRulesReReadAfterMerge` and `Merge`
  of `CategoryMergeModal.stories.tsx`.
- Neither awaited, started together: `MergeReReadsTheRulesFirst`,
  `MergeWaitsForTheReRead`, `MergeWaitsForBothReReads`.
- Neither awaited, one after the other: `MergeWaitsForTheReRead`,
  `MergeWaitsForBothReReads`.
- The categories skipped after a failed re-read of the rules:
  `FailedRulesReReadAfterMerge`.
- A rejected merge re-reading: `RejectedMergeDoesNotReRead`.
- A create re-reading the rules: `CreateReReads`, `CreateWaitsForTheReRead`,
  `FailedReReadSetsFailed`.
- An update re-reading the rules: `UpdateReReads`, `UpdateWaitsForTheReRead`,
  `FailedReReadAfterUpdateSetsFailed` and `RenameSave` of
  `CategoryFormModal.stories.tsx`.
