---
status: in-progress
---
# Stored list hook

## Parent PRD

`prd.md`

## What to build

One hook that reads a stored list at start and again on demand (plan Phase 1;
PRD Implementation Decisions "Shared helpers and base styles"; design log Q33,
I3). It is the shape `CategoriesProvider` and `AccountsProvider` each hold
today; neither changes in this ticket.

`apps/desktop/src/renderer/hooks/useStoredList/` with `useStoredList.ts` and
`useStoredList.stories.tsx` (titled `Hooks/useStoredList`):

```ts
useStoredList<Item>(read: () => Promise<Item[]>): {
  status: 'loading' | 'ready' | 'failed';
  items: Item[];
  reRead: () => Promise<void>;
}
```

- It calls `read` once at mount. `status` is `loading` until that read settles.
- A read, the first or a later one, ends in `ready` with its items or in
  `failed` with none. `items` is empty unless `ready`.
- A re-read keeps the old items and status on screen until it settles.
- `reRead` never rejects, resolves once its read has settled, and is the same
  function on every render.
- The caller passes a `read` that keeps its identity, as a module's function
  does; the hook handles no changing one.

**Read**: `useAccounts.tsx` for the shape; follow `useDialog.stories.tsx`.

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

- [ ] A RED commit adds the hook's **Stories** and fails on them; the RED checks
      pass.
- [ ] **Stories**, first read: `loading` with no items while it is pending;
      `ready` with the items in order; `failed` with none; `read` called once at
      mount.
- [ ] **Stories**, re-read: one that changes the items, the old ones shown until
      it settles; a failed one, which resolves and empties the list; one after a
      failure that ends in `ready`; `reRead` the same function after each.
- [ ] The **Story** imports nothing from the **Layers** above tokens
      (`lint:deps`).
- [ ] `npm run verify` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 64, 69, 70
