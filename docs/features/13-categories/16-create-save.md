---
status: in-progress
---
# CategoryFormModal, create save

## Parent PRD

`prd.md`

## What to build

*Create* stores the **Category** (plan Phase 15, the save half; PRD
Implementation Decisions "Renderer data" and "Renderer components"; design
log Q22, Q26, Q29, I1).

In `apps/desktop/src/renderer/features/categories/`:

- `api/createCategory/createCategory.ts`, with its unit test against a
  stubbed **Bridge** (`stubBridge`): calls
  `window.dashcash.invoke('categories:create', draft)` and returns its
  promise.
- `useCategories()` gains `createCategory(draft: CategoryDraft):
  Promise<void>`: it calls the **Channel**, then re-reads `categories:list`.
  It resolves once both have settled and rejects only when the write
  rejects; a failed re-read sets `failed`.
- CategoryFormModal's *Create* sends `{ name, colour, kind }`, the name
  trimmed, through `useSettleWrite` with the key `categories-create` and the
  title "Couldn't create the category", and calls `onClose` on success. A
  rejected write keeps the form open as entered. While the write is pending a
  second press does nothing, and nothing on screen changes.

The **Stories** extend `CategoryFormModal.stories.tsx`, now inside a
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

- [ ] A RED commit adds the `api/createCategory` unit test and the
      **Stories** (modal, provider), and fails on them; the RED checks pass.
- [ ] `createCategory` sends the draft it is given on `categories:create` and
      returns the **Bridge**'s promise itself.
- [ ] Modal **Stories**: the exact draft, its name trimmed, with a picked
      colour and a picked kind in one `categories:create`, then `onClose`
      once.
- [ ] Modal **Stories**: a rejected write keeps the form as entered and shows
      "Couldn't create the category"; the retry that succeeds removes it; a
      second press while pending records no second request.
- [ ] Provider **Stories**: `createCategory` re-reads the list; a rejected
      write rejects; a failed re-read sets `failed` and still resolves.
- [ ] The **Accessibility check** passes.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `03-settle-write.md`
- Blocked by `13-create-in-main.md`
- Blocked by `15-create-form.md`

## User stories addressed

- User stories 24, 54, 55, 56, 57, 65
