---
status: in-progress
---
# Categories provider

## Parent PRD

`prd.md`

## What to build

The one place the renderer reads the stored **Categories** from, with the
contract of the accounts provider (plan Phase 9; PRD Implementation
Decisions "Renderer data"; design log Q29).

In `apps/desktop/src/renderer/features/categories/`:

- `api/listCategories/listCategories.ts`, with its unit test against a
  stubbed **Bridge** (`stubBridge`): calls
  `window.dashcash.invoke('categories:list', undefined)` and returns its
  promise.
- `useCategories/useCategories.tsx`, with its unit test and
  `useCategories.stories.tsx` (titled `Features/useCategories`):
  `CategoriesProvider({ children })` and `useCategories()`, which so far
  returns `{ status, categories }`. `status` is `'loading'` until the one
  read at mount settles, then `'ready'` with the list, or `'failed'` with an
  empty one. `useCategories()` outside its provider throws an error naming
  `CategoriesProvider`.
- `index.ts` exports `CategoriesProvider`.

The write functions join the provider in `16-create-save.md`,
`20-rename-save.md` and `24-merge-save.md`. The App mounts it in
`11-list-on-categories-page.md`.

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

- [ ] A RED commit adds the `api/` unit test, the `useCategories` unit test
      and the provider's **Story**, and fails on them; the RED checks pass.
- [ ] `listCategories` sends one request on `categories:list` and returns the
      **Bridge**'s promise itself.
- [ ] `useCategories()` outside a provider throws an error naming
      `CategoriesProvider`.
- [ ] **Stories**: `loading` while `categories:list` is pending; `ready` with
      the categories in order; `failed` when it rejects; one read at mount.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `08-fake-categories.md`

## User stories addressed

- User stories 10, 11, 63, 65
