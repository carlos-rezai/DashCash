---
status: in-progress
---
# CategoryFormModal, rename save

## Parent PRD

`prd.md`

## What to build

*Save* stores the changed name and colour (plan Phase 18, the save half; PRD
Implementation Decisions "Renderer data" and "Renderer components"; design
log Q22, Q26, Q29, I1).

In `apps/desktop/src/renderer/features/categories/`:

- `api/updateCategory/updateCategory.ts`, with its unit test against a
  stubbed **Bridge** (`stubBridge`): calls
  `window.dashcash.invoke('categories:update', update)` and returns its
  promise.
- `useCategories()` gains `updateCategory(update: CategoryUpdate):
  Promise<void>`, which writes and re-reads exactly as `createCategory` does.
- CategoryFormModal's *Save* sends `{ id, name, colour }`, the name trimmed
  and no kind, through `useSettleWrite` with the key `categories-update` and
  the title "Couldn't save the changes", and calls `onClose` on success. A
  rejected write keeps the form open as entered. While the write is pending a
  second press does nothing, and nothing on screen changes.

The **Stories** extend `CategoryFormModal.stories.tsx` and
`useCategories.stories.tsx` as before.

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

- [ ] A RED commit adds the `api/updateCategory` unit test and the
      **Stories** (modal, provider), and fails on them; the RED checks pass.
- [ ] `updateCategory` sends the update it is given on `categories:update`
      and returns the **Bridge**'s promise itself.
- [ ] Modal **Stories**: the exact request, its name trimmed and without a
      kind, in one `categories:update`, then `onClose` once.
- [ ] Modal **Stories**: a rejected write keeps the form as entered and shows
      "Couldn't save the changes"; the retry that succeeds removes it; a
      second press while pending records no second request.
- [ ] Provider **Stories**: `updateCategory` re-reads the list; a rejected
      write rejects; a failed re-read sets `failed` and still resolves.
- [ ] The **Accessibility check** passes.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `18-update-in-main.md`
- Blocked by `19-rename-form.md`

## User stories addressed

- User stories 43, 54, 55, 56, 57, 65
