---
status: in-progress
---
# CategoryMergeModal, the merge

## Parent PRD

`prd.md`

## What to build

*Delete and merge* carries out the **Category merge** (plan Phase 21, the
write half; PRD Implementation Decisions "Renderer data" and "Renderer
components"; design log Q25, Q26, Q29, I1).

In `apps/desktop/src/renderer/features/categories/`:

- `api/mergeCategory/mergeCategory.ts`, with its unit test against a stubbed
  **Bridge** (`stubBridge`): calls
  `window.dashcash.invoke('categories:merge', merge)` and returns its
  promise.
- `useCategories()` gains `mergeCategory(merge: CategoryMerge):
  Promise<void>`, which writes and re-reads exactly as `createCategory` does.
- CategoryMergeModal's *Delete and merge* sends `{ id, replacementId }`
  through `useSettleWrite` with the key `categories-merge` and the title
  "Couldn't delete the category", and calls `onClose` on success. By then the
  re-read has removed the category, so the dialog already renders nothing;
  `onClose` is called all the same, once. A rejected write keeps the dialog
  open with its replacement. While the write is pending a second press does
  nothing, and nothing on screen changes.

The **Stories** extend `CategoryMergeModal.stories.tsx`, now inside a
`SnackbarsProvider` with a SnackbarHost, and `useCategories.stories.tsx`.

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

- [ ] A RED commit adds the `api/mergeCategory` unit test and the **Stories**
      (modal, provider), and fails on them; the RED checks pass.
- [ ] `mergeCategory` sends the merge it is given on `categories:merge` and
      returns the **Bridge**'s promise itself.
- [ ] Modal **Stories**: the exact request in one `categories:merge`, then
      `onClose` once, although the dialog's category is gone by then.
- [ ] Modal **Stories**: a rejected write keeps the dialog and its
      replacement and shows "Couldn't delete the category"; the retry that
      succeeds removes it; a second press while pending records no second
      request.
- [ ] Provider **Stories**: `mergeCategory` re-reads the list; a rejected
      write rejects; a failed re-read sets `failed` and still resolves.
- [ ] The **Accessibility check** passes.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `16-create-save.md` (the provider's write and re-read)
- Blocked by `22-merge-in-main.md`
- Blocked by `23-merge-dialog.md`

## User stories addressed

- User stories 16, 52, 54, 55, 56, 57, 65
